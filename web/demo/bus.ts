// socket.io without a network: the server and every client live in this page. Messages are copied, never shared.
type Fn = (...args: any[]) => unknown;
const copy = (x: unknown) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
class Ears {
  on = new Map<string, Set<Fn>>();
  add(e: string, f: Fn) { (this.on.get(e) ?? this.on.set(e, new Set()).get(e)!).add(f); }
  tell(e: string, ...args: any[]) { for (const f of [...(this.on.get(e) ?? [])]) f(...args); }
}
let server: Server | undefined;

export class Server {
  rooms = new Map<string, Set<Ears>>();
  servers = new WeakMap<Ears, Ears>();
  before: Fn[] = [];
  greet: Fn = () => {};
  constructor() { server = this; }
  use(f: Fn) { this.before.push(f); }
  on(_: "connection", f: Fn) { this.greet = f; }
  to(room: string) { return { emit: (e: string, x: unknown) => { for (const ears of this.rooms.get(room) ?? []) queueMicrotask(() => ears.tell(e, copy(x))); } }; }
  in(room: string) { return { disconnectSockets: () => { for (const ears of [...(this.rooms.get(room) ?? [])]) this.servers.get(ears)?.tell("disconnect"); } }; }
  async close() {}

  async welcome(cookie: string, client: Ears): Promise<Ears> {
    const ears = new Ears();
    this.servers.set(client, ears);
    const socket = {
      data: {}, handshake: { headers: { cookie } }, on: (e: string, f: Fn) => ears.add(e, f),
      emit: (e: string, x: unknown) => queueMicrotask(() => client.tell(e, copy(x))),
      join: (room: string) => { (this.rooms.get(room) ?? this.rooms.set(room, new Set()).get(room)!).add(client); },
    };
    for (const f of this.before) await new Promise((next) => f(socket, next));
    ears.add("disconnect", () => { for (const r of this.rooms.values()) r.delete(client); });
    this.greet(socket);
    return ears;
  }
}

/** The jar of the person who looks at the page. The invented accounts have their own. */
export const jar = new Map<string, string>();
const header = (j: Map<string, string>) => [...j].map(([k, v]) => `${k}=${v}`).join("; ");

export function io(_url?: unknown, opts?: { jar?: Map<string, string> }) {
  const mine = new Ears(), theirs = server!.welcome(header(opts?.jar ?? jar), mine);
  const socket = {
    on(e: string, f: Fn) { mine.add(e, f); return socket; },
    off(e: string, f: Fn) { mine.on.get(e)?.delete(f); return socket; },
    emit(e: string, x?: unknown, ack?: Fn) { void theirs.then((s) => s.tell(e, copy(x), ack && ((r: unknown) => ack(copy(r))))); return socket; },
    disconnect() { void theirs.then((s) => s.tell("disconnect")); mine.on.clear(); return socket; },
  };
  return socket;
}
export type Socket = ReturnType<typeof io>;
