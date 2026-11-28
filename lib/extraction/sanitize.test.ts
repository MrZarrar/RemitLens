import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { sanitizeImage, UnreadableImageError } from "./sanitize";

// A synthetic photo carrying the kind of metadata a phone camera adds.
async function photoWithMetadata(width: number, height: number, orientation = 1) {
  return sharp({ create: { width, height, channels: 3, background: "#f4f1e8" } })
    .withExif({
      IFD0: { Make: "TestPhone", Model: "Camera 1", Copyright: "SAMPLE" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "16/1 42/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "98/1 34/1 0/1" },
    })
    .withMetadata({ orientation })
    .jpeg()
    .toBuffer();
}

describe("sanitizeImage", () => {
  it("removes all EXIF, XMP and IPTC metadata, including location", async () => {
    const input = await photoWithMetadata(800, 600);
    expect((await sharp(input).metadata()).exif).toBeDefined();

    const meta = await sharp(await sanitizeImage(input)).metadata();
    expect(meta.exif).toBeUndefined();
    expect(meta.xmp).toBeUndefined();
    expect(meta.iptc).toBeUndefined();
    expect(meta.format).toBe("jpeg");
  });

  it("shrinks a large photo so its longest edge is 1,600 px", async () => {
    const meta = await sharp(await sanitizeImage(await photoWithMetadata(3000, 2000))).metadata();
    expect(meta.width).toBe(1600);
    expect(meta.height).toBe(1067);
  });

  it("does not enlarge a small photo", async () => {
    const meta = await sharp(await sanitizeImage(await photoWithMetadata(640, 480))).metadata();
    expect([meta.width, meta.height]).toEqual([640, 480]);
  });

  it("keeps a sideways phone photo upright after dropping its orientation tag", async () => {
    const meta = await sharp(await sanitizeImage(await photoWithMetadata(800, 600, 6))).metadata();
    expect([meta.width, meta.height]).toEqual([600, 800]);
    expect(meta.orientation).toBeUndefined();
  });

  it("accepts PNG and WebP", async () => {
    for (const format of ["png", "webp"] as const) {
      const input = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#fff" } }).toFormat(format).toBuffer();
      expect((await sharp(await sanitizeImage(input)).metadata()).format).toBe("jpeg");
    }
  });

  it("refuses files that are not a supported image", async () => {
    await expect(sanitizeImage(Buffer.from("not an image"))).rejects.toBeInstanceOf(UnreadableImageError);
    const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#fff" } }).gif().toBuffer();
    await expect(sanitizeImage(gif)).rejects.toBeInstanceOf(UnreadableImageError);
  });
});
