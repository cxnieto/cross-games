// The services that a demo cannot have: a mail server, a Postgres, a bucket and a slow password hash.
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { note } from "./note.ts";

const quick = async (text: string) => `demo:${bytesToHex(sha256(utf8ToBytes(text)))}`;
export default {
  types: { setTypeParser() {}, builtins: {} }, Pool: class {}, // pg
  argon2id: 2, hash: quick, verify: async (stored: string, text: string) => stored === (await quick(text)), // argon2
  createTransport: () => ({ sendMail: async (m: { to: string; text: string }) => note(`Correo para ${m.to}`, m.text) }), // nodemailer
};
export class Resend {}
export class AwsClient {}
/** Pictures stay in the database of the page. */
export const extForMime = (mime: string) => ({ "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" })[mime] ?? null;
export const createR2Storage = () => null;
export const createDiskStorage = () => ({
  save: (data: Uint8Array<ArrayBuffer>, ext: string) => new Promise<string>((done) => {
    const r = new FileReader(); r.onload = () => done(String(r.result)); r.readAsDataURL(new Blob([data], { type: `image/${ext === "jpg" ? "jpeg" : ext}` }));
  }),
});
