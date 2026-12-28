import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const demo = (name: string) => fileURLToPath(new URL(`demo/${name}.ts`, import.meta.url));
const NODE = /^node:/, OUTSIDE = new Set(["pg", "argon2", "nodemailer", "resend", "aws4fetch"]);

/** Builds the demo: the same server and web, with what they need from outside replaced by the files of demo/. */
export default defineConfig({
  root: "demo",
  base: "./",
  build: { outDir: "../dist-demo", emptyOutDir: true, target: "es2022" },
  define: { "import.meta.env.VITE_API_URL": '"/api"', "process.env": "globalThis.process.env" },
  optimizeDeps: { exclude: ["@electric-sql/pglite"] },
  plugins: [
    {
      name: "in-the-browser",
      enforce: "pre",
      resolveId(id, from = "") {
        if (NODE.test(id) && from.includes("/server/src/")) return demo("node");
        if (OUTSIDE.has(id) || (id.endsWith("/lib/storage.ts") && from.includes("/server/src/"))) return demo("outside");
        if (id === "fastify") return demo("fastify");
        if (id === "socket.io" || id === "socket.io-client") return demo("bus");
        if (id.startsWith("@fastify/")) return "\0nothing";
      },
      load: (id) => (id === "\0nothing" ? "export default null" : undefined),
    },
    react(),
    tailwindcss(),
  ],
});
