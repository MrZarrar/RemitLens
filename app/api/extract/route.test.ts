import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The model is never called in these tests: readReceipt is replaced, so they run offline and for free.
// `npm run check:receipts` covers the real model.
const readReceipt = vi.fn();
vi.mock("@/lib/extraction/reader", () => ({
  readReceipt: (image: Buffer) => readReceipt(image),
  ReaderUnavailableError: class ReaderUnavailableError extends Error {},
}));
const { POST } = await import("./route");
const { ReaderUnavailableError } = await import("@/lib/extraction/reader");

const goodAnswer = {
  status: "ok", documentType: "printed_receipt",
  date: { year: 2026, month: 11, day: 22, calendar: "gregorian" },
  bahtPaid: 6000, fee: null, feeIncludedInBahtPaid: null, kyatPromised: 852000, kyatReceived: null, quote: null,
  confidence: { date: "high", bahtPaid: "high", fee: "high", kyatPromised: "high", kyatReceived: "high", quote: "high" },
};

async function upload(file?: { bytes: Buffer | string; type: string }) {
  const form = new FormData();
  if (file) form.append("photo", new File([typeof file.bytes === "string" ? file.bytes : new Uint8Array(file.bytes)], "receipt", { type: file.type }));
  const response = await POST(new Request("http://localhost/api/extract", { method: "POST", body: form }));
  return { status: response.status, body: await response.json() };
}

const jpeg = await sharp({ create: { width: 400, height: 300, channels: 3, background: "#fff" } })
  .withExif({ IFD0: { Make: "TestPhone" } }).jpeg().toBuffer();

beforeEach(() => { vi.spyOn(console, "info").mockImplementation(() => {}); });
afterEach(() => { readReceipt.mockReset(); vi.restoreAllMocks(); });

describe("POST /api/extract", () => {
  it("returns the checked proposal and sends the model a photo without metadata", async () => {
    readReceipt.mockResolvedValue(goodAnswer);
    const { status, body } = await upload({ bytes: jpeg, type: "image/jpeg" });
    expect(status).toBe(200);
    expect(body).toMatchObject({ status: "ok", proposal: { date: "2026-11-22", bahtPaid: 6000, kyatPromised: 852000 } });
    const sent: Buffer = readReceipt.mock.calls[0][0];
    expect((await sharp(sent).metadata()).exif).toBeUndefined();
  });

  it("passes a refusal through", async () => {
    readReceipt.mockResolvedValue({ ...goodAnswer, status: "id_document", bahtPaid: null, kyatPromised: null });
    expect((await upload({ bytes: jpeg, type: "image/jpeg" })).body).toEqual({ status: "refused", reason: "id_document" });
  });

  it("retries a wrong-shaped answer once", async () => {
    readReceipt.mockResolvedValueOnce({ nonsense: true }).mockResolvedValueOnce(goodAnswer);
    const { body } = await upload({ bytes: jpeg, type: "image/jpeg" });
    expect(body.status).toBe("ok");
    expect(readReceipt).toHaveBeenCalledTimes(2);
  });

  it("falls back to typing after two wrong-shaped answers", async () => {
    readReceipt.mockResolvedValue(null);
    const { status, body } = await upload({ bytes: jpeg, type: "image/jpeg" });
    expect([status, body]).toEqual([503, { status: "error", reason: "reader_unavailable" }]);
    expect(readReceipt).toHaveBeenCalledTimes(2);
  });

  it("falls back to typing when Codex is unavailable", async () => {
    readReceipt.mockRejectedValue(new ReaderUnavailableError("Timed out"));
    expect((await upload({ bytes: jpeg, type: "image/jpeg" })).body).toEqual({ status: "error", reason: "reader_unavailable" });
  });

  it("refuses bad uploads before calling the model", async () => {
    expect((await upload()).status).toBe(400);
    expect((await upload({ bytes: "GIF89a", type: "image/gif" })).body.reason).toBe("wrong_type");
    expect((await upload({ bytes: "not an image", type: "image/jpeg" })).body.reason).toBe("wrong_type");
    expect((await upload({ bytes: Buffer.alloc(11 * 1024 * 1024), type: "image/jpeg" })).body.reason).toBe("too_large");
    expect(readReceipt).not.toHaveBeenCalled();
  });
});
