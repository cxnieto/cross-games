import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { env } from "../config/env.ts";
import type { Db } from "./types.ts";

pg.types.setTypeParser(pg.types.builtins.INT8, Number);

export function createPgDb(connectionString: string): Db {
  const pool = new pg.Pool({ connectionString, max: 10, ssl: /sslmode=require|neon\.tech/.test(connectionString) ? { rejectUnauthorized: true } : undefined });
  return {
    async query<T>(sql: string, params?: unknown[]) {
      const r = await pool.query(sql, params);
      return { rows: r.rows as T[] };
    },
    exec: (sql: string) => pool.query(sql),
  };
}

export function createDb(path?: string): Db {
  return path ? new PGlite(path) : new PGlite();
}

export const db: Db = env.DATABASE_URL ? createPgDb(env.DATABASE_URL) : createDb(env.DATABASE_PATH);
