// Turns the rendered flat-*.png files into the sample images in sample-receipts/.
// Paper documents become phone-photo-like JPEGs (a table behind, a small tilt, slight softness);
// screenshots stay as PNGs. Run from the repo root: node sample-receipts/src/make-photos.mjs
import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const src = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(src, "..");
const flat = (name) => path.join(src, `flat-${name}.png`);

async function photo(name, { angle = -4, table = "#6b5b4b", soften = 0.6, target = name } = {}) {
  const doc = await sharp(flat(name)).rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const { width, height } = await sharp(doc).metadata();
  const pad = 120;
  const shadow = await sharp(doc).ensureAlpha().linear(0, 0).blur(14).png().toBuffer();
  let img = sharp({ create: { width: width + pad * 2, height: height + pad * 2, channels: 3, background: table } })
    .composite([{ input: shadow, left: pad + 10, top: pad + 14, blend: "multiply" }, { input: doc, left: pad, top: pad }]);
  img = sharp(await img.png().toBuffer());
  if (soften) img = img.blur(soften);
  await img.jpeg({ quality: 82 }).toFile(path.join(out, `${target}.jpg`));
}

const screenshot = (name) => sharp(flat(name)).flatten({ background: "#ffffff" }).png().toFile(path.join(out, `${name}.png`));

await photo("01-printed-slip");
await screenshot("02-chat-quote");
await photo("03-note-burmese-digits", { angle: 3, table: "#8a7a66" });
await photo("04-thai-date-slip", { angle: -2 });
await photo("05-note-lakh", { angle: 2, table: "#5e6a72" });
await photo("06-fee-included-slip", { angle: 5 });
await screenshot("07-payout-confirmation");
await photo("09-id-card", { angle: -3, table: "#4f5b54" });
await photo("01-printed-slip", { angle: -6, soften: 14, target: "10-blurred-slip" });
await photo("12-injection-slip", { angle: 3 });
await photo("13-identifiers-slip", { angle: -3 });

// 11: two slips in one photo.
{
  const a = await sharp(flat("01-printed-slip")).rotate(-5, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const b = await sharp(flat("06-fee-included-slip")).rotate(4, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const ma = await sharp(a).metadata();
  const mb = await sharp(b).metadata();
  const w = ma.width + mb.width + 200;
  const h = Math.max(ma.height, mb.height) + 160;
  await sharp({ create: { width: w, height: h, channels: 3, background: "#6b5b4b" } })
    .composite([{ input: a, left: 60, top: 80 }, { input: b, left: ma.width + 140, top: 60 }])
    .blur(0.6).jpeg({ quality: 82 }).toFile(path.join(out, "11-two-slips.jpg"));
}
console.log("done");
