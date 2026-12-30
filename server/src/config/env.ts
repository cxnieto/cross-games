import { existsSync } from "node:fs";
import { z } from "zod";

// Carga el .env local en dev/test si existe; en producción las variables
// llegan por el entorno real. No pisa variables ya definidas.
try {
  if (existsSync(".env")) {
    process.loadEnvFile(".env");
  }
} catch {
  // sin .env: se usan las variables del entorno
}

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  // Cuántos proxies propios hay delante. El resto de X-Forwarded-For lo escribe el visitante.
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  WEB_ORIGIN: z.url().default("http://localhost:5173"),
  DATABASE_PATH: z.string().min(1).default("./.pgdata"),
  DATABASE_URL: z.string().default(""),
  R2_ACCOUNT_ID: z.string().default(""),
  R2_ACCESS_KEY_ID: z.string().default(""),
  R2_SECRET_ACCESS_KEY: z.string().default(""),
  R2_BUCKET: z.string().default(""),
  R2_PUBLIC_URL: z.string().default(""),
  SMTP_URL: z.string().default(""),
  WEB_DIST: z.string().default(""),
  CODE_SECRET: z.string().min(1),
  SESSION_SECRET: z.string().min(1),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  RESEND_API_KEY: z.string().default(""),
  EMAIL_FROM: z.string().min(1).default("Cross-Games <onboarding@resend.dev>"),
  // Integración Steam (opcional). Sin clave: la vinculación OpenID funciona,
  // pero los datos de jugador (nick, avatar, jugando ahora) no se obtienen.
  STEAM_API_KEY: z.string().default(""),
  API_ORIGIN: z.url().default("http://localhost:3000"),
});

export type Env = z.infer<typeof schema>;

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const env = schema.parse(source);
  if (env.NODE_ENV === "production") {
    const weak = (["CODE_SECRET", "SESSION_SECRET"] as const).filter(
      (name) => env[name].length < 32 || env[name].startsWith("dev-only")
    );
    if (weak.length) throw new Error(`${weak.join(" y ")}: en producción hacen falta 32 caracteres al azar o más`);
  }
  return env;
}

export const env = loadEnv();
