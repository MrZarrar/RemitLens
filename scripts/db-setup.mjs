import { readdir, readFile } from "node:fs/promises";
import postgres from "postgres";

const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error("Set SUPABASE_DB_URL to run database setup. See .env.example.");
  process.exit(1);
}

async function setup() {
  const sql = postgres(url, { ssl: "require", onnotice: () => {} });
  try {
    const root = new URL("../supabase/", import.meta.url);
    const files = (await readdir(new URL("migrations/", root)))
      .filter(name => name.endsWith(".sql")).sort().map(name => "migrations/" + name);
    for (const file of [...files, "seed.sql"]) {
      console.log(file);
      const contents = await readFile(new URL(file, root), "utf8");
      await sql.begin(tx => tx.unsafe(contents));
    }
  } finally {
    await sql.end();
  }
}

setup().catch((error) => {
  // Show why it failed, but never the connection string or its password.
  const message = String(error?.message ?? error).replaceAll(url, "<SUPABASE_DB_URL>");
  console.error(`Database setup failed: ${message}`);
  process.exitCode = 1;
});
