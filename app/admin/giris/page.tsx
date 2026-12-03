import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { adminGirisAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Yönetici" };

export default async function AdminGirisPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6">
      <h1 className="mb-4 text-2xl font-semibold">Yönetici girişi</h1>
      <form action={adminGirisAction} className="card flex flex-col gap-3">
        <input name="key" type="password" className="input" placeholder="Yönetici anahtarı" autoComplete="off" required />
        <button className="btn-primary">Gir</button>
        <p className="text-xs text-muted">Ya da sana verilen yönetici bağlantısıyla aç.</p>
      </form>
    </main>
  );
}
