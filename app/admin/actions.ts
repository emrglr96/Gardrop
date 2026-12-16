"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { ADMIN_COOKIE, LONG_COOKIE_SECONDS, adminCookieValue, cookieBase, isAppKey } from "@/lib/auth-shared";
import { deleteUserCompletely } from "@/lib/data/users";
import { runSchema } from "@/lib/data/setup";
import { createInvite, deleteInvite } from "@/lib/data/invites";
import { deleteFeedback, setFeedbackStatus } from "@/lib/data/feedback";
import { createChat, deleteChat } from "@/lib/data/chats";
import { getUserById } from "@/lib/data/users";

export async function adminGirisAction(form: FormData) {
  const key = String(form.get("key") ?? "");
  if (!isAppKey(key)) redirect("/admin/giris?hata=1");
  const v = await adminCookieValue();
  if (!v) redirect("/admin/giris?hata=1");
  (await cookies()).set(ADMIN_COOKIE, v, { ...cookieBase, maxAge: LONG_COOKIE_SECONDS });
  redirect("/admin");
}

export async function adminCikisAction() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/giris");
}

export async function deleteUserAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!id) return;
  await deleteUserCompletely(id);
  revalidatePath("/admin");
}

export async function runSchemaAction() {
  await requireAdmin();
  const r = await runSchema();
  revalidatePath("/admin");
  if (!r.ok) redirect(`/admin?hata=${encodeURIComponent(r.error)}`);
  redirect("/admin?kuruldu=1");
}

export async function createInviteAction(form: FormData) {
  await requireAdmin();
  const label = String(form.get("label") ?? "").trim().slice(0, 40);
  const maxUses = Math.max(0, Math.min(1000, Number(form.get("max_uses") ?? 1) || 0));
  await createInvite(label, maxUses);
  revalidatePath("/admin");
}

export async function deleteInviteAction(form: FormData) {
  await requireAdmin();
  const code = String(form.get("code") ?? "");
  if (!code) return;
  await deleteInvite(code);
  revalidatePath("/admin");
}

export async function setFeedbackStatusAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await setFeedbackStatus(id, String(form.get("status") ?? ""));
  revalidatePath("/admin");
  redirect("/admin#geribildirim");
}

export async function deleteFeedbackAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await deleteFeedback(id);
  revalidatePath("/admin");
  redirect("/admin#geribildirim");
}

export async function createChatAction(form: FormData) {
  await requireAdmin();
  const a = String(form.get("user_a") ?? "");
  const b = String(form.get("user_b") ?? "");
  const [ua, ub] = await Promise.all([getUserById(a), getUserById(b)]);
  if (!ua || !ub) redirect("/admin?hata=" + encodeURIComponent("Kişi bulunamadı.") + "#sohbet");
  try {
    await createChat({ id: ua.id, gender: ua.gender }, { id: ub.id, gender: ub.gender });
  } catch (e) {
    redirect("/admin?hata=" + encodeURIComponent(e instanceof Error ? e.message : "Olmadı") + "#sohbet");
  }
  revalidatePath("/", "layout");
  redirect("/admin#sohbet");
}

export async function deleteChatAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await deleteChat(id);
  revalidatePath("/", "layout");
  redirect("/admin#sohbet");
}
