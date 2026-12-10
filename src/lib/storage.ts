import { writeFile, mkdir, unlink } from "fs/promises";
import path from "path";
import crypto from "crypto";

const MAX_BYTES = (Number(process.env.MAX_UPLOAD_SIZE_MB) || 5) * 1024 * 1024;

/**
 * Inspect magic bytes to guarantee real image files (blocks renamed executables/scripts)
 */
export function detectImageMime(buffer: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export async function saveUploadedPhoto(file: File): Promise<{
  imageUrl: string;
  mimeType: string;
  fileSize: number;
}> {
  if (file.size === 0 || file.size > MAX_BYTES) {
    throw new Error(`حجم تصویر باید کمتر از ${Math.round(MAX_BYTES / 1024 / 1024)} مگابایت باشد.`);
  }
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (buffer.length === 0 || buffer.length > MAX_BYTES) {
    throw new Error(`حجم تصویر باید کمتر از ${Math.round(MAX_BYTES / 1024 / 1024)} مگابایت باشد.`);
  }

  const realMime = detectImageMime(buffer);
  if (!realMime) {
    throw new Error("فقط تصاویر معتبر با فرمت JPG، PNG یا WebP مجاز هستند.");
  }

  const ext = realMime === "image/png" ? "png" : realMime === "image/webp" ? "webp" : "jpg";
  const fileName = `yalda-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads", "photos");
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, fileName), buffer);

  return {
    imageUrl: `/uploads/photos/${fileName}`,
    mimeType: realMime,
    fileSize: buffer.length,
  };
}

export async function deleteUploadedPhoto(imageUrl: string) {
  if (!imageUrl.startsWith("/uploads/photos/")) return;
  const safeName = path.basename(imageUrl);
  const fullPath = path.join(process.cwd(), "public", "uploads", "photos", safeName);
  try {
    await unlink(fullPath);
  } catch {
    // ignore if already removed
  }
}
