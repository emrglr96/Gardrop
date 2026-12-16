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
      .replace(/--[^\n]*/g, "") // önce yorumlar (satır sonu yorumları ';' bölmesini bozmasın)
      .split(/;\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const q = sql();
    for (const st of statements) await q.query(st);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

const NEED_TABLES = ["users", "wardrobes", "items", "outfits", "outfit_items", "wears", "invites", "feedback", "chats", "chat_messages", "chat_reads"];
// Sonradan eklenen sütunlar: biri eksikse şema yeniden çalıştırılmalı.
const NEED_COLUMNS: [string, string][] = [
  ["users", "gender"],
  ["users", "invite_code"],
  ["wardrobes", "color"],
];

export async function schemaStatus(): Promise<{ ready: boolean; tables: string[] }> {
  try {
    const rows = await sql()`
      select table_name from information_schema.tables
      where table_schema = 'public' order by table_name`;
    const tables = rows.map((r) => String((r as { table_name: string }).table_name));
    if (!NEED_TABLES.every((t) => tables.includes(t))) return { ready: false, tables };
    const cols = await sql()`
      select table_name, column_name from information_schema.columns
      where table_schema = 'public'`;
    const have = new Set(cols.map((c) => `${(c as { table_name: string }).table_name}.${(c as { column_name: string }).column_name}`));
    return { ready: NEED_COLUMNS.every(([t, c]) => have.has(`${t}.${c}`)), tables };
  } catch {
    return { ready: false, tables: [] };
  }
}

/** Şema eksikse (ilk kurulum veya yeni sütun) otomatik tamamlar. */
export async function ensureSchema(): Promise<{ ready: boolean; tables: string[]; error?: string }> {
  const st = await schemaStatus();
  if (st.ready) return st;
  const r = await runSchema();
  const after = await schemaStatus();
  return r.ok ? after : { ...after, error: r.error };
}
