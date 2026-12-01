import { randomUUID } from "node:crypto";
import { db } from "./client.ts";
import { runMigrations } from "./migrate.ts";
import { hashPassword } from "../lib/password.ts";
import {
  NICK_A, NICK_B, COUNTRIES, GAMES, RANKS, FORUMS, THREAD_TITLES_GENERIC, THREAD_TITLES_GAME,
  THREAD_BODIES, COMMENTS, POSTS, DM_LINES, LOCALE,
} from "./seed-data.ts";

const USERS = Number(process.env.SEED_USERS ?? 2500);
const THREADS = Number(process.env.SEED_THREADS ?? 3500);
const POST_COUNT = Number(process.env.SEED_POSTS ?? 8000);
const DEMO_PASSWORD = "demo12345";
const DAY = 86_400_000;

let state = 20261201;
function rand(): number {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]!;
const heavy = (mean: number, cap: number) => Math.min(cap, Math.floor(-Math.log(1 - rand()) * mean * (rand() < 0.08 ? 6 : 1)));
const ago = (maxDays: number, minDays = 0) => new Date(Date.now() - (minDays + rand() * (maxDays - minDays)) * DAY);
const weighted = <T>(items: Array<[T, number]>): T => {
  let r = rand() * items.reduce((a, [, w]) => a + w, 0);
  for (const [v, w] of items) if ((r -= w) < 0) return v;
  return items[0]![0];
};
const rankFor = (game: string) => pick(RANKS[game] ?? ["Oro", "Platino", "Diamante"]);
const fill = (tpl: string, game: string) => tpl.replaceAll("{game}", game).replaceAll("{rank}", rankFor(game));
const COMPETITIVE_ONLY = /\{rank\}|clutch|\bd[uú]o\b|roto|tier list|\bmeta\b|\bace\b|ranked|torneo|squad/i;
const pickFor = (templates: readonly string[], game: string) => pick(RANKS[game] ? templates : templates.filter((t) => !COMPETITIVE_ONLY.test(t)));

type Col = { name: string; type: string };
async function bulk(table: string, cols: Col[], rows: unknown[][], chunk = 4000): Promise<void> {
  for (let i = 0; i < rows.length; i += chunk) {
    const slice = rows.slice(i, i + chunk);
    const arrays = cols.map((_, c) => slice.map((r) => r[c]));
    const sql = `INSERT INTO ${table} (${cols.map((c) => c.name).join(", ")})
      SELECT * FROM unnest(${cols.map((c, k) => `$${k + 1}::${c.type}[]`).join(", ")})
      ON CONFLICT DO NOTHING`;
    await db.query(sql, arrays);
  }
}

