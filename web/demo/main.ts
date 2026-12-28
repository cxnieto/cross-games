// The whole of Cross-Games in one page: PostgreSQL (PGlite), the real server code and the real web, without a network.
import "./env.ts";
import { DM_LINES, COMMENTS } from "../../server/src/db/seed-data.ts";
import { db } from "../../server/src/db/client.ts";
import { buildApp } from "../../server/src/app.ts";
import type { Answer, Ask } from "./fastify.ts";
import { note } from "./note.ts";
import { io, jar, type Socket } from "./bus.ts";

const status = document.getElementById("demo-status")!, log = console.log, PASSWORD = "demo12345";
const steps = ["usuarios", "amistades", "hilos", "posts", "mensajes", "listo"];
console.log = (...a) => {
  const at = steps.findIndex((s) => String(a[0]).includes(s));
  if (!String(a[0]).startsWith("[seed]")) return log(...a);
  if (at >= 0) { status.textContent = `Creando la comunidad: ${String(a[0]).slice(7)}`; status.style.setProperty("--done", String((at + 1) / steps.length)); }
};
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;

async function start() {
  const seeded = new Promise((done) => { (globalThis as any).process.exit = done; });
  await import("../../server/src/db/seed.ts");
  if (await seeded) throw new Error("seed");
  const app = (await buildApp({ db })) as unknown as { ask(a: Ask): Promise<Answer> };

  const real = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input instanceof Request ? input.url : input);
    if (!url.startsWith("/api/")) return real(input, init);
    const form = init.body instanceof FormData ? init.body : undefined;
    const r = await app.ask({ method: init.method ?? "GET", url: url.slice(4), form, body: form || !init.body ? undefined : JSON.parse(String(init.body)), jar });
    return new Response(r.body, { status: r.status === 302 ? 200 : r.status, headers: { "content-type": "application/json" } });
  };

  const { rows: friends } = await db.query<{ id: string; nickname: string }>(
    `SELECT u.id, u.nickname FROM friendships f JOIN users d ON d.nickname = 'demo' JOIN users u ON u.id = CASE WHEN f.requester_id = d.id THEN f.addressee_id ELSE f.requester_id END
     WHERE f.status = 'accepted' AND d.id IN (f.requester_id, f.addressee_id)`);
  const lines = new Map<string, Promise<Socket>>();
  /** Signs in as an invented account, through the same door as everybody else. */
  const as = (nickname: string) => lines.get(nickname) ?? lines.set(nickname, (async () => {
    const own = new Map<string, string>();
    await app.ask({ method: "POST", url: "/auth/login", body: { identifier: nickname, password: PASSWORD }, jar: own });
    return io(undefined, { jar: own });
  })()).get(nickname)!;
  for (const f of friends.slice(0, 14)) void as(f.nickname);

  // Whoever is written to answers after a moment. It is a line from a list, and the notice above says so.
  const me = friends.length ? (await db.query<{ id: string }>("SELECT id FROM users WHERE nickname = 'demo'")).rows[0]!.id : "";
  const said = new Set<string>();
  setInterval(async () => {
    const { rows } = await db.query<{ id: string; conversation_id: string; nickname: string; type: string }>(
      `SELECT m.id, m.conversation_id, c.type, o.nickname FROM messages m JOIN conversations c ON c.id = m.conversation_id AND c.type <> 'forum'
       JOIN LATERAL (SELECT u.nickname FROM conversation_members x JOIN users u ON u.id = x.user_id WHERE x.conversation_id = c.id AND x.user_id <> $1 AND u.is_demo ORDER BY random() LIMIT 1) o ON true
       WHERE m.sender_id = $1 AND m.created_at > now() - interval '20 seconds'
         AND m.seq = (SELECT MAX(seq) FROM messages WHERE conversation_id = c.id)`, [me]);
    for (const m of rows.filter((r) => !said.has(r.id))) {
      said.add(m.id);
      const friend = await as(m.nickname);
      await pause(700 + Math.random() * 900);
      friend.emit("typing", { conversationId: m.conversation_id });
      await pause(1200 + Math.random() * 1800);
      friend.emit("message:send", { conversationId: m.conversation_id, body: pick(m.type === "dm" ? DM_LINES : COMMENTS) });
    }
  }, 900);

  addEventListener("click", (e) => {
    if (!(e.target as Element).closest?.('a[href*="/integrations/steam/login"]')) return;
    e.preventDefault();
    note("Steam no está en la demo", "Vincular una cuenta necesita el servidor publicado: Steam devuelve la respuesta a su dirección.");
  }, true);

  await import("../src/main.tsx");
  document.getElementById("demo-boot")!.remove();
}
start().catch((e) => { console.error(e); status.textContent = "Este navegador no pudo abrir la demo. Prueba con una versión reciente de Chrome, Edge o Firefox."; });
