import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Lets tests import app code the way the app does ("@/lib/...").
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
});
