import { requireUser } from "@/lib/auth";
import { listWardrobes } from "@/lib/data/wardrobes";
import { PageHeader } from "@/components/page-header";
import { NewItemFlow } from "@/components/new-item-flow";

export const metadata = { title: "Parça ekle" };

export default async function YeniParcaPage({ searchParams }: { searchParams: Promise<{ gardrop?: string }> }) {
  const user = await requireUser();
  const [wardrobes, sp] = await Promise.all([listWardrobes(user.id), searchParams]);
  const def = wardrobes.find((w) => w.id === sp.gardrop)?.id;
  return (
    <>
      <PageHeader title="Parça ekle" back={def ? `/gardrop/${def}` : "/"} />
      <NewItemFlow wardrobes={wardrobes} defaultWardrobeId={def} />
    </>
  );
}
