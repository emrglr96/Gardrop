import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listUsersForAdmin } from "@/lib/data/users";
import { ensureSchema } from "@/lib/data/setup";
import { dbConfigured } from "@/lib/db";
import { storageConfigured } from "@/lib/storage";
import { formatDate } from "@/lib/format";
import { ConfirmButton } from "@/components/confirm-button";
import { adminCikisAction, createInviteAction, deleteFeedbackAction, deleteInviteAction, deleteUserAction, runSchemaAction, setFeedbackStatusAction } from "./actions";
import { createChatAction, deleteChatAction } from "./actions";
import { listChatsForAdmin, type AdminChatRow } from "@/lib/data/chats";
import { FEEDBACK_KIND_LABELS, FEEDBACK_STATUSES, FEEDBACK_STATUS_LABELS, listFeedbackForAdmin, type Feedback } from "@/lib/data/feedback";
import { inviteUsable, listInvites, type Invite } from "@/lib/data/invites";
import { CopyButton } from "@/components/copy-button";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";
export const metadata = { title: "Yönetici" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ hata?: string; kuruldu?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const db = dbConfigured();
  const blob = storageConfigured();
  const schema = db ? await ensureSchema() : { ready: false, tables: [] as string[] };
  let users: Awaited<ReturnType<typeof listUsersForAdmin>> = [];
  let invites: Invite[] = [];
  let feedback: Feedback[] = [];
  let chats: AdminChatRow[] = [];
  let listError: string | undefined;
  if (schema.ready) {
    try {
      [users, invites, feedback, chats] = await Promise.all([listUsersForAdmin(), listInvites(), listFeedbackForAdmin(), listChatsForAdmin()]);
    } catch (e) {
      listError = e instanceof Error ? e.message : String(e);
    }
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const inviteLink = (code: string) => `${proto}://${host}/?davet=${code}`;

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

      {schema.ready && (
        <section className="card mb-4">
          <h2 className="mb-1 font-semibold">Davetler</h2>
          <p className="mb-3 text-sm text-muted">
            Davet oluştur, bağlantıyı kişiye gönder. Bağlantıyı açan adını yazıp gardrobunu kurar. Kullanım hakkı dolan davet
            kapanır.
          </p>
          <form action={createInviteAction} className="mb-3 flex flex-col gap-2 rounded-2xl bg-surface-2 p-3">
            <input name="label" className="input bg-surface" placeholder="Kimin için? (örn. Ayşe)" maxLength={40} />
            <div className="flex gap-2">
              <select name="max_uses" className="input bg-surface" defaultValue="1" aria-label="Kullanım hakkı">
                <option value="1">1 kişi</option>
                <option value="3">3 kişi</option>
                <option value="10">10 kişi</option>
                <option value="0">Sınırsız</option>
              </select>
              <button className="btn-primary shrink-0 px-4">Davet oluştur</button>
            </div>
          </form>
          {invites.length === 0 && <p className="text-sm text-muted">Henüz davet yok.</p>}
          <ul className="divide-y divide-border">
            {invites.map((i) => {
              const open = inviteUsable(i);
              return (
                <li key={i.code} className="py-3">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {i.label || "Davet"} <span className="font-mono text-xs text-muted">{i.code}</span>
                      </p>
                      <p className="text-xs text-muted">
                        {open ? "Açık" : "Kapandı"} · {i.used_count}/{i.max_uses === 0 ? "∞" : i.max_uses} kullanıldı ·{" "}
                        {formatDate(i.created_at)}
                      </p>
                    </div>
                    {open && (
                      <CopyButton text={inviteLink(i.code)} className="btn-secondary px-3 py-2 text-sm">
                        Bağlantıyı kopyala
                      </CopyButton>
                    )}
                    <form action={deleteInviteAction}>
                      <input type="hidden" name="code" value={i.code} />
                      <ConfirmButton message="Bu davet silinsin mi? Bağlantı artık çalışmaz." className="btn-danger px-3 py-2 text-sm">
                        Sil
                      </ConfirmButton>
                    </form>
                  </div>
                  {open && <p className="mt-1 break-all font-mono text-xs text-muted">{inviteLink(i.code)}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {schema.ready && (
        <section id="sohbet" className="card mb-4">
          <h2 className="mb-1 font-semibold">Gizli sohbet</h2>
          <p className="mb-3 text-sm text-muted">
            İki kişiyi eşleştir. İkisinin de ana sayfasına bir çorap çekmecesi gelir; çekmece sayfasında başlığa uzun basınca sohbet
            açılır. Mesajları yalnızca ikisi görür; burada içerik gösterilmez.
          </p>
          <form action={createChatAction} className="mb-3 flex flex-col gap-2 rounded-2xl bg-surface-2 p-3">
            <div className="grid grid-cols-2 gap-2">
              <select name="user_a" className="input bg-surface" required defaultValue="" aria-label="Birinci kişi">
                <option value="" disabled>
                  Kişi 1
                </option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
              <select name="user_b" className="input bg-surface" required defaultValue="" aria-label="İkinci kişi">
                <option value="" disabled>
                  Kişi 2
                </option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <button className="btn-primary">Eşleştir</button>
          </form>
          {chats.length === 0 && <p className="text-sm text-muted">Eşleşme yok.</p>}
          <ul className="divide-y divide-border">
            {chats.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {c.name_a} ↔ {c.name_b}
                  </p>
                  <p className="text-xs text-muted">
                    {c.message_count} mesaj · {formatDate(c.created_at)}
                  </p>
                </div>
                <form action={deleteChatAction}>
                  <input type="hidden" name="id" value={c.id} />
                  <ConfirmButton message={`${c.name_a} ↔ ${c.name_b} sohbeti ve tüm mesajları silinsin mi? Çekmeceler kalır.`} className="btn-danger px-3 py-2 text-sm">
                    Sil
                  </ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      {schema.ready && (
        <section id="geribildirim" className="card mb-4">
          <h2 className="mb-1 font-semibold">
            İstek ve geri bildirim ({feedback.length})
            {feedback.some((f) => f.status === "yeni") && (
              <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs text-accent-fg">{feedback.filter((f) => f.status === "yeni").length} yeni</span>
            )}
          </h2>
          <p className="mb-3 text-sm text-muted">Kişiler Ayarlar → İstek ve geri bildirim bölümünden yazar. Durumu değiştirince kişi kendi listesinde görür.</p>
          {feedback.length === 0 && <p className="text-sm text-muted">Henüz geri bildirim yok.</p>}
          <ul className="divide-y divide-border">
            {feedback.map((f) => (
              <li key={f.id} className={`py-3 ${f.status === "yeni" ? "" : "opacity-80"}`}>
                <p className="text-xs text-muted">
                  <b className="text-fg">{f.user_name}</b> · {FEEDBACK_KIND_LABELS[f.kind]} · {formatDate(f.created_at)} · {FEEDBACK_STATUS_LABELS[f.status]}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{f.message}</p>
                <div className="mt-2 flex gap-2">
                  <form action={setFeedbackStatusAction} className="flex flex-1 gap-2">
                    <input type="hidden" name="id" value={f.id} />
                    <select name="status" defaultValue={f.status} className="input flex-1 py-2 text-sm" aria-label="Durum">
                      {FEEDBACK_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {FEEDBACK_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                    <button className="btn-secondary px-3 py-2 text-sm">Güncelle</button>
                  </form>
                  <form action={deleteFeedbackAction}>
                    <input type="hidden" name="id" value={f.id} />
                    <ConfirmButton message="Bu geri bildirim silinsin mi?" className="btn-danger px-3 py-2 text-sm">
                      Sil
                    </ConfirmButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <h2 className="mb-3 font-semibold">Kişiler ({users.length})</h2>
        {schema.ready && users.length === 0 && <p className="text-sm text-muted">Henüz kimse girmedi. Yukarıdan davet oluştur.</p>}
        <ul className="divide-y divide-border">
          {users.map((u) => (
            <li key={u.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{u.name}</p>
                <p className="text-xs text-muted">
                  {u.item_count} parça · {u.wear_count} giyim · katıldı {formatDate(u.created_at)}
                  {u.last_seen_at && ` · son ${formatDate(u.last_seen_at)}`}
                  {u.invite_label && ` · davet: ${u.invite_label}`}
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
