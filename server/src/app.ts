import { join, resolve } from "node:path";
import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { existsSync } from "node:fs";
import { Server as IOServer } from "socket.io";
import type { Db } from "./db/types.ts";
import { env } from "./config/env.ts";
import { AppError } from "./lib/errors.ts";
import { createDiskStorage, createR2Storage } from "./lib/storage.ts";
import { createPresence } from "./lib/presence.ts";
import { createProfileRepo } from "./modules/profile/repo.ts";
import { createProfileService } from "./modules/profile/service.ts";
import { profileRoutes } from "./modules/profile/routes.ts";
import { createFriendsRepo } from "./modules/friends/repo.ts";
import { createFriendsService, type Notify } from "./modules/friends/service.ts";
import { friendsRoutes } from "./modules/friends/routes.ts";
import { createChatRepo } from "./modules/chat/repo.ts";
import { createChatService } from "./modules/chat/service.ts";
import { chatRoutes } from "./modules/chat/routes.ts";
import { createGroupsRepo } from "./modules/groups/repo.ts";
import { createGroupsService } from "./modules/groups/service.ts";
import { groupsRoutes } from "./modules/groups/routes.ts";
import { createForumsRepo } from "./modules/forums/repo.ts";
import { createForumsService } from "./modules/forums/service.ts";
import { forumsRoutes } from "./modules/forums/routes.ts";
import { createThreadsRepo } from "./modules/threads/repo.ts";
import { createThreadsService } from "./modules/threads/service.ts";
import { threadsRoutes } from "./modules/threads/routes.ts";
import { createSearchRepo } from "./modules/search/repo.ts";
import { searchRoutes } from "./modules/search/routes.ts";
import { createFeedRepo } from "./modules/feed/repo.ts";
import { createFeedService } from "./modules/feed/service.ts";
import { feedRoutes } from "./modules/feed/routes.ts";
import { createNotificationsRepo } from "./modules/notifications/repo.ts";
import { createNotificationsService } from "./modules/notifications/service.ts";
import { notificationsRoutes } from "./modules/notifications/routes.ts";
import { createModerationRepo } from "./modules/moderation/repo.ts";
import { createModerationService } from "./modules/moderation/service.ts";
import { moderationRoutes } from "./modules/moderation/routes.ts";
import { createStoriesRepo } from "./modules/stories/repo.ts";
import { createStoriesService } from "./modules/stories/service.ts";
import { storiesRoutes } from "./modules/stories/routes.ts";
import { createIntegrationsRepo } from "./modules/integrations/repo.ts";
import { createIntegrationsService } from "./modules/integrations/service.ts";
import { integrationsRoutes } from "./modules/integrations/routes.ts";
import { createSteamClient } from "./lib/steam.ts";
import { createAuthRepo } from "./modules/auth/repo.ts";
import { createAuthService } from "./modules/auth/service.ts";
import { authRoutes } from "./modules/auth/routes.ts";
import { createSessionRepo, type SessionUser } from "./modules/auth/session.repo.ts";
import { createSessionService } from "./modules/auth/session.service.ts";
import { sessionRoutes } from "./modules/auth/session.routes.ts";
import { createPasswordService } from "./modules/auth/password.service.ts";
import { passwordRoutes } from "./modules/auth/password.routes.ts";
import { SESSION_COOKIE } from "./modules/auth/session.guard.ts";

declare module "fastify" {
  interface FastifyInstance {
    io: IOServer;
  }
}

declare module "socket.io" {
  interface SocketData {
    user?: SessionUser;
    sessionId?: string;
  }
}

