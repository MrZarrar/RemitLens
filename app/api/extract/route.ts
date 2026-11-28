import { readReceipt, ReaderUnavailableError } from "@/lib/extraction/reader";
import { ACCEPTED_TYPES, MAX_UPLOAD_BYTES, sanitizeImage, UnreadableImageError } from "@/lib/extraction/sanitize";
import type { ExtractResponse } from "@/lib/extraction/schema";
import { validateModelOutput } from "@/lib/extraction/validate";

export const runtime = "nodejs";

type ErrorReason = Extract<ExtractResponse, { status: "error" }>["reason"];
const fail = (reason: ErrorReason, status: number) => Response.json({ status: "error", reason } satisfies ExtractResponse, { status });

// Today in Thailand, where the worker is, as YYYY-MM-DD.
const bangkokToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());

// POST a photo as multipart form field "photo". See docs/extraction.md for the full contract.
// The photo is never kept or logged: it is sanitised in memory, read once, and dropped. Logs hold only the outcome.
export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("wrong_type", 400);
  }

  const photo = form.get("photo");
  if (!(photo instanceof File)) return fail("wrong_type", 400);
  if (photo.size > MAX_UPLOAD_BYTES) return fail("too_large", 413);
  if (!ACCEPTED_TYPES.includes(photo.type)) return fail("wrong_type", 415);

  let image: Buffer;
  try {
    image = await sanitizeImage(Buffer.from(await photo.arrayBuffer()));
  } catch (error) {
    if (error instanceof UnreadableImageError) return fail("wrong_type", 415);
    throw error;
  }

  const started = Date.now();
  try {
    for (let attempt = 1; attempt <= 2; attempt++) {
      const result = validateModelOutput(await readReceipt(image), bangkokToday());
      if (result.status !== "invalid") {
        console.info(`extract: ${result.status}${result.status === "refused" ? ` (${result.reason})` : ""} in ${Date.now() - started} ms`);
        return Response.json(result satisfies ExtractResponse);
      }
    }
    console.info(`extract: invalid answer twice in ${Date.now() - started} ms`);
  } catch (error) {
    if (!(error instanceof ReaderUnavailableError)) throw error;
    console.info(`extract: reader unavailable (${error.message}) after ${Date.now() - started} ms`);
  }
  return fail("reader_unavailable", 503);
}
