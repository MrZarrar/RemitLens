import { z } from "zod";

const confidenceSchema = z.enum(["high", "low"]);
const numberSchema = z.number().finite();

export const modelOutputSchema = z.strictObject({
  status: z.enum(["ok", "not_a_record", "id_document", "unreadable", "several_transfers"]),
  documentType: z.enum(["printed_receipt", "screenshot", "handwritten_note"]).nullable(),
  date: z.strictObject({
    year: numberSchema,
    month: numberSchema,
    day: numberSchema,
    calendar: z.enum(["gregorian", "thai_buddhist", "unknown"]),
  }).nullable(),
  bahtPaid: numberSchema.nullable(),
  fee: numberSchema.nullable(),
  feeIncludedInBahtPaid: z.boolean().nullable(),
  kyatPromised: numberSchema.nullable(),
  kyatReceived: numberSchema.nullable(),
  quote: z.strictObject({ kyat: numberSchema, baht: numberSchema }).nullable(),
  confidence: z.strictObject({
    date: confidenceSchema,
    bahtPaid: confidenceSchema,
    fee: confidenceSchema,
    kyatPromised: confidenceSchema,
    kyatReceived: confidenceSchema,
    quote: confidenceSchema,
  }),
});

export type ModelOutput = z.infer<typeof modelOutputSchema>;
export const modelOutputJsonSchema = z.toJSONSchema(modelOutputSchema);

export type Confidence = "high" | "low";
export type ProposalField = "date" | "bahtPaid" | "fee" | "kyatPromised" | "kyatReceived";

export type Proposal = {
  date: string;
  bahtPaid: number | null;
  fee: number | null;
  kyatPromised: number | null;
  kyatReceived: number | null;
  confidence: Record<ProposalField, Confidence>;
};

export type ExtractResponse =
  | { status: "ok"; proposal: Proposal }
  | { status: "refused"; reason: "not_a_record" | "id_document" | "unreadable" | "several_transfers" }
  | { status: "error"; reason: "wrong_type" | "too_large" | "reader_unavailable" };
