import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listUsersForAdmin } from "@/lib/data/users";
import { ensureSchema } from "@/lib/data/setup";
import { dbConfigured } from "@/lib/db";
import { storageConfigured } from "@/lib/storage";
import { formatDate } from "@/lib/format";
import { ConfirmButton } from "@/components/confirm-button";
import { adminCikisAction, deleteUserAction, runSchemaAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Yönetici" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ hata?: string; kuruldu?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const db = dbConfigured();
  const blob = storageConfigured();
  const schema = db ? await ensureSchema() : { ready: false, tables: [] as string[] };
  let users: Awaited<ReturnType<typeof listUsersForAdmin>> = [];
  let listError: string | undefined;
  if (schema.ready) {
    try {
      users = await listUsersForAdmin();
    } catch (e) {
      listError = e instanceof Error ? e.message : String(e);
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-lg p-4">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Yönetici</h1>
        <form action={adminCikisAction}>
          <button className="btn-secondary px-3 py-2 text-sm">Çık</button>
        </form>
      </header>

      {sp.kuruldu && <p className="card mb-4 border-accent/40 text-sm">Veritabanı şeması güncel.</p>}
      {sp.hata && <p className="card mb-4 text-sm text-danger">Hata: {sp.hata}</p>}
      {schema.error && <p className="card mb-4 text-sm text-danger">Şema hatası: {schema.error}</p>}
      {listError && <p className="card mb-4 text-sm text-danger">Kişiler okunamadı: {listError}</p>}

      <section className="card mb-4">
        <h2 className="mb-2 font-semibold">Durum</h2>
        <ul className="flex flex-col gap-1 text-sm">
          <li>{db ? "✅" : "❌"} Veritabanı bağlantısı (DATABASE_URL)</li>
          <li>{blob ? "✅" : "❌"} Fotoğraf deposu (BLOB_READ_WRITE_TOKEN)</li>
          <li>{process.env.ANTHROPIC_API_KEY ? "✅" : "❌"} AI etiketleme (ANTHROPIC_API_KEY)</li>
          <li>{process.env.INVITE_KEY ? "✅" : "❌"} Davet anahtarı (INVITE_KEY)</li>
          <li>{schema.ready ? "✅" : "❌"} Tablolar {schema.tables.length ? `(${schema.tables.join(", ")})` : ""}</li>
        </ul>
        {db && (
          <form action={runSchemaAction} className="mt-3">
            <button className={schema.ready ? "btn-secondary w-full" : "btn-primary w-full"}>
              {schema.ready ? "Veritabanını güncelle" : "Veritabanını kur"}
            </button>
          </form>
        )}
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Kişiler ({users.length})</h2>
        {schema.ready && users.length === 0 && (
          <p className="text-sm text-muted">Henüz kimse girmedi. Davet bağlantısı: /?davet=&lt;INVITE_KEY&gt;</p>
        )}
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
