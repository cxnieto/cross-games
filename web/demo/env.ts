(globalThis as any).process = {
  argv: [], cwd: () => "", env: { NODE_ENV: "development", DATABASE_PATH: "memory://", CODE_SECRET: "demo", SESSION_SECRET: "demo", SMTP_URL: "demo:", SEED_USERS: "500", SEED_THREADS: "420", SEED_POSTS: "900" },
};
export {};
