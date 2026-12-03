import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | null = null;

/** Neon HTTP sürücüsü. Sadece sunucuda. `sql\`...\`` şablonu parametreleri güvenli bağlar. */
export function sql(): NeonQueryFunction<false, false> {
  if (client) return client;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL tanımlı olmalı.");
  client = neon(url);
  return client;
}

export function dbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}
