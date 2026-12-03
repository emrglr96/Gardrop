import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";

export const metadata = { title: "Özet" };

export default function Page() {
  return (
    <>
      <PageHeader title="Özet" />
      <EmptyState icon="chart" title="Yakında" text='Özet ekranı 6. aşamada.' />
    </>
  );
}
