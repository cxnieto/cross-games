// What the server asks of Node, answered by the browser.
import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";

const sql = import.meta.glob("../../server/src/db/migrations/*.sql", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const base = (p: string) => p.split("/").pop()!;

const text = { utf8: [utf8ToBytes, (b: Uint8Array) => new TextDecoder().decode(b)], hex: [hexToBytes, bytesToHex], base64url: [
  (x: string) => Uint8Array.from(atob(x.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0)),
  (b: Uint8Array) => btoa(String.fromCharCode(...b)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, ""),
] } as const;
class Bytes extends Uint8Array {
  static of_(x: string, as: keyof typeof text = "utf8") { return new Bytes(text[as][0](x)); }
  override toString(as: keyof typeof text = "utf8") { return text[as][1](this); }
}
(globalThis as any).Buffer ??= { from: Bytes.of_ };
export const join = (...p: string[]) => p.join("/"), resolve = join, dirname = () => "", fileURLToPath = () => "";
export const existsSync = () => false;
export const readdir = async () => Object.keys(sql).map(base);
export const readFile = async (p: string) => sql[Object.keys(sql).find((k) => base(k) === base(p))!]!;
export const mkdir = async () => {}, writeFile = mkdir;
export const randomUUID = () => crypto.randomUUID();
export const randomInt = (a: number, b: number) => a + Math.floor(Math.random() * (b - a));
export const timingSafeEqual = (a: Uint8Array, b: Uint8Array) => a.every((x, i) => x === b[i]);
export const createHmac = (_: string, key: string) => ({
  update: (text: string) => ({ digest: () => bytesToHex(hmac(sha256, utf8ToBytes(key), utf8ToBytes(text))) }),
});
