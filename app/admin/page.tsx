import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listUsersForAdmin } from "@/lib/data/users";
import { supabaseConfigured } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/format";
import { ConfirmButton } from "@/components/confirm-button";
import { adminCikisAction, deleteUserAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Yönetici" };

export default async function AdminPage() {
  await requireAdmin();
  const configured = supabaseConfigured();
  const users = configured ? await listUsersForAdmin() : [];
  const supaRef = process.env.NEXT_PUBLIC_SUPABASE_URL?.match(/https:\/\/([a-z0-9]+)\./)?.[1];

  return (
    <main className="mx-auto min-h-dvh max-w-lg p-4">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Yönetici</h1>
        <form action={adminCikisAction}>
          <button className="btn-secondary px-3 py-2 text-sm">Çık</button>
        </form>
      </header>

      <section className="card mb-4">
        <h2 className="mb-2 font-semibold">Veri nerede?</h2>
        <ul className="flex flex-col gap-1 text-sm text-muted">
          <li>Tablolar ve fotoğraflar: Supabase projesi {supaRef ? <code>{supaRef}</code> : "(env eksik)"}.</li>
          <li>
            {supaRef ? (
              <>
                <a className="text-accent underline" href={`https://supabase.com/dashboard/project/${supaRef}/editor`}>Tablo editörü</a>
                {" · "}
                <a className="text-accent underline" href={`https://supabase.com/dashboard/project/${supaRef}/storage/buckets`}>Storage</a>
                {" · "}
                <a className="text-accent underline" href={`https://supabase.com/dashboard/project/${supaRef}/sql/new`}>SQL</a>
              </>
            ) : (
              "Supabase bağlanınca panel bağlantıları burada görünür."
            )}
          </li>
          <li>Uygulama, loglar, env: Vercel panosu.</li>
        </ul>
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Kişiler ({users.length})</h2>
        {!configured && <p className="text-sm text-danger">Supabase env değişkenleri tanımlı değil.</p>}
        {configured && users.length === 0 && <p className="text-sm text-muted">Henüz kimse girmedi. Davet bağlantısı: /?davet=&lt;INVITE_KEY&gt;</p>}
        <ul className="divide-y divide-border">
          {users.map((u) => (
            <li key={u.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{u.name}</p>
                <p className="text-xs text-muted">
                  {u.item_count} parça · {u.wear_count} giyim · katıldı {formatDate(u.created_at)}
                  {u.last_seen_at && ` · son ${formatDate(u.last_seen_at)}`}
                </p>
              </div>
              <form action={deleteUserAction}>
                <input type="hidden" name="id" value={u.id} />
                <ConfirmButton
                  message={`${u.name} ve tüm verisi (parçalar, kombinler, fotoğraflar) kalıcı olarak silinsin mi?`}
                  className="btn-danger px-3 py-2 text-sm"
                >
                  Sil
                </ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      </section>
      <p className="mt-6 text-center text-xs text-muted">
        <Link href="/" className="underline">Uygulamaya dön</Link>
      </p>
    </main>
  );
}
