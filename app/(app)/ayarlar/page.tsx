import { requireUser } from "@/lib/auth";
import { listWardrobes } from "@/lib/data/wardrobes";
import { PageHeader } from "@/components/page-header";
import { cikisAction } from "@/app/giris/actions";
import {
  addWardrobeAction,
  deleteWardrobeAction,
  personalLink,
  renameUserAction,
  updateWardrobeAction,
  rotateKeyAction,
} from "./actions";
import { CopyButton } from "@/components/copy-button";
import { ConfirmButton } from "@/components/confirm-button";
import { ColorPicker } from "@/components/color-picker";
import { IconCheck, IconTrash } from "@/components/icons";
import { WARDROBE_COLOR_HEX } from "@/lib/constants";

export const metadata = { title: "Ayarlar" };

export default async function AyarlarPage({ searchParams }: { searchParams: Promise<{ yeni?: string }> }) {
  const user = await requireUser();
  const [wardrobes, link, sp] = await Promise.all([listWardrobes(user.id), personalLink(), searchParams]);

  return (
    <>
      <PageHeader title="Ayarlar" back="/" />
      <div className="flex flex-col gap-4 p-4">
        {sp.yeni && (
          <div className="card border-accent/40 bg-accent/5">
            <p className="font-medium">Hoş geldin, {user.name} 👋</p>
            <p className="mt-1 text-sm text-muted">
              Gardrobun hazır. Aşağıdaki kişisel bağlantını kaydet: başka bir cihazda açınca doğrudan giriş yapar.
              Şifren yok; bu bağlantı senin anahtarın, kimseyle paylaşma.
            </p>
          </div>
        )}

        <section className="card">
          <h2 className="mb-3 font-semibold">Adın</h2>
          <form action={renameUserAction} className="flex gap-2">
            <input name="name" defaultValue={user.name} className="input" minLength={2} maxLength={40} required />
            <button className="btn-secondary shrink-0">Kaydet</button>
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
            <ColorPicker name="color" value="tas" idPrefix="yeni" />
          </form>
        </section>

        <section className="card">
          <h2 className="mb-1 font-semibold">Kişisel bağlantı</h2>
          <p className="mb-3 text-sm text-muted">
            Başka bir telefon veya bilgisayarda bu bağlantıyı aç; şifre istemez. Bağlantıyı ele geçiren herkes gardrobunu görür,
            o yüzden paylaşma. Şüphelenirsen yenile: eski bağlantı anında geçersiz olur.
          </p>
          {link ? (
            <>
              <code className="block break-all rounded-2xl bg-surface-2 p-3 text-xs">{link}</code>
              <div className="mt-3 flex gap-2">
                <CopyButton text={link} className="btn-secondary flex-1">Kopyala</CopyButton>
                <form action={rotateKeyAction} className="flex-1">
                  <ConfirmButton message="Kişisel bağlantı yenilensin mi? Diğer cihazlarda tekrar giriş gerekir." className="btn-secondary w-full">
                    Yenile
                  </ConfirmButton>
                </form>
              </div>
            </>
          ) : (
            <p className="text-sm text-danger">Bağlantı okunamadı.</p>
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
          <ConfirmButton message="Bu cihazdan çıkılsın mı? Tekrar girmek için kişisel bağlantın gerekir." className="btn-secondary w-full">
            Bu cihazdan çık
          </ConfirmButton>
        </form>
      </div>
    </>
  );
}
