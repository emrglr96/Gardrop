import "server-only";
import { sql } from "@/lib/db";
import { deletePhotos, deletePrefix } from "@/lib/storage";
import { createWardrobe, listWardrobes } from "./wardrobes";
import { ensureSchema } from "./setup";
import type { Gender } from "@/lib/constants";

export interface Chat {
  id: string;
  user_a: string;
  user_b: string;
  wardrobe_a: string | null;
  wardrobe_b: string | null;
  created_at: string;
}
export interface ChatMessage {
  id: string;
  chat_id: string;
  sender_id: string;
  body: string | null;
  photo_path: string | null;
  thumb_path: string | null;
  created_at: string;
}
export interface MyChat {
  id: string;
  partner_id: string;
  partner_name: string;
  wardrobe_id: string | null;
  unread: number;
}

/** Gizli çekmecenin adı: cinsiyete göre. */
export const HIDDEN_DRAWER_NAME: Record<Gender, string> = { kadin: "Fileli çorap çekmecesi", erkek: "Çorap çekmecesi" };

async function withTables<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof Error && /relation "chat[a-z_]*" does not exist/.test(e.message)) {
      await ensureSchema();
      return fn();
    }
    throw e;
  }
}

/** Kişinin gizli çekmecesi: adı eşleşen varsa o, yoksa yeni oluşturulur. */
async function ensureDrawer(userId: string, gender: Gender): Promise<string> {
  const name = HIDDEN_DRAWER_NAME[gender];
  const existing = (await listWardrobes(userId)).find((w) => w.name.toLocaleLowerCase("tr") === name.toLocaleLowerCase("tr"));
  if (existing) return existing.id;
  const w = await createWardrobe(userId, name, gender === "kadin" ? "lavanta" : "gece", "cekmece");
  return w.id;
}

/** Yönetici: iki kişiyi eşleştirir. Zaten varsa mevcut sohbeti döner. */
export async function createChat(a: { id: string; gender: Gender }, b: { id: string; gender: Gender }): Promise<Chat> {
  if (a.id === b.id) throw new Error("İki farklı kişi seç.");
  return withTables(async () => {
    const found = (await sql()`
      select * from chats where (user_a = ${a.id} and user_b = ${b.id}) or (user_a = ${b.id} and user_b = ${a.id}) limit 1`) as unknown as Chat[];
    if (found[0]) return found[0];
    const [wa, wb] = await Promise.all([ensureDrawer(a.id, a.gender), ensureDrawer(b.id, b.gender)]);
    const [c] = (await sql()`
      insert into chats (user_a, user_b, wardrobe_a, wardrobe_b) values (${a.id}, ${b.id}, ${wa}, ${wb}) returning *`) as unknown as Chat[];
    return c;
  });
}

export interface AdminChatRow extends Chat {
  name_a: string;
  name_b: string;
  message_count: number;
}

/** Yönetici listesi: kimler eşli, kaç mesaj. İçerik yok. */
export async function listChatsForAdmin(): Promise<AdminChatRow[]> {
  return withTables(async () => (await sql()`
    select c.*, ua.name as name_a, ub.name as name_b,
      (select count(*)::int from chat_messages m where m.chat_id = c.id) as message_count
    from chats c join users ua on ua.id = c.user_a join users ub on ub.id = c.user_b
    order by c.created_at desc`) as unknown as AdminChatRow[]);
}

/** Sohbeti ve fotoğraflarını siler. Çekmeceler kalır (içinde parça olabilir). */
export async function deleteChat(id: string) {
  await sql()`delete from chats where id = ${id}`;
  await deletePrefix(`chat/${id}/`).catch(() => undefined);
}

/** Kişinin katıldığı sohbet(ler) ve okunmamış sayısı. */
export async function listMyChats(userId: string): Promise<MyChat[]> {
  return withTables(async () => (await sql()`
    select c.id,
      case when c.user_a = ${userId} then c.user_b else c.user_a end as partner_id,
      case when c.user_a = ${userId} then ub.name else ua.name end as partner_name,
      case when c.user_a = ${userId} then c.wardrobe_a else c.wardrobe_b end as wardrobe_id,
      (select count(*)::int from chat_messages m
         where m.chat_id = c.id and m.sender_id <> ${userId}
           and m.created_at > coalesce((select r.last_read_at from chat_reads r where r.chat_id = c.id and r.user_id = ${userId}), 'epoch'::timestamptz)) as unread
    from chats c join users ua on ua.id = c.user_a join users ub on ub.id = c.user_b
    where c.user_a = ${userId} or c.user_b = ${userId}
    order by c.created_at`) as unknown as MyChat[]);
}

export async function getMyChat(userId: string, chatId: string): Promise<MyChat | null> {
  if (!/^[0-9a-f-]{36}$/i.test(chatId)) return null;
  return (await listMyChats(userId)).find((c) => c.id === chatId) ?? null;
}

export async function isParticipant(userId: string, chatId: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(chatId)) return false;
  const r = (await sql()`select 1 from chats where id = ${chatId} and (user_a = ${userId} or user_b = ${userId}) limit 1`) as unknown[];
  return r.length > 0;
}

/** Mesajlar: `after` verilirse ondan sonrakiler; yoksa son `limit`. */
export async function listMessages(chatId: string, after?: string | null, limit = 100): Promise<ChatMessage[]> {
  if (after) {
    return (await sql()`
      select * from chat_messages where chat_id = ${chatId} and created_at > ${after}::timestamptz
      order by created_at asc limit ${limit}`) as unknown as ChatMessage[];
  }
  const rows = (await sql()`
    select * from chat_messages where chat_id = ${chatId} order by created_at desc limit ${limit}`) as unknown as ChatMessage[];
  return rows.reverse();
}

export async function sendMessage(chatId: string, senderId: string, body: string | null, photo_path: string | null, thumb_path: string | null): Promise<ChatMessage> {
  const text = body?.trim().slice(0, 2000) || null;
  if (!text && !photo_path) throw new Error("Boş mesaj.");
  const [m] = (await sql()`
    insert into chat_messages (chat_id, sender_id, body, photo_path, thumb_path)
    values (${chatId}, ${senderId}, ${text}, ${photo_path}, ${thumb_path}) returning *`) as unknown as ChatMessage[];
  await markRead(chatId, senderId);
  return m;
}

export async function deleteMessage(chatId: string, senderId: string, id: string) {
  const rows = (await sql()`
    delete from chat_messages where id = ${id} and chat_id = ${chatId} and sender_id = ${senderId} returning photo_path, thumb_path`) as { photo_path: string | null; thumb_path: string | null }[];
  const paths = rows.flatMap((r) => [r.photo_path, r.thumb_path]).filter((p): p is string => Boolean(p));
  if (paths.length) await deletePhotos(paths).catch(() => undefined);
}

export async function markRead(chatId: string, userId: string) {
  await sql()`
    insert into chat_reads (chat_id, user_id, last_read_at) values (${chatId}, ${userId}, now())
    on conflict (chat_id, user_id) do update set last_read_at = now()`;
}
