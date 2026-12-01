import { env } from "../config/env.ts";

export const AUTH_LIMIT = { max: env.NODE_ENV === "test" ? 10_000 : 10, timeWindow: "1 minute" };
