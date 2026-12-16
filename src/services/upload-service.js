import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { ServiceError } from "@/utils/errors";

export const MAX_POSTER_BYTES = 2 * 1024 * 1024;
export const UPLOAD_DIR = path.join(process.cwd(), "uploads");
export const MEDIA_PREFIX = "/media/";
export const MEDIA_FILE_PATTERN = /^[a-f0-9-]{36}\.(jpg|png|webp)$/;

export const MIME_BY_EXTENSION = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// Detect the real format from magic bytes; the browser-supplied MIME type is not trusted.
export function detectImageType(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export function validatePoster(file) {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (file.size > MAX_POSTER_BYTES) {
    throw new ServiceError("Ukuran poster maksimal 2 MB.", { fieldErrors: { poster: "Ukuran poster maksimal 2 MB." } });
  }
  return file;
}

export function toPosterDataUrl(bytes, extension) {
  return `data:${MIME_BY_EXTENSION[extension]};base64,${bytes.toString("base64")}`;
}

// Returns the public path of the saved poster, or null when no file was sent.
// On serverless (Vercel) where the local filesystem is ephemeral/read-only,
// persist the validated image as a data URL in PostgreSQL instead.
export async function savePoster(file) {
  if (!validatePoster(file)) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  const extension = detectImageType(bytes);
  if (!extension) {
    throw new ServiceError("Poster harus berupa gambar JPG, PNG, atau WebP.", { fieldErrors: { poster: "Poster harus berupa gambar JPG, PNG, atau WebP." } });
  }
  if (process.env.VERCEL) {
    return toPosterDataUrl(bytes, extension);
  }
  const fileName = `${randomUUID()}.${extension}`;
  try {
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, fileName), bytes);
    return `${MEDIA_PREFIX}${fileName}`;
  } catch (error) {
    if (error?.code === "EROFS" || error?.code === "EACCES" || error?.code === "EPERM") {
      return toPosterDataUrl(bytes, extension);
    }
    throw error;
  }
}

// Only uploaded files are deleted; seeded posters in public/ stay untouched.
export async function deletePoster(posterPath) {
  if (!posterPath?.startsWith(MEDIA_PREFIX)) return;
  const fileName = posterPath.slice(MEDIA_PREFIX.length);
  if (!MEDIA_FILE_PATTERN.test(fileName)) return;
  await unlink(path.join(UPLOAD_DIR, fileName)).catch(() => {});
}

export async function readUploadedPoster(fileName) {
  if (!MEDIA_FILE_PATTERN.test(fileName)) return null;
  try {
    return await readFile(path.join(UPLOAD_DIR, fileName));
  } catch {
    return null;
  }
}
