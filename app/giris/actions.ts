"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createUser, normalizeGender } from "@/lib/data/users";
import { consumeInvite, findUsableInvite } from "@/lib/data/invites";
import {
  INVITE_CODE_COOKIE,
  INVITE_COOKIE,
  LONG_COOKIE_SECONDS,
  USER_COOKIE,
  cookieBase,
  isInviteCookie,
  isInviteKey,
} from "@/lib/auth-shared";
import { dbConfigured } from "@/lib/db";

export type GirisState = { error?: string };

export async function girisAction(_prev: GirisState, form: FormData): Promise<GirisState> {
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  const invite = String(form.get("invite") ?? "").trim();
  const genderRaw = form.get("gender");
  if (name.length < 2) return { error: "Adını yaz (en az 2 harf)." };
  if (!genderRaw) return { error: "Kadın mı erkek mi, seç." };
  const gender = normalizeGender(genderRaw);
  if (!dbConfigured()) return { error: "Sunucu henüz veritabanına bağlı değil (DATABASE_URL eksik)." };

  const store = await cookies();
  // Sıra: ana davet çerezi → yazılan ana anahtar → davet kodu (çerez ya da yazılan)
  let inviteCode: string | null = null;
  let ok = (await isInviteCookie(store.get(INVITE_COOKIE)?.value)) || (invite !== "" && isInviteKey(invite));
  if (!ok) {
    const candidate = invite || store.get(INVITE_CODE_COOKIE)?.value;
    const inv = await findUsableInvite(candidate);
    if (inv) {
      ok = true;
      inviteCode = inv.code;
    }
  }
  if (!ok) return { error: "Davet kodu geçersiz ya da kullanım hakkı dolmuş." };

  const { key } = await createUser(name, gender, inviteCode);
  if (inviteCode) await consumeInvite(inviteCode);
  store.set(USER_COOKIE, key, { ...cookieBase, maxAge: LONG_COOKIE_SECONDS });
  store.delete(INVITE_COOKIE);
  store.delete(INVITE_CODE_COOKIE);
  redirect("/ayarlar?yeni=1");
}

export async function cikisAction() {
  const store = await cookies();
  store.delete(USER_COOKIE);
  redirect("/giris");
}