export async function buildApp(opts: { db: Db }): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.NODE_ENV === "test" ? false : { level: env.NODE_ENV === "production" ? "info" : "warn" },
    trustProxy: (_address, hop) => hop < env.TRUST_PROXY,
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  });
  await app.register(rateLimit, {
    max: env.NODE_ENV === "test" ? 10_000 : 300,
    timeWindow: "1 minute",
  });

  // En dev aceptamos cualquier localhost/127.0.0.1 (Vite puede usar otro puerto si 5173
  // está ocupado). En producción, solo el origen configurado.
  const corsOrigin =
    env.NODE_ENV === "production"
      ? env.WEB_ORIGIN
      : (origin: string | undefined, cb: (err: Error | null, allow: boolean) => void) => {
          if (!origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
            cb(null, true);
          } else {
            cb(null, false);
          }
        };

  await app.register(cors, {
    origin: corsOrigin,
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PATCH", "DELETE", "OPTIONS"],
  });
  await app.register(cookie, { secret: env.SESSION_SECRET });
  await app.register(multipart, { limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

  const uploadsDir = join(process.cwd(), "uploads");
  await app.register(fastifyStatic, { root: uploadsDir, prefix: "/uploads/" });

  const storage = env.R2_BUCKET
    ? createR2Storage({
        accountId: env.R2_ACCOUNT_ID,
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY,
        bucket: env.R2_BUCKET,
        publicUrl: env.R2_PUBLIC_URL,
      })
    : createDiskStorage({ dir: uploadsDir, publicPath: "/uploads" });

  const authRepo = createAuthRepo(opts.db);
  const sessionRepo = createSessionRepo(opts.db);
  const profileRepo = createProfileRepo(opts.db);
  const friendsRepo = createFriendsRepo(opts.db);
  const moderationRepo = createModerationRepo(opts.db);
  const moderationService = createModerationService({ repo: moderationRepo });
  const chatRepo = createChatRepo(opts.db);
  const chatService = createChatService({ repo: chatRepo, isBlocked: moderationService.isBlocked });
  const groupsRepo = createGroupsRepo(opts.db);
  const forumsRepo = createForumsRepo(opts.db);
  const forumsService = createForumsService({ repo: forumsRepo, chatRepo });
  const threadsRepo = createThreadsRepo(opts.db);
  const searchRepo = createSearchRepo(opts.db);
  const feedRepo = createFeedRepo(opts.db);
  const notificationsRepo = createNotificationsRepo(opts.db);
  const authService = createAuthService({ repo: authRepo });
  // Un socket abierto no vuelve a mirar la sesión: hay que cerrarlo cuando la sesión termina.
  const sessionService = createSessionService({
    authRepo,
    sessionRepo,
    onEnd: (sessionId) => io.in(`session:${sessionId}`).disconnectSockets(),
  });
  const passwordService = createPasswordService({
    authRepo,
    sessionRepo,
    onReset: (userId) => io.in(`user:${userId}`).disconnectSockets(),
  });
  const profileService = createProfileService({ repo: profileRepo, storage });

  const io = new IOServer(app.server, {
    cors: { origin: corsOrigin, credentials: true },
  });

  // Autenticación en el handshake: si hay sesión válida adjunta el usuario.
  // Se permiten conexiones anónimas (lectura pública de foros); postear exige sesión.
  io.use(async (socket, next) => {
    try {
      const header = socket.handshake.headers.cookie;
      if (header) {
        const raw = app.parseCookie(header)[SESSION_COOKIE];
        if (raw) {
          const unsigned = app.unsignCookie(raw);
          if (unsigned.valid && unsigned.value) {
            socket.data.user = await sessionService.me(unsigned.value);
            socket.data.sessionId = unsigned.value;
          }
        }
      }
    } catch {
      // sesión inválida → conexión anónima
    }
    next();
  });

  const notify: Notify = (userId, event, payload) => {
    io.to(`user:${userId}`).emit(event, payload);
  };
  // Servicio de notificaciones + servicios que dependen de él (necesitan `notify`).
  const notificationsService = createNotificationsService({ repo: notificationsRepo, emit: notify });
  const threadsService = createThreadsService({ repo: threadsRepo, forumsRepo, notifier: notificationsService });
  const feedService = createFeedService({
    repo: feedRepo,
    friendsRepo,
    notifier: notificationsService,
    blockedIds: moderationService.blockedIds,
  });
  const friendsService = createFriendsService({ repo: friendsRepo, notify, isBlocked: moderationService.isBlocked });
  const storiesService = createStoriesService({
    repo: createStoriesRepo(opts.db),
    friendsRepo,
    blockedIds: moderationService.blockedIds,
  });
  const integrationsService = createIntegrationsService({
    repo: createIntegrationsRepo(opts.db),
    client: createSteamClient(env.STEAM_API_KEY),
  });
  const groupsService = createGroupsService({ repo: groupsRepo, notify });

  const presence = createPresence();

  // Entrega un evento a una conversación: foros por room pública, DM/grupo por user-rooms.
  async function emitToConversation(conversationId: string, event: string, payload: unknown): Promise<void> {
    if ((await chatService.getConversationType(conversationId)) === "forum") {
      io.to(`conversation:${conversationId}`).emit(event, payload);
    } else {
      const members = await chatService.getMemberIds(conversationId);
      for (const memberId of members) io.to(`user:${memberId}`).emit(event, payload);
    }
  }

  async function broadcastPresence(userId: string, online: boolean): Promise<void> {
    const friends = await friendsRepo.listFriends(userId);
    for (const f of friends) io.to(`user:${f.id}`).emit("presence:update", { userId, online });
  }

  io.on("connection", (socket) => {
    const user = socket.data.user;
    let tokens = 20;
    let refilledAt = Date.now();
    const allow = (): boolean => {
      const now = Date.now();
      tokens = Math.min(20, tokens + (now - refilledAt) / 250);
      refilledAt = now;
      if (tokens < 1) return false;
      tokens -= 1;
      return true;
    };
    // Usuario autenticado: room privada para notificaciones dirigidas.
    if (user) {
      socket.join(`user:${user.id}`);
      socket.join(`session:${socket.data.sessionId}`);

      // Presencia: avisar a los amigos al conectar; enviar snapshot al recién llegado.
      const wentOnline = presence.connect(user.id);
      void (async () => {
        const friends = await friendsRepo.listFriends(user.id);
        socket.emit("presence:snapshot", { online: presence.onlineAmong(friends.map((f) => f.id)) });
        if (wentOnline) await broadcastPresence(user.id, true);
      })();

      socket.on("disconnect", () => {
        if (presence.disconnect(user.id)) void broadcastPresence(user.id, false);
      });
    }

    // Lectura pública de foros: cualquiera (incluso anónimo) se une a la room del foro.
    socket.on("forum:join", async (payload: { conversationId?: string }) => {
      try {
        if (!allow()) return;
        const conversationId = String(payload?.conversationId ?? "");
        if ((await chatService.getConversationType(conversationId)) === "forum") {
          socket.join(`conversation:${conversationId}`);
        }
      } catch {
        // ignorar
      }
    });

    socket.on("message:send", async (payload: { conversationId?: string; body?: string }, ack?: (res: unknown) => void) => {
      if (!allow()) {
        ack?.({ ok: false, code: "rate_limited" });
        return;
      }
      if (!user) {
        ack?.({ ok: false, code: "unauthenticated" });
        return;
      }
      try {
        const conversationId = String(payload?.conversationId ?? "");
        const body = String(payload?.body ?? "");
        const msg = await chatService.postMessage(user.id, conversationId, body);
        await emitToConversation(conversationId, "message:new", msg);
        ack?.({ ok: true, message: msg });
      } catch (err) {
        const code = err instanceof AppError ? err.code : "error";
        ack?.({ ok: false, code });
      }
    });

    socket.on("reaction:toggle", async (payload: { messageId?: string; emoji?: string }, ack?: (res: unknown) => void) => {
      if (!allow()) {
        ack?.({ ok: false, code: "rate_limited" });
        return;
      }
      if (!user) {
        ack?.({ ok: false, code: "unauthenticated" });
        return;
      }
      try {
        const messageId = String(payload?.messageId ?? "");
        const emoji = String(payload?.emoji ?? "");
        const { added, conversationId } = await chatService.toggleReaction(user.id, messageId, emoji);
        await emitToConversation(conversationId, "reaction:update", { messageId, emoji, userId: user.id, added });
        ack?.({ ok: true, added });
      } catch (err) {
        ack?.({ ok: false, code: err instanceof AppError ? err.code : "error" });
      }
    });

    socket.on("typing", async (payload: { conversationId?: string }) => {
      if (!user || !allow()) return;
      try {
        const conversationId = String(payload?.conversationId ?? "");
        if (!(await chatService.isMemberOf(conversationId, user.id))) return;
        const members = await chatService.getMemberIds(conversationId);
        for (const memberId of members) {
          if (memberId === user.id) continue;
          io.to(`user:${memberId}`).emit("typing", { conversationId, nickname: user.nickname });
        }
      } catch {
        // typing es best-effort; ignorar errores
      }
    });
  });

  app.decorate("io", io);
  app.addHook("onClose", async () => {
    await io.close();
  });

  app.setErrorHandler((error: Error & { validation?: unknown; statusCode?: number }, req, reply) => {
    if (error instanceof AppError) {
      return reply.code(error.statusCode).send({ code: error.code, message: error.message });
    }
    if (error.statusCode === 429) {
      return reply.code(429).send({ code: "rate_limited", message: "rate_limited" });
    }
    if (error.validation) {
      return reply.code(400).send({ code: "invalid_request", message: error.message });
    }
    req.log.error(error);
    return reply.code(500).send({ code: "internal_error", message: "internal_error" });
  });

  const apiPrefix = env.WEB_DIST ? "/api" : "";
  await app.register(async (api) => {
    api.get("/health", async () => ({ status: "ok" }));

    await api.register(authRoutes, { service: authService });
    await api.register(sessionRoutes, { sessionService });
    await api.register(passwordRoutes, { passwordService });
    await api.register(profileRoutes, { profileService, sessionService });
    await api.register(friendsRoutes, { friendsService, sessionService });
    await api.register(chatRoutes, {
      chatService,
      sessionService,
      storage,
      deliverMessage: (msg) => emitToConversation(msg.conversation_id, "message:new", msg),
    });
    await api.register(groupsRoutes, { groupsService, sessionService });
    await api.register(forumsRoutes, { forumsService, chatService, sessionService });
    await api.register(threadsRoutes, { threadsService, sessionService });
    await api.register(searchRoutes, { searchRepo, sessionService, onlineCount: () => presence.count() });
    await api.register(feedRoutes, { feedService, sessionService, storage });
    await api.register(notificationsRoutes, { notificationsService, sessionService });
    await api.register(moderationRoutes, { moderationService, sessionService });
    await api.register(storiesRoutes, { storiesService, sessionService, storage });
    await api.register(integrationsRoutes, {
      integrationsService,
      sessionService,
      apiOrigin: env.API_ORIGIN,
      webOrigin: env.WEB_ORIGIN,
    });
  }, { prefix: apiPrefix });

  const webDist = env.WEB_DIST ? resolve(env.WEB_DIST) : "";
  if (webDist && existsSync(webDist)) {
    await app.register(fastifyStatic, { root: webDist, prefix: "/", decorateReply: false, wildcard: false });
    app.setNotFoundHandler((req, reply) => {
      if (req.method === "GET" && !req.url.startsWith("/api") && !req.url.startsWith("/uploads")) {
        return reply.sendFile("index.html", webDist);
      }
      return reply.code(404).send({ code: "not_found", message: "not_found" });
    });
  }

  return app;
}
