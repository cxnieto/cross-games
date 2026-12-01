import type { FastifyInstance } from "fastify";
import type { SearchRepo, ForumHit, UserHit } from "./repo.ts";
import type { SessionService } from "../auth/session.service.ts";
import { makeOptionalSession } from "../auth/session.guard.ts";

const searchSchema = {
  querystring: {
    type: "object",
    required: ["q"],
    additionalProperties: false,
    properties: { q: { type: "string", minLength: 1, maxLength: 64 } },
  },
} as const;

export async function searchRoutes(
  fastify: FastifyInstance,
  opts: { searchRepo: SearchRepo; sessionService: SessionService; onlineCount: () => number }
): Promise<void> {
  const { searchRepo } = opts;
  const optional = makeOptionalSession(opts.sessionService);

  fastify.get("/stats", async () => ({ ...(await searchRepo.stats()), online: opts.onlineCount() }));

  fastify.get("/explore", { preHandler: optional }, async (req) => {
    const viewer = req.user?.id ?? null;
    const [trendingForums, playingNow, suggested, topGames] = await Promise.all([
      searchRepo.trendingForums(6),
      searchRepo.playingNow(8),
      searchRepo.suggestedUsers(viewer, 5),
      searchRepo.topGames(8),
    ]);
    return { trendingForums, playingNow, suggested, topGames };
  });

  // Búsqueda global (pública): foros por nombre y usuarios por nickname.
  fastify.get<{ Querystring: { q: string } }>(
    "/search",
    { schema: searchSchema },
    async (req): Promise<{ forums: ForumHit[]; users: UserHit[] }> => {
      const q = req.query.q.trim();
      if (!q) return { forums: [], users: [] };
      const [forums, users] = await Promise.all([searchRepo.searchForums(q), searchRepo.searchUsers(q)]);
      return { forums, users };
    }
  );
}
