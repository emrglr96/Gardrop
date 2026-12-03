import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_COOKIE,
  INVITE_CODE_COOKIE,
  INVITE_CODE_RE,
  INVITE_COOKIE,
  INVITE_COOKIE_SECONDS,
  LONG_COOKIE_SECONDS,
  USER_COOKIE,
  adminCookieValue,
  cookieBase,
  inviteCookieValue,
  isAppKey,
  isInviteKey,
} from "@/lib/auth-shared";

/**
 * URL'deki anahtarları çereze çevirir ve URL'den siler:
 *   /?k=<APP_KEY>       → yönetici çerezi
 *   /?davet=<INVITE_KEY>→ davet çerezi (giriş ekranında ad yazmak yeter)
 *   /?u=<kişisel anahtar>→ kişisel çerez (başka cihazda açmak için)
 * Çerezsiz istekleri /giris'e yönlendirir (iyimser kontrol; asıl doğrulama sunucuda).
 */
export async function proxy(request: NextRequest) {
  const url = request.nextUrl;
  const k = url.searchParams.get("k");
  const davet = url.searchParams.get("davet");
  const u = url.searchParams.get("u");

  if (k || davet || u) {
    const clean = url.clone();
    clean.searchParams.delete("k");
    clean.searchParams.delete("davet");
    clean.searchParams.delete("u");
    const res = NextResponse.redirect(clean);

    if (k && isAppKey(k)) {
      const v = await adminCookieValue();
      if (v) res.cookies.set(ADMIN_COOKIE, v, { ...cookieBase, maxAge: LONG_COOKIE_SECONDS });
      // Yönetici bağlantısı davet yerine de geçer.
      const inv = await inviteCookieValue();
      if (inv) res.cookies.set(INVITE_COOKIE, inv, { ...cookieBase, maxAge: INVITE_COOKIE_SECONDS });
    }
    if (davet && isInviteKey(davet)) {
      const v = await inviteCookieValue();
      if (v) res.cookies.set(INVITE_COOKIE, v, { ...cookieBase, maxAge: INVITE_COOKIE_SECONDS });
    } else if (davet && INVITE_CODE_RE.test(davet)) {
      // Yöneticinin ürettiği davet kodu; geçerliliği giriş sayfasında veritabanından kontrol edilir.
      res.cookies.set(INVITE_CODE_COOKIE, davet, { ...cookieBase, maxAge: INVITE_COOKIE_SECONDS });
    }
    if (u && /^[A-Za-z0-9_-]{20,64}$/.test(u)) {
      res.cookies.set(USER_COOKIE, u, { ...cookieBase, maxAge: LONG_COOKIE_SECONDS });
    }
    return res;
  }

  const path = url.pathname;
  const isPublic =
    path.startsWith("/giris") ||
    path.startsWith("/admin") ||
    path.startsWith("/api/") ||
    path === "/manifest.webmanifest" ||
    path === "/sw.js";

  if (!isPublic && !request.cookies.get(USER_COOKIE)) {
    return NextResponse.redirect(new URL("/giris", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icons/|favicon.ico|.*\\.(?:png|svg|jpg|webp|ico)$).*)"],
};
