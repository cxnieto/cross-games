import type { Db } from "../../db/types.ts";

export interface ForumHit {
  id: string;
  conversation_id: string;
  name: string;
  language_code: string;
  continent: string;
  country_code: string | null;
}

export interface UserHit {
  id: string;
  nickname: string;
  avatar_url: string | null;
}

// Escapa los comodines de LIKE para que el término del usuario sea literal.
function likeTerm(q: string): string {
  return `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
}

export interface ExploreUser {
  id: string;
  nickname: string;
  avatar_url: string | null;
  country_code: string | null;
  games: string[];
  playing: string | null;
}

const EXPLORE_USER_SELECT = `
  SELECT u.id, u.nickname, u.avatar_url, u.country_code,
         COALESCE((SELECT array_agg(g.game ORDER BY g.position) FROM user_games g WHERE g.user_id = u.id), '{}') AS games,
         sp.game_name AS playing
  FROM users u
  LEFT JOIN steam_presence sp ON sp.user_id = u.id`;

export function createSearchRepo(db: Db) {
  return {
    async stats(): Promise<{ users: number; posts: number; threads: number; forums: number; comments: number }> {
      const r = await db.query<{ users: number; posts: number; threads: number; forums: number; comments: number }>(
        `SELECT (SELECT COUNT(*) FROM users)::int AS users,
                (SELECT COUNT(*) FROM posts)::int AS posts,
                (SELECT COUNT(*) FROM forum_threads)::int AS threads,
                (SELECT COUNT(*) FROM forums)::int AS forums,
                ((SELECT COUNT(*) FROM thread_comments) + (SELECT COUNT(*) FROM post_comments))::int AS comments`
      );
      return r.rows[0]!;
    },

    async trendingForums(limit: number): Promise<Array<ForumHit & { game: string | null; recent: number }>> {
      const r = await db.query<ForumHit & { game: string | null; recent: number }>(
        `SELECT f.id, f.conversation_id, f.name, f.language_code, f.continent, f.country_code, f.game,
                (SELECT COUNT(*) FROM forum_threads t WHERE t.forum_id = f.id AND t.created_at > now() - interval '7 days')::int AS recent
         FROM forums f
         ORDER BY recent DESC, f.name
         LIMIT $1`,
        [limit]
      );
      return r.rows;
    },

    async playingNow(limit: number): Promise<ExploreUser[]> {
      const r = await db.query<ExploreUser>(
        `${EXPLORE_USER_SELECT} WHERE sp.game_name IS NOT NULL ORDER BY sp.fetched_at DESC LIMIT $1`,
        [limit]
      );
      return r.rows;
    },

    async suggestedUsers(viewerId: string | null, limit: number): Promise<ExploreUser[]> {
      const r = await db.query<ExploreUser>(
        `${EXPLORE_USER_SELECT}
         WHERE ($1::uuid IS NULL OR (u.id <> $1 AND NOT EXISTS (
           SELECT 1 FROM friendships fr
           WHERE (fr.requester_id = $1 AND fr.addressee_id = u.id) OR (fr.addressee_id = $1 AND fr.requester_id = u.id)
         )))
         AND u.is_verified
         ORDER BY md5(u.id::text || current_date::text)
         LIMIT $2`,
        [viewerId, limit]
      );
      return r.rows;
    },

    async topGames(limit: number): Promise<Array<{ game: string; players: number }>> {
      const r = await db.query<{ game: string; players: number }>(
        `SELECT game, COUNT(*)::int AS players FROM user_games GROUP BY game ORDER BY players DESC, game LIMIT $1`,
        [limit]
      );
      return r.rows;
    },

    async searchForums(q: string): Promise<ForumHit[]> {
      const r = await db.query<ForumHit>(
        `SELECT id, conversation_id, name, language_code, continent, country_code
         FROM forums
         WHERE name ILIKE $1
         ORDER BY name
         LIMIT 20`,
        [likeTerm(q)]
      );
      return r.rows;
    },

    async searchUsers(q: string): Promise<UserHit[]> {
      const r = await db.query<UserHit>(
        `SELECT id, nickname, avatar_url
         FROM users
         WHERE nickname ILIKE $1
         ORDER BY nickname
         LIMIT 20`,
        [likeTerm(q)]
      );
      return r.rows;
    },
  };
}

export type SearchRepo = ReturnType<typeof createSearchRepo>;
