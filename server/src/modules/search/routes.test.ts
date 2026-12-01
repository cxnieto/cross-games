import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { runMigrations } from "../../db/migrate.ts";
import { buildApp } from "../../app.ts";

test("GET /stats y /explore responden sin sesión", async () => {
  const db = new PGlite();
  await runMigrations(db);
  const app = await buildApp({ db });
  const stats = await app.inject({ method: "GET", url: "/stats" });
  assert.equal(stats.statusCode, 200);
  assert.equal(stats.json().users, 0);
  const explore = await app.inject({ method: "GET", url: "/explore" });
  assert.equal(explore.statusCode, 200);
  assert.deepEqual(Object.keys(explore.json()).sort(), ["playingNow", "suggested", "topGames", "trendingForums"]);
  const threads = await app.inject({ method: "GET", url: "/threads?sort=hot" });
  assert.equal(threads.statusCode, 200);
  assert.deepEqual(threads.json(), []);
  await app.close();
});
