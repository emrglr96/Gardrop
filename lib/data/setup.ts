import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { sql } from "@/lib/db";

/** db/schema.sql dosyasını çalıştırır (idempotent). Sadece yönetici çağırır. */
export async function runSchema(): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const file = path.join(process.cwd(), "db", "schema.sql");
    const text = await readFile(file, "utf8");
    const statements = text
      .split(/;\s*\n/)
      .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
      .filter(Boolean);
    const q = sql();
    for (const st of statements) await q.query(st);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function schemaStatus(): Promise<{ ready: boolean; tables: string[] }> {
  try {
    const rows = await sql()`
      select table_name from information_schema.tables
      where table_schema = 'public' order by table_name`;
    const tables = rows.map((r) => String((r as { table_name: string }).table_name));
    const need = ["users", "wardrobes", "items", "outfits", "outfit_items", "wears"];
    return { ready: need.every((t) => tables.includes(t)), tables };
  } catch {
    return { ready: false, tables: [] };
  }
}
