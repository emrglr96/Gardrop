import "server-only";
import { sql } from "@/lib/db";
import { ensureSchema } from "./setup";

export const FEEDBACK_KINDS = ["istek", "hata", "oneri"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];
export const FEEDBACK_KIND_LABELS: Record<FeedbackKind, string> = { istek: "İstek", hata: "Hata", oneri: "Öneri" };
export const FEEDBACK_STATUSES = ["yeni", "okundu", "cozuldu"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];
export const FEEDBACK_STATUS_LABELS: Record<FeedbackStatus, string> = { yeni: "Yeni", okundu: "Okundu", cozuldu: "Çözüldü" };

export interface Feedback {
  id: string;
  user_id: string;
  kind: FeedbackKind;
  message: string;
  status: FeedbackStatus;
  created_at: string;
  user_name?: string;
}

/** Tablo henüz yoksa (eski kurulum) bir kez şemayı tamamlar ve tekrar dener. */
async function withTable<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof Error && /relation "feedback" does not exist/.test(e.message)) {
      await ensureSchema();
      return fn();
    }
    throw e;
  }
}

export async function createFeedback(userId: string, kind: string, message: string): Promise<void> {
  const k: FeedbackKind = FEEDBACK_KINDS.includes(kind as FeedbackKind) ? (kind as FeedbackKind) : "istek";
  const m = message.trim().slice(0, 1000);
  if (m.length < 3) throw new Error("Mesaj çok kısa.");
  await withTable(() => sql()`insert into feedback (user_id, kind, message) values (${userId}, ${k}, ${m})`);
}

export async function listFeedbackForUser(userId: string): Promise<Feedback[]> {
  return withTable(async () => (await sql()`
    select * from feedback where user_id = ${userId} order by created_at desc limit 50`) as unknown as Feedback[]);
}

export async function listFeedbackForAdmin(): Promise<Feedback[]> {
  return withTable(async () => (await sql()`
    select f.*, u.name as user_name from feedback f join users u on u.id = f.user_id
    order by (f.status = 'yeni') desc, f.created_at desc limit 200`) as unknown as Feedback[]);
}

export async function countNewFeedback(): Promise<number> {
  const [r] = await withTable(async () => (await sql()`select count(*)::int as n from feedback where status = 'yeni'`) as { n: number }[]);
  return r.n;
}

export async function setFeedbackStatus(id: string, status: string): Promise<void> {
  const s: FeedbackStatus = FEEDBACK_STATUSES.includes(status as FeedbackStatus) ? (status as FeedbackStatus) : "okundu";
  await sql()`update feedback set status = ${s} where id = ${id}`;
}

export async function deleteFeedback(id: string): Promise<void> {
  await sql()`delete from feedback where id = ${id}`;
}
