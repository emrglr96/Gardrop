import { requireUser } from "@/lib/auth";
import { listWardrobes } from "@/lib/data/wardrobes";
import { PageHeader } from "@/components/page-header";
import { cikisAction } from "@/app/giris/actions";
import {
  addWardrobeAction,
  deleteWardrobeAction,
  personalLink,
  updateProfileAction,
  updateWardrobeAction,
  rotateKeyAction,
  sendFeedbackAction,
} from "./actions";
import { CopyButton } from "@/components/copy-button";
import { ConfirmButton } from "@/components/confirm-button";
import { ColorPicker } from "@/components/color-picker";
import { IconCheck, IconTrash } from "@/components/icons";
import { WARDROBE_COLOR_HEX, WARDROBE_KINDS, WARDROBE_KIND_LABELS } from "@/lib/constants";
import { GenderPicker } from "@/components/gender-picker";
import { FEEDBACK_KINDS, FEEDBACK_KIND_LABELS, FEEDBACK_STATUS_LABELS, listFeedbackForUser } from "@/lib/data/feedback";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Ayarlar" };

export default async function AyarlarPage({ searchParams }: { searchParams: Promise<{ yeni?: string; gb?: string; gb_hata?: string }> }) {
  const user = await requireUser();
  const [wardrobes, link, sp, feedback] = await Promise.all([listWardrobes(user.id), personalLink(), searchParams, listFeedbackForUser(user.id).catch(() => [])]);

  return (
    <>
      <PageHeader title="Ayarlar" back="/" />
      <div className="flex flex-col gap-4 p-4">
        {sp.yeni && (
          <div className="card border-accent/40 bg-accent/5">
            <p className="font-medium">Hoş geldin, {user.name}</p>
            <p className="mt-1 text-sm text-muted">
              Gardrobun hazır. Gardrop sekmesinden ilk parçanı ekleyebilirsin. Aşağıdaki kişisel bağlantı, uygulamayı başka bir
              cihazda açmak için.
            </p>
          </div>
        )}

        <section className="card">
          <h2 className="mb-3 font-semibold">Profil</h2>
          <form action={updateProfileAction} className="flex flex-col gap-3">
            <input name="name" defaultValue={user.name} className="input" minLength={2} maxLength={40} required aria-label="Adın" />
            <GenderPicker value={user.gender} />
            <button className="btn-secondary">Kaydet</button>
          </form>
        </section>

        <section id="gardroplar" className="card">
          <h2 className="mb-1 font-semibold">Gardroplar</h2>
          <p className="mb-3 text-sm text-muted">Parçalarını fiziksel yerlerine göre ayır: dolap, ayakkabılık, çekmece…</p>
          <ul className="flex flex-col gap-3">
            {wardrobes.map((w) => (
              <li key={w.id} className="rounded-2xl bg-surface-2 p-3">
                <form action={updateWardrobeAction} className="flex flex-col gap-3">
                  <input type="hidden" name="id" value={w.id} />
                  <div className="flex items-center gap-2">
                    <span className="h-5 w-5 shrink-0 rounded-full" style={{ background: WARDROBE_COLOR_HEX[w.color] }} />
                    <input name="name" defaultValue={w.name} className="input bg-surface" maxLength={40} required aria-label="Gardrop adı" />
                    <button className="btn-secondary shrink-0 bg-surface px-3" aria-label="Kaydet">
                      <IconCheck size={20} />
                    </button>
                    <ConfirmButton
                      message={`"${w.name}" silinsin mi? İçinde parça varsa silinmez.`}
                      className="btn-danger px-3"
                      ariaLabel="Sil"
                      formAction={deleteWardrobeAction}
                    >
                      <IconTrash size={20} />
                    </ConfirmButton>
                  </div>
                  <div className="flex items-center gap-3">
                    <select name="kind" defaultValue={w.kind} className="input bg-surface" aria-label="Görünüm">
                      {WARDROBE_KINDS.map((k) => (
                        <option key={k} value={k}>
                          Görünüm: {WARDROBE_KIND_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <ColorPicker name="color" value={w.color} idPrefix={w.id} />
                </form>
              </li>
            ))}
          </ul>
          <form action={addWardrobeAction} className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
            <div className="flex items-center gap-2">
              <input name="name" placeholder="Yeni gardrop (örn. Ayakkabılık)" className="input" maxLength={40} required />
              <button className="btn-primary shrink-0 px-4">Ekle</button>
            </div>
            <select name="kind" defaultValue="" className="input" aria-label="Görünüm">
              <option value="">Görünüm: ada göre otomatik</option>
              {WARDROBE_KINDS.map((k) => (
                <option key={k} value={k}>
                  Görünüm: {WARDROBE_KIND_LABELS[k]}
                </option>
              ))}
            </select>
            <ColorPicker name="color" value="tas" idPrefix="yeni" />
          </form>
        </section>

        <section className="card">
          <h2 className="mb-1 font-semibold">Kişisel bağlantı</h2>
          <p className="mb-3 text-sm text-muted">Başka bir telefon veya bilgisayarda bu bağlantıyı aç; doğrudan girer.</p>
          {link ? (
            <>
              <code className="block break-all rounded-2xl bg-surface-2 p-3 text-xs">{link}</code>
              <div className="mt-3 flex gap-2">
                <CopyButton text={link} className="btn-secondary flex-1">Kopyala</CopyButton>
                <form action={rotateKeyAction} className="flex-1">
                  <ConfirmButton message="Kişisel bağlantı yenilensin mi? Eski bağlantı artık çalışmaz." className="btn-secondary w-full">
                    Yenile
                  </ConfirmButton>
                </form>
              </div>
            </>
          ) : (
            <p className="text-sm text-danger">Bağlantı okunamadı.</p>
          )}
        </section>

        <section id="geribildirim" className="card">
          <h2 className="mb-1 font-semibold">İstek ve geri bildirim</h2>
          <p className="mb-3 text-sm text-muted">Eksik gördüğün, hata aldığın ya da istediğin bir şey varsa yaz; doğrudan yöneticiye ulaşır.</p>
          {sp.gb && <p className="mb-3 rounded-2xl bg-accent/10 p-3 text-sm">Teşekkürler, iletildi.</p>}
          {sp.gb_hata && <p className="mb-3 text-sm text-danger">{sp.gb_hata}</p>}
          <form action={sendFeedbackAction} className="flex flex-col gap-2">
            <div className="flex gap-2">
              {FEEDBACK_KINDS.map((k, i) => (
                <label key={k} className="cursor-pointer">
                  <input type="radio" name="kind" value={k} defaultChecked={i === 0} className="peer sr-only" />
                  <span className="chip peer-checked:border-accent peer-checked:bg-accent peer-checked:text-accent-fg">{FEEDBACK_KIND_LABELS[k]}</span>
                </label>
              ))}
            </div>
            <textarea name="message" className="input min-h-24" maxLength={1000} minLength={3} required placeholder="Örn. Kombin önerisinde çanta da olsun." />
            <button className="btn-primary">Gönder</button>
          </form>
          {feedback.length > 0 && (
            <ul className="mt-3 divide-y divide-border text-sm">
              {feedback.map((f) => (
                <li key={f.id} className="py-2">
                  <p className="text-xs text-muted">
                    {FEEDBACK_KIND_LABELS[f.kind]} · {formatDate(f.created_at)} · {FEEDBACK_STATUS_LABELS[f.status]}
                  </p>
                  <p className="whitespace-pre-wrap">{f.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2 className="mb-1 font-semibold">Telefona ekle</h2>
          <p className="text-sm text-muted">
            iPhone: Safari → Paylaş → Ana Ekrana Ekle. Android: Chrome → ⋮ → Ana ekrana ekle / Uygulamayı yükle.
            Tam ekran açılır, sekme çubuğu alt kenara oturur.
          </p>
        </section>

        <form action={cikisAction}>
          <ConfirmButton message="Bu cihazdan çıkılsın mı?" className="btn-secondary w-full">
            Bu cihazdan çık
          </ConfirmButton>
        </form>
      </div>
    </>
  );
}
