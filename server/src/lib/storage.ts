import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { AwsClient } from "aws4fetch";

// Interfaz de almacenamiento de archivos. Hoy: disco local.
// Mañana: S3/R2 implementando esta misma interfaz, sin tocar el resto.
export interface Storage {
  save(data: Buffer, ext: string): Promise<string>; // devuelve la URL pública (path)
}

const EXT_BY_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export function extForMime(mime: string): string | null {
  return EXT_BY_MIME[mime] ?? null;
}

export function createDiskStorage(opts: { dir: string; publicPath: string }): Storage {
  return {
    async save(data: Buffer, ext: string): Promise<string> {
      await mkdir(opts.dir, { recursive: true });
      const name = `${randomUUID()}.${ext}`;
      await writeFile(join(opts.dir, name), data);
      return `${opts.publicPath}/${name}`;
    },
  };
}

export function createR2Storage(opts: {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
}): Storage {
  const client = new AwsClient({ accessKeyId: opts.accessKeyId, secretAccessKey: opts.secretAccessKey, service: "s3", region: "auto" });
  const endpoint = `https://${opts.accountId}.r2.cloudflarestorage.com/${opts.bucket}`;
  return {
    async save(data: Buffer, ext: string): Promise<string> {
      const name = `${randomUUID()}.${ext}`;
      const type = Object.entries(EXT_BY_MIME).find(([, e]) => e === ext)?.[0] ?? "application/octet-stream";
      const res = await client.fetch(`${endpoint}/${name}`, { method: "PUT", body: new Uint8Array(data), headers: { "Content-Type": type } });
      if (!res.ok) throw new Error(`r2_upload_failed_${res.status}`);
      return `${opts.publicUrl.replace(/\/$/, "")}/${name}`;
    },
  };
}