async function main(): Promise<void> {
  await runMigrations(db);
  const existing = await db.query<{ n: number }>("SELECT COUNT(*)::int AS n FROM users WHERE is_demo");
  if (existing.rows[0]!.n > 0 && !process.argv.includes("--force")) {
    console.log("[seed] ya hay datos demo; usa --force para regenerar.");
    return;
  }
  if (process.argv.includes("--force")) {
    await db.query("DELETE FROM conversations WHERE id IN (SELECT conversation_id FROM forums WHERE name = ANY($1))", [FORUMS.map((f) => f.name)]);
    await db.query("DELETE FROM users WHERE is_demo");
    await db.query("DELETE FROM conversations c WHERE c.type <> 'forum' AND NOT EXISTS (SELECT 1 FROM conversation_members m WHERE m.conversation_id = c.id)");
  }

  const t0 = Date.now();
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  type U = { id: string; nickname: string; country: string; langs: string[]; games: string[]; created: Date };
  const users: U[] = [];
  const taken = new Set<string>();
  const demo: U = { id: randomUUID(), nickname: "demo", country: "PA", langs: ["es", "en"], games: ["Marvel Rivals", "THE FINALS", "Minecraft", "Valorant"], created: ago(200, 150) };
  users.push(demo);
  taken.add("demo");
  while (users.length < USERS) {
    let nick = pick(NICK_A) + pick(NICK_B);
    if (rand() < 0.6) nick += rand() < 0.5 ? int(1, 99) : int(1990, 2006);
    if (rand() < 0.15) nick = nick.toLowerCase();
    if (rand() < 0.1) nick = `${pick(NICK_A)}_${pick(NICK_B)}`;
    if (taken.has(nick.toLowerCase()) || nick.length > 32) continue;
    taken.add(nick.toLowerCase());
    const [country, , langs] = weighted(COUNTRIES.map((c) => [c, c[1]] as [typeof c, number]));
    const games = [...new Set(Array.from({ length: int(1, 4) }, () => pick(GAMES)))];
    users.push({ id: randomUUID(), nickname: nick, country, langs: rand() < 0.35 && !langs.includes("en") ? [...langs, "en"] : langs, games, created: ago(180, 1) });
  }

  const bios = [
    "Main {game}. Jugando todas las noches.", "{rank} en {game}. Busco dúo.", "Solo vine por los memes.",
    "Streamer pequeño de {game}.", "Dev de día, gamer de noche.", "Coleccionista de juegos que nunca termino.",
    "Si pierdo es lag.", "Competitivo pero buena onda.", "", "", "Casual. Sin tóxicos, por favor.",
  ];
  await bulk(
    "users",
    [
      { name: "id", type: "uuid" }, { name: "nickname", type: "text" }, { name: "email", type: "text" },
      { name: "password_hash", type: "text" }, { name: "birth_year", type: "int" }, { name: "is_verified", type: "bool" },
      { name: "is_demo", type: "bool" }, { name: "country_code", type: "text" }, { name: "description", type: "text" },
      { name: "created_at", type: "timestamptz" },
    ],
    users.map((u) => [
      u.id, u.nickname, `${u.nickname.toLowerCase()}@demo.crossgames.gg`, passwordHash, int(1978, 2006), true, true,
      u.country, u === demo ? "Cuenta demo de Cross-Games. Explora todo." : fill(pickFor(bios, u.games[0]!), u.games[0]!), u.created,
    ])
  );
  await bulk("user_languages", [{ name: "user_id", type: "uuid" }, { name: "language_code", type: "text" }],
    users.flatMap((u) => u.langs.map((l) => [u.id, l])));
  await bulk("user_games", [{ name: "user_id", type: "uuid" }, { name: "game", type: "text" }, { name: "position", type: "int" }],
    users.flatMap((u) => u.games.map((g, i) => [u.id, g, i])));
  console.log(`[seed] ${users.length} usuarios`);

  const friendRows: unknown[][] = [];
  const pairs = new Set<string>();
  const friendsOf = new Map<string, string[]>();
  const addPair = (a: U, b: U, status = "accepted") => {
    if (a.id === b.id) return;
    const key = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
    if (pairs.has(key)) return;
    pairs.add(key);
    const at = ago(120, 1);
    friendRows.push([randomUUID(), a.id, b.id, status, at, status === "accepted" ? at : null]);
    if (status === "accepted") {
      friendsOf.set(a.id, [...(friendsOf.get(a.id) ?? []), b.id]);
      friendsOf.set(b.id, [...(friendsOf.get(b.id) ?? []), a.id]);
    }
  };
  for (const u of users) for (let k = heavy(4, 40); k > 0; k--) addPair(u, pick(users));
  const demoFriends = users.slice(1).sort(() => rand() - 0.5).slice(0, 45);
  for (const f of demoFriends) addPair(demo, f);
  for (const f of users.slice(100, 106)) addPair(f, demo, "pending");
  await bulk(
    "friendships",
    [
      { name: "id", type: "uuid" }, { name: "requester_id", type: "uuid" }, { name: "addressee_id", type: "uuid" },
      { name: "status", type: "text" }, { name: "created_at", type: "timestamptz" }, { name: "responded_at", type: "timestamptz" },
    ],
    friendRows
  );
  console.log(`[seed] ${friendRows.length} amistades`);

  const forums = FORUMS.map((f) => ({ ...f, id: randomUUID(), conv: randomUUID(), weight: f.game ? 2 + rand() * 6 : 1 + rand() * 3 }));
  await bulk("conversations", [{ name: "id", type: "uuid" }, { name: "type", type: "text" }, { name: "name", type: "text" }, { name: "created_at", type: "timestamptz" }],
    forums.map((f) => [f.conv, "forum", f.name, ago(200, 160)]));
  await bulk(
    "forums",
    [
      { name: "id", type: "uuid" }, { name: "conversation_id", type: "uuid" }, { name: "name", type: "text" },
      { name: "language_code", type: "text" }, { name: "continent", type: "text" }, { name: "country_code", type: "text" },
      { name: "description", type: "text" }, { name: "game", type: "text" }, { name: "created_at", type: "timestamptz" },
    ],
    forums.map((f) => [f.id, f.conv, f.name, f.language, f.continent, f.country, f.description, f.game, ago(200, 160)])
  );

  const threads: Array<{ id: string; created: Date; lang: string }> = [];
  const threadRows: unknown[][] = [];
  for (let i = 0; i < THREADS; i++) {
    const f = weighted(forums.map((x) => [x, x.weight] as [typeof x, number]));
    const game = f.game ?? pick(GAMES);
    const loc = LOCALE[f.language];
    const title = f.game || rand() < 0.4 ? fill(pickFor(loc?.gameTitles ?? THREAD_TITLES_GAME, game), game) : pick(loc?.titles ?? THREAD_TITLES_GENERIC);
    const created = ago(rand() < 0.3 ? 2 : 45);
    const id = randomUUID();
    threads.push({ id, created, lang: f.language });
    threadRows.push([id, f.id, pick(users).id, title, pick(loc?.bodies ?? THREAD_BODIES), created]);
  }
  await bulk(
    "forum_threads",
    [
      { name: "id", type: "uuid" }, { name: "forum_id", type: "uuid" }, { name: "author_id", type: "uuid" },
      { name: "title", type: "text" }, { name: "body", type: "text" }, { name: "created_at", type: "timestamptz" },
    ],
    threadRows
  );

  const votes: unknown[][] = [];
  const comments: unknown[][] = [];
  const commentVotes: unknown[][] = [];
  for (const t of threads) {
    const voters = new Set<string>();
    for (let k = heavy(9, 400); k > 0; k--) voters.add(pick(users).id);
    for (const v of voters) votes.push([t.id, v, rand() < 0.85 ? 1 : -1]);
    const ids: string[] = [];
    for (let k = heavy(4, 60); k > 0; k--) {
      const id = randomUUID();
      const parent = ids.length && rand() < 0.35 ? pick(ids) : null;
      const created = new Date(t.created.getTime() + rand() * Math.min(Date.now() - t.created.getTime(), 3 * DAY));
      comments.push([id, t.id, parent, pick(users).id, pick(LOCALE[t.lang]?.comments ?? COMMENTS), created]);
      ids.push(id);
      const cv = new Set<string>();
      for (let j = heavy(2, 40); j > 0; j--) cv.add(pick(users).id);
      for (const v of cv) commentVotes.push([id, v, rand() < 0.9 ? 1 : -1]);
    }
  }
  await bulk("thread_votes", [{ name: "thread_id", type: "uuid" }, { name: "user_id", type: "uuid" }, { name: "value", type: "smallint" }], votes);
  await bulk(
    "thread_comments",
    [
      { name: "id", type: "uuid" }, { name: "thread_id", type: "uuid" }, { name: "parent_id", type: "uuid" },
      { name: "author_id", type: "uuid" }, { name: "body", type: "text" }, { name: "created_at", type: "timestamptz" },
    ],
    comments
  );
  await bulk("comment_votes", [{ name: "comment_id", type: "uuid" }, { name: "user_id", type: "uuid" }, { name: "value", type: "smallint" }], commentVotes);
  console.log(`[seed] ${forums.length} foros, ${threads.length} hilos, ${comments.length} comentarios, ${votes.length + commentVotes.length} votos`);

  const posts = Array.from({ length: POST_COUNT }, () => {
    const author = rand() < 0.02 ? demo : pick(users);
    return { id: randomUUID(), author, created: ago(rand() < 0.25 ? 1 : 30) };
  }).sort((a, b) => a.created.getTime() - b.created.getTime());
  await bulk(
    "posts",
    [{ name: "id", type: "uuid" }, { name: "author_id", type: "uuid" }, { name: "body", type: "text" }, { name: "created_at", type: "timestamptz" }],
    posts.map((p) => {
      const game = pick(p.author.games);
      return [p.id, p.author.id, fill(pickFor(POSTS, game), game), p.created];
    })
  );
  const likes: unknown[][] = [];
  const postComments: unknown[][] = [];
  for (const p of posts) {
    const likers = new Set<string>();
    const pool = friendsOf.get(p.author.id) ?? [];
    for (let k = heavy(6, 300); k > 0; k--) likers.add(pool.length && rand() < 0.6 ? pick(pool) : pick(users).id);
    for (const l of likers) likes.push([p.id, l, new Date(p.created.getTime() + rand() * DAY)]);
    for (let k = heavy(1.5, 30); k > 0; k--) {
      postComments.push([randomUUID(), p.id, pool.length && rand() < 0.7 ? pick(pool) : pick(users).id, pick(COMMENTS), new Date(Math.min(Date.now(), p.created.getTime() + rand() * DAY))]);
    }
  }
  await bulk("post_likes", [{ name: "post_id", type: "uuid" }, { name: "user_id", type: "uuid" }, { name: "created_at", type: "timestamptz" }], likes);
  await bulk(
    "post_comments",
    [{ name: "id", type: "uuid" }, { name: "post_id", type: "uuid" }, { name: "author_id", type: "uuid" }, { name: "body", type: "text" }, { name: "created_at", type: "timestamptz" }],
    postComments
  );
  console.log(`[seed] ${posts.length} posts, ${likes.length} likes, ${postComments.length} comentarios de posts`);

  const playing = users.slice(1).filter(() => rand() < 0.12);
  for (const f of demoFriends.slice(0, 9)) playing.push(f);
  await bulk(
    "steam_presence",
    [{ name: "user_id", type: "uuid" }, { name: "game_id", type: "text" }, { name: "game_name", type: "text" }, { name: "fetched_at", type: "timestamptz" }],
    [...new Set(playing)].map((u) => [u.id, String(int(10, 2_000_000)), pick(u.games), new Date(Date.now() - rand() * 3600_000)])
  );

  const convs: unknown[][] = [];
  const members: unknown[][] = [];
  const messages: Array<[string, string, string, string, Date]> = [];
  const chat = (conv: string, who: string[], n: number, start: Date) => {
    let t = start.getTime();
    for (let i = 0; i < n; i++) {
      t = Math.min(Date.now() - 60_000, t + rand() * 3 * 3600_000);
      messages.push([randomUUID(), conv, pick(who), pick(DM_LINES), new Date(t)]);
    }
  };
  for (const f of demoFriends.slice(0, 8)) {
    const conv = randomUUID();
    convs.push([conv, "dm", null, ago(30, 5)]);
    members.push([conv, demo.id, "member"], [conv, f.id, "member"]);
    chat(conv, [demo.id, f.id], int(6, 20), ago(5, 1));
  }
  for (const name of ["Squad Ranked 🔥", "Panas del Minecraft"]) {
    const conv = randomUUID();
    const crew = demoFriends.slice(10, 10 + int(5, 12));
    convs.push([conv, "group", name, ago(40, 10)]);
    members.push([conv, demo.id, "admin"], ...crew.map((c) => [conv, c.id, "member"]));
    chat(conv, [demo.id, ...crew.map((c) => c.id)], int(25, 45), ago(4, 1));
  }
  for (const f of forums) chat(f.conv, Array.from({ length: 12 }, () => pick(users).id), int(10, 30), ago(3, 0));
  await bulk("conversations", [{ name: "id", type: "uuid" }, { name: "type", type: "text" }, { name: "name", type: "text" }, { name: "created_at", type: "timestamptz" }], convs);
  await bulk("conversation_members", [{ name: "conversation_id", type: "uuid" }, { name: "user_id", type: "uuid" }, { name: "role", type: "text" }], members);
  messages.sort((a, b) => a[4].getTime() - b[4].getTime());
  await bulk(
    "messages",
    [{ name: "id", type: "uuid" }, { name: "conversation_id", type: "uuid" }, { name: "sender_id", type: "uuid" }, { name: "body", type: "text" }, { name: "created_at", type: "timestamptz" }],
    messages
  );
  const demoConvs = convs.map((c) => c[0] as string);
  await db.query(
    `INSERT INTO conversation_reads (conversation_id, user_id, last_read_seq)
     SELECT m.conversation_id, $2, MAX(m.seq) - CASE WHEN m.conversation_id = ANY($3) THEN 3 ELSE 0 END
     FROM messages m WHERE m.conversation_id = ANY($1) GROUP BY m.conversation_id
     ON CONFLICT DO NOTHING`,
    [demoConvs, demo.id, [demoConvs[0], demoConvs[demoConvs.length - 1]]]
  );
  console.log(`[seed] ${messages.length} mensajes`);
  const demoPosts = posts.filter((p) => p.author === demo).slice(-12);
  const notifs: unknown[][] = [];
  for (let i = 0; i < 24; i++) {
    const actor = pick(demoFriends);
    const post = pick(demoPosts.length ? demoPosts : posts);
    const type = weighted<"post_like" | "post_comment" | "mention">([["post_like", 6], ["post_comment", 3], ["mention", 1]]);
    notifs.push([randomUUID(), demo.id, actor.id, type, "post", post.id, type === "post_comment" ? pick(COMMENTS) : "", i < 7 ? null : ago(3, 1), ago(i < 7 ? 0.3 : 6, i < 7 ? 0 : 0.3)]);
  }
  notifs.sort((a, b) => (a[8] as Date).getTime() - (b[8] as Date).getTime());
  await bulk(
    "notifications",
    [
      { name: "id", type: "uuid" }, { name: "user_id", type: "uuid" }, { name: "actor_id", type: "uuid" },
      { name: "type", type: "text" }, { name: "entity_type", type: "text" }, { name: "entity_id", type: "uuid" },
      { name: "preview", type: "text" }, { name: "read_at", type: "timestamptz" }, { name: "created_at", type: "timestamptz" },
    ],
    notifs
  );

  const palettes = [["#ff5555", "#bd93f9"], ["#8be9fd", "#6272a4"], ["#50fa7b", "#282a36"], ["#ffb86c", "#ff5555"], ["#bd93f9", "#ff79c6"], ["#f1fa8c", "#ffb86c"]];
  const captions = ["GG 🏆", "Ranked night", "Nuevo setup", "Clutch 1v3", "Llegué a Diamante", "Stream hoy 9PM", "Squad listo", "Victoria royale"];
  const stories: unknown[][] = [];
  for (const [i, f] of demoFriends.slice(0, 14).entries()) {
    const [a, b] = palettes[i % palettes.length]!;
    const text = captions[i % captions.length]!;
    const game = pick(f.games);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 720 1280"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="720" height="1280" fill="#191a21"/><rect width="720" height="1280" fill="url(#g)" opacity=".85"/><circle cx="600" cy="220" r="260" fill="#fff" opacity=".08"/><circle cx="120" cy="1100" r="320" fill="#000" opacity=".12"/><text x="60" y="600" font-family="Segoe UI,Arial,sans-serif" font-size="96" font-weight="800" fill="#f8f8f2">${text.replace("&", "&amp;")}</text><text x="60" y="690" font-family="Segoe UI,Arial,sans-serif" font-size="44" fill="#f8f8f2" opacity=".85">${game.replace("&", "&amp;")}</text></svg>`;
    stories.push([randomUUID(), f.id, `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`, text, new Date(Date.now() - rand() * 20 * 3600_000)]);
  }
  stories.sort((a, b) => (a[4] as Date).getTime() - (b[4] as Date).getTime());
  await bulk(
    "stories",
    [{ name: "id", type: "uuid" }, { name: "author_id", type: "uuid" }, { name: "image_url", type: "text" }, { name: "caption", type: "text" }, { name: "created_at", type: "timestamptz" }],
    stories
  );
  console.log(`[seed] listo en ${((Date.now() - t0) / 1000).toFixed(1)} s. Login demo: demo / ${DEMO_PASSWORD}`);
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  }
);
