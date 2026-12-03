import "server-only";
import { sql } from "@/lib/db";
import { randomCode } from "@/lib/crypto";
import { INVITE_CODE_RE } from "@/lib/auth-shared";

export interface Invite {
  code: string;
  label: string;
  max_uses: number;
  used_count: number;
  created_at: string;
  last_used_at: string | null;
}

export function inviteUsable(i: Invite): boolean {
  return i.max_uses === 0 || i.used_count < i.max_uses;
}

export async function listInvites(): Promise<Invite[]> {
  const rows = await sql()`select * from invites order by created_at desc`;
  return rows as Invite[];
}

export async function createInvite(label: string, maxUses: number): Promise<Invite> {
  const code = randomCode(8);
  const rows = await sql()`
    insert into invites (code, label, max_uses) values (${code}, ${label}, ${maxUses}) returning *`;
  return rows[0] as Invite;
}

export async function deleteInvite(code: string) {
  await sql()`delete from invites where code = ${code}`;
}

/** Kod geçerli ve kotası dolmamışsa daveti döner. */
export async function findUsableInvite(code: string | undefined | null): Promise<Invite | null> {
  if (!code || !INVITE_CODE_RE.test(code)) return null;
  const rows = await sql()`select * from invites where code = ${code} limit 1`;
  const inv = rows[0] as Invite | undefined;
  return inv && inviteUsable(inv) ? inv : null;
}

export async function consumeInvite(code: string) {
  await sql()`update invites set used_count = used_count + 1, last_used_at = now() where code = ${code}`;
}
