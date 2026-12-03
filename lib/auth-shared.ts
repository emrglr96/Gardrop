// proxy.ts (edge) ve sunucu tarafı tarafından ortak kullanılan çerez adları ve doğrulama.
import { hmacHex, safeEqual } from "./crypto";

export const USER_COOKIE = "gardrop_u"; // kişisel anahtar
export const ADMIN_COOKIE = "gardrop_admin"; // HMAC(APP_KEY, "admin")
export const INVITE_COOKIE = "gardrop_davet"; // HMAC(INVITE_KEY, "davet"), kısa ömürlü
export const INVITE_CODE_COOKIE = "gardrop_davet_kod"; // yöneticinin ürettiği davet kodu (ham), kısa ömürlü
export const INVITE_CODE_RE = /^[A-Za-z0-9]{6,32}$/;

export const LONG_COOKIE_SECONDS = 60 * 60 * 24 * 400; // ~13 ay (tarayıcı üst sınırı)
export const INVITE_COOKIE_SECONDS = 60 * 60 * 24; // 1 gün

export const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function adminCookieValue(): Promise<string | null> {
  const k = process.env.APP_KEY;
  if (!k) return null;
  return hmacHex(k, "gardrop-admin-v1");
}

export async function inviteCookieValue(): Promise<string | null> {
  const k = process.env.INVITE_KEY;
  if (!k) return null;
  return hmacHex(k, "gardrop-davet-v1");
}

export function isAppKey(candidate: string): boolean {
  const k = process.env.APP_KEY;
  return Boolean(k) && safeEqual(candidate, k!);
}

export function isInviteKey(candidate: string): boolean {
  const k = process.env.INVITE_KEY;
  return Boolean(k) && safeEqual(candidate, k!);
}

export async function isAdminCookie(value: string | undefined): Promise<boolean> {
  if (!value) return false;
  const expected = await adminCookieValue();
  return Boolean(expected) && safeEqual(value, expected!);
}

export async function isInviteCookie(value: string | undefined): Promise<boolean> {
  if (!value) return false;
  const expected = await inviteCookieValue();
  return Boolean(expected) && safeEqual(value, expected!);
}
