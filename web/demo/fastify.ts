// The part of Fastify that this server uses, for a page instead of a socket. Routes, hooks, schemas and errors are the
// real ones of the server; the validator is the same one that Fastify uses.
import Ajv from "ajv";
import formats from "ajv-formats";

type Handler = (req: any, reply: any) => unknown;
interface Route { method: string; parts: string[]; handler: Handler; pre: Handler[]; check: Array<[string, any]> }

export interface Answer { status: number; body: string; location?: string }
export interface Ask { method: string; url: string; body?: unknown; form?: FormData; jar: Map<string, string> }

const ajv = new Ajv({ coerceTypes: "array", useDefaults: true, removeAdditional: true });
formats(ajv);
const SIGNED = "s:";

class App {
  routes: Route[] = [];
  errorHandler: (error: any, req: any, reply: any) => unknown = (e) => { throw e; };
  server = null;
  prefix = "";
  root: App = this;

  async register(plugin: unknown, opts: Record<string, unknown> & { prefix?: string } = {}) {
    if (typeof plugin !== "function") return;
    const child: App = Object.create(this);
    child.prefix = this.prefix + (opts.prefix ?? "");
    await plugin(child, opts);
  }
  route(method: string, path: string, a: any, b?: Handler) {
    const [opts, handler] = b ? [a, b] : [{}, a];
    const { params, querystring, body } = opts.schema ?? {};
    this.root.routes.push({
      method, handler, parts: (this.prefix + path).split("/"), pre: [opts.preHandler ?? []].flat(),
      check: Object.entries({ params, query: querystring, body }).filter(([, s]) => s).map(([k, s]) => [k, ajv.compile(s as object)]),
    });
  }
  get(path: string, a: any, b?: Handler) { this.route("GET", path, a, b); }
  post(path: string, a: any, b?: Handler) { this.route("POST", path, a, b); }
  patch(path: string, a: any, b?: Handler) { this.route("PATCH", path, a, b); }
  delete(path: string, a: any, b?: Handler) { this.route("DELETE", path, a, b); }
  decorate(name: string, value: unknown) { (this as any)[name] = value; }
  addHook() {}
  setNotFoundHandler() {}
  setErrorHandler(f: App["errorHandler"]) { this.root.errorHandler = f; }
  parseCookie(header: string) { return Object.fromEntries(header.split("; ").filter(Boolean).map((c) => c.split(/=(.*)/s).slice(0, 2))); }
  unsignCookie(raw: string) { return raw.startsWith(SIGNED) ? { valid: true, value: raw.slice(SIGNED.length) } : { valid: false, value: null }; }

  /** Answers a request like the server would. */
  async ask({ method, url, body, form, jar }: Ask): Promise<Answer> {
    const { pathname, searchParams } = new URL(url, location.href);
    const parts = pathname.split("/");
    const fits = (r: Route) => r.method === method && r.parts.length === parts.length && r.parts.every((p, i) => p.startsWith(":") || p === parts[i]);
    const fixed = (r: Route) => r.parts.filter((p) => !p.startsWith(":")).length;
    const route = this.routes.filter(fits).sort((a, b) => fixed(b) - fixed(a))[0];
    const answer: Answer = { status: 200, body: "{}" };
    let sent = false;
    const reply = {
      code(status: number) { answer.status = status; return reply; },
      send(value: unknown) { answer.body = JSON.stringify(value ?? {}); sent = true; return reply; },
      redirect(to: string) { answer.status = 302; answer.location = to; sent = true; return reply; },
      setCookie(name: string, value: string, o: { signed?: boolean }) { jar.set(name, (o.signed ? SIGNED : "") + value); return reply; },
      clearCookie(name: string) { jar.delete(name); return reply; },
    };
    if (!route) return { status: 404, body: '{"code":"not_found"}' };
    const req: any = {
      method, url, body, cookies: Object.fromEntries(jar), headers: {}, ip: "127.0.0.1", log: { error: console.error },
      params: Object.fromEntries(route.parts.flatMap((p, i) => (p.startsWith(":") ? [[p.slice(1), decodeURIComponent(parts[i]!)]] : []))),
      query: Object.fromEntries(searchParams), unsignCookie: this.unsignCookie,
      async file() {
        const file = [...(form ?? [])].map(([, v]) => v).find((v) => v instanceof File) as File | undefined;
        if (!file) return undefined;
        return {
          mimetype: file.type, file: { truncated: file.size > 2 * 1024 * 1024 }, toBuffer: async () => new Uint8Array(await file.arrayBuffer()),
          fields: Object.fromEntries([...form!].filter(([, v]) => typeof v === "string").map(([k, value]) => [k, { value }])),
        };
      },
    };
    try {
      for (const [where, check] of route.check) {
        if (!check(req[where] ?? {})) throw Object.assign(new Error(ajv.errorsText(check.errors, { dataVar: where })), { validation: check.errors });
      }
      for (const pre of route.pre) if (!sent) await pre(req, reply);
      const value = sent ? undefined : await route.handler(req, reply);
      if (!sent && value !== reply) reply.send(value);
    } catch (error) {
      this.errorHandler(error, req, reply);
    }
    return answer;
  }
}
export default () => new App();
