import { requireUser } from "@/lib/auth";
import { listOutfits } from "@/lib/data/outfits";
import { PageHeader } from "@/components/page-header";
import { WearForm } from "@/components/wear-form";
import { OCCASIONS, type Occasion } from "@/lib/constants";
import { toISODate } from "@/lib/format";

export const metadata = { title: "Günlüğe yaz" };

export default async function YeniGunlukPage({ searchParams }: { searchParams: Promise<{ kombin?: string; tarih?: string; durum?: string }> }) {
  const user = await requireUser();
  const [outfits, sp] = await Promise.all([listOutfits(user.id), searchParams]);
  const defaults = {
    outfit_id: outfits.some((o) => o.id === sp.kombin) ? sp.kombin : undefined,
    worn_on: sp.tarih && /^\d{4}-\d{2}-\d{2}$/.test(sp.tarih) ? sp.tarih : toISODate(),
    occasion: OCCASIONS.includes(sp.durum as Occasion) ? (sp.durum as Occasion) : null,
  };
  return (
    <>
      <PageHeader title="Günlüğe yaz" back="/gunluk" />
      <WearForm outfits={outfits} defaults={defaults} />
    </>
  );
}
