import type { Db } from "../../db/types.ts";

export interface ForumRow {
  id: string;
  conversation_id: string;
  name: string;
  language_code: string;
  continent: string;
  country_code: string | null;
  description: string;
  game: string | null;
  thread_count?: number;
  member_count?: number;
}

export interface ForumFilters {
  country?: string;
  language?: string;
  continent?: string;
}

export function createForumsRepo(db: Db) {
  return {
    async createForum(input: {
      conversationId: string;
      name: string;
      languageCode: string;
      continent: string;
      countryCode: string | null;
      description?: string;
      game?: string | null;
    }): Promise<ForumRow> {
      const r = await db.query<ForumRow>(
        `INSERT INTO forums (conversation_id, name, language_code, continent, country_code, description, game)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, conversation_id, name, language_code, continent, country_code, description, game`,
        [input.conversationId, input.name, input.languageCode, input.continent, input.countryCode, input.description ?? "", input.game ?? null]
      );
      return r.rows[0]!;
    },

    // Filtro con país prioritario, luego idioma y continente.
    async listForums(filters: ForumFilters): Promise<ForumRow[]> {
      const where: string[] = [];
      const params: string[] = [];
      if (filters.country) {
        params.push(filters.country.toUpperCase());
        where.push(`country_code = $${params.length}`);
      }
      if (filters.language) {
        params.push(filters.language.toLowerCase());
        where.push(`language_code = $${params.length}`);
      }
      if (filters.continent) {
        params.push(filters.continent);
        where.push(`continent = $${params.length}`);
      }
      const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const r = await db.query<ForumRow>(
        `SELECT * FROM (
           SELECT id, conversation_id, name, language_code, continent, country_code, description, game,
                  (SELECT COUNT(*) FROM forum_threads t WHERE t.forum_id = forums.id)::int AS thread_count,
                  (SELECT COUNT(DISTINCT author_id) FROM forum_threads t WHERE t.forum_id = forums.id)::int AS member_count
           FROM forums ${clause}
         ) f
         ORDER BY thread_count DESC, name`,
        params
      );
      return r.rows;
    },

    async getForum(id: string): Promise<ForumRow | null> {
      const r = await db.query<ForumRow>(
        `SELECT id, conversation_id, name, language_code, continent, country_code, description, game,
                (SELECT COUNT(*) FROM forum_threads t WHERE t.forum_id = forums.id)::int AS thread_count,
                (SELECT COUNT(DISTINCT author_id) FROM forum_threads t WHERE t.forum_id = forums.id)::int AS member_count
         FROM forums WHERE id = $1`,
        [id]
      );
      return r.rows[0] ?? null;
    },
  };
}

export type ForumsRepo = ReturnType<typeof createForumsRepo>;
