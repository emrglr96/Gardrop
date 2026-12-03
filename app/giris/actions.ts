"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createUser } from "@/lib/data/users";
import {
  INVITE_COOKIE,
  LONG_COOKIE_SECONDS,
  USER_COOKIE,
  cookieBase,
  isInviteCookie,
  isInviteKey,
} from "@/lib/auth-shared";
import { supabaseConfigured } from "@/lib/supabase/admin";

export type GirisState = { error?: string };

export async function girisAction(_prev: GirisState, form: FormData): Promise<GirisState> {
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  const invite = String(form.get("invite") ?? "").trim();
  if (name.length < 2) return { error: "Adını yaz (en az 2 harf)." };
  if (!supabaseConfigured()) return { error: "Sunucu henüz Supabase'e bağlı değil (.env eksik)." };

  const store = await cookies();
  const inviteOk = (await isInviteCookie(store.get(INVITE_COOKIE)?.value)) || (invite && isInviteKey(invite));
  if (!inviteOk) return { error: "Davet anahtarı geçersiz." };

  const { key } = await createUser(name);
  store.set(USER_COOKIE, key, { ...cookieBase, maxAge: LONG_COOKIE_SECONDS });
  store.delete(INVITE_COOKIE);
  redirect("/ayarlar?yeni=1");
}

export async function cikisAction() {
  const store = await cookies();
  store.delete(USER_COOKIE);
  redirect("/giris");
}
