import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { INVITE_COOKIE, isInviteCookie } from "@/lib/auth-shared";
import { GirisForm } from "./giris-form";
import { IconHanger } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Giriş" };

export default async function GirisPage() {
  const user = await getCurrentUser();
  if (user) redirect("/");
  const store = await cookies();
  const hasInvite = await isInviteCookie(store.get(INVITE_COOKIE)?.value);

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6 py-10">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-accent text-accent-fg">
          <IconHanger size={40} />
        </div>
        <h1 className="text-3xl font-semibold">Gardrop</h1>
        <p className="mt-2 text-muted">Adını yaz, kendi gardrobunu kur. Şifre yok.</p>
      </div>
      <GirisForm hasInvite={hasInvite} />
      <p className="mt-8 text-center text-xs text-muted">
        Daha önce girdin mi? Ayarlar sayfasındaki kişisel bağlantını bu cihazda aç; otomatik girer.
      </p>
    </main>
  );
}
