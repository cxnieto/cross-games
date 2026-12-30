# Cross-Games

![CI](https://github.com/cxnieto/cross-games/actions/workflows/ci.yml/badge.svg)
![Node](https://img.shields.io/badge/Node-24-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-5-000000?logo=fastify&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)

**A real-time social network for gamers (18+)**: direct messages, groups, forums by game, language and country, a feed,
stories, live presence, "playing now" from Steam, and moderation. The interface is in Spanish.

**[Try it in your browser](https://christian-nieto.vercel.app/cross-games/index.html)**, with no account and nothing to
install. [Léeme en español](README.es.md).

<p align="center"><img src="img/landing.jpg" alt="Landing page" width="800"></p>
<p align="center">
  <img src="img/feed.jpg" alt="Feed with stories and the explore panel" width="49%">
  <img src="img/forums.jpg" alt="Forums with popular threads" width="49%">
</p>

## The demo is the real server, inside a page

A public demo of a social network needs a server, a database, and somebody who moderates what strangers write. This one
needs none of them. [`web/demo`](web/demo) compiles **the same server code** for the browser and gives it what Node
would:

| The server asks for | In production | In the demo |
| --- | --- | --- |
| PostgreSQL | `pg` | PostgreSQL compiled to WebAssembly ([PGlite](https://pglite.dev)), with the same migrations and queries |
| Fastify | HTTP | `fastify.ts`: the same routes, hooks and JSON schemas, checked by the same validator (Ajv) |
| Socket.IO | WebSocket | `bus.ts`: rooms and events between the server and every client in the page |
| Email, files, argon2 | Resend, R2, native code | A notice on screen, data URLs, and a fast hash that protects nothing |

Not one route, service or query knows that it is in a browser. The other people are invented accounts that sign in through
the same door and answer with lines from a list. Everything disappears when the tab closes. It downloads about 17 MB
before compression.

## Run it

With Docker, against a real PostgreSQL:

```bash
docker compose up --build --detach
docker compose run --rm seed        # optional: 2,500 invented accounts
```

Open http://localhost:3000 and choose **Probar con la cuenta demo** (`demo` / `demo12345`).

Without Docker, with the embedded database. On Windows, a double click on `iniciar.bat` does the same:

```bash
cd server && cp .env.example .env && npm install && npm run seed && npm run dev   # :3000
cd web && cp .env.example .env && npm install && npm run dev                      # :5173
```

The seed writes 2,500 accounts, 40 forums, 3,500 threads, 8,000 posts and about 30,000 comments, all invented and marked
with `users.is_demo`.

## What it does

- **Accounts:** sign-up with a 7-digit code by email (HMAC, 15 minutes, 5 attempts), sessions in a signed `httpOnly`
  cookie, password reset.
- **Forums:** threads with votes, ordered by hot, new or top, nested comments, and a live chat for each forum.
- **Social:** a feed for you and one of friends, likes, comments, mentions, 24-hour stories, live notifications.
- **Chat:** direct messages and private groups of up to 20 people, with reactions, pictures, "typing…" and unread counts.
- **Steam:** links an account with OpenID and shows what is being played.
- **Moderation:** block and report.

## How it is built

- `server/`: Node, Fastify, Socket.IO. Each module goes `routes → service → repo`, with parameterised SQL and no ORM.
- `web/`: React, Vite, Tailwind.
- One `Db` interface: PGlite for development and tests, PostgreSQL when there is a `DATABASE_URL`. The demo came almost
  free from that decision.
- One `Storage` interface: a local folder, or Cloudflare R2.
- In production Fastify serves the web and the API from one domain, so the session cookie and the WebSocket need no CORS.

**Security:** Helmet, a limit of 300 requests a minute for each address and 10 for sign-in, a message limit for each
socket, argon2id, hashed codes, and cookies that are `Secure` and `SameSite=Lax` in production. Signing out or changing
the password also closes the live connections of that session. The address behind the limits is taken from the last
`TRUST_PROXY` hops, because the rest of `X-Forwarded-For` is written by the visitor. In production the server does not
start with short secrets or with the ones in the example.

## Tests

```bash
npm ci --prefix server && npm test --prefix server
npm run build:demo --prefix web
```

CI checks types, runs the server tests, builds the web and the demo, and starts the Docker version against a real
PostgreSQL to sign in to it.

## Publish it for free

`render.yaml` describes the service for [Render](https://render.com), with a database from [Neon](https://neon.com). The
steps are in the [Spanish README](README.es.md#deploy-gratuito). There is no public instance today: opening an 18+
network to strangers needs moderation by a person.

## License

MIT
