import sharp from "sharp";

// Upload limits shared by the capture screen and the extract route (see docs/extraction.md).
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ACCEPTED_FORMATS = ["jpeg", "png", "webp"];
const LONGEST_EDGE = 1600;

export class UnreadableImageError extends Error {}

// Re-encodes a photo so nothing but the pixels survives: no EXIF (location, device, time), no XMP, no IPTC.
// The result lives only in memory; nothing here writes to disk.
export async function sanitizeImage(input: Buffer): Promise<Buffer> {
  let format: string | undefined;
  try {
    format = (await sharp(input).metadata()).format;
  } catch {
    throw new UnreadableImageError("Not an image");
  }
  if (!format || !ACCEPTED_FORMATS.includes(format)) throw new UnreadableImageError(`Unsupported format: ${format}`);

  return sharp(input)
    .rotate() // apply the EXIF orientation before the metadata is dropped, so the receipt stays upright
    .resize({ width: LONGEST_EDGE, height: LONGEST_EDGE, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 82 })
    .toBuffer();
}
