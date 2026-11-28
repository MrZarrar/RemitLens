import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EXTRACTION_PROMPT } from "./prompt";
import { modelOutputJsonSchema } from "./schema";

// Reads a sanitised receipt image with an OpenAI model through the Codex CLI, signed in with ChatGPT (OAuth).
// No API key: the laptop running the app must have `codex login` done. See docs/extraction.md.
const CODEX_BIN = process.env.CODEX_BIN || "codex";
const MODEL = process.env.EXTRACT_MODEL || "gpt-6-luna";
const EFFORT = process.env.EXTRACT_EFFORT || "low";
const TIMEOUT_MS = 60_000;

// Codex is an agent; for reading a receipt it gets no tools at all, so text in a photo can't make it act.
const DISABLED_FEATURES = [
  "apps", "plugins", "remote_plugin", "browser_use", "browser_use_external", "computer_use", "image_generation",
  "multi_agent", "shell_tool", "unified_exec", "hooks", "goals", "skill_search", "tool_suggest", "in_app_browser", "view_image",
];

const { $schema: _draft, ...outputSchema } = modelOutputJsonSchema as Record<string, unknown>;
void _draft;

export class ReaderUnavailableError extends Error {}

function run(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = execFile(CODEX_BIN, args, { timeout: TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024, env: { ...process.env, NO_COLOR: "1" } }, (error) => {
      if (error) reject(new ReaderUnavailableError(error.killed ? "Timed out" : "Codex exited with an error"));
      else resolve();
    });
    child.stdin?.end(); // codex exec waits for piped stdin to close before it starts
  });
}

// Returns the model's raw JSON answer (unvalidated). The image exists on disk only inside a private temp folder
// for the length of the call, and the folder is deleted afterwards, whatever happens.
export async function readReceipt(image: Buffer): Promise<unknown> {
  const dir = await mkdtemp(join(tmpdir(), "remitlens-"));
  try {
    const imagePath = join(dir, "receipt.jpg");
    const schemaPath = join(dir, "schema.json");
    const outputPath = join(dir, "answer.json");
    await writeFile(imagePath, image, { mode: 0o600 });
    await writeFile(schemaPath, JSON.stringify(outputSchema));
    await run([
      "exec", "--ephemeral", "--ignore-user-config", "--ignore-rules", "--skip-git-repo-check",
      "--sandbox", "read-only", "--cd", dir, "--model", MODEL,
      "-c", `model_reasoning_effort="${EFFORT}"`, "-c", 'web_search="disabled"',
      ...DISABLED_FEATURES.flatMap((feature) => ["--disable", feature]),
      "--image", imagePath, "--output-schema", schemaPath, "--output-last-message", outputPath,
      EXTRACTION_PROMPT,
    ]);
    try {
      return JSON.parse(await readFile(outputPath, "utf8"));
    } catch {
      return null; // not JSON: the validator treats it as a schema mismatch
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
