import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";

export const metadata = { title: "Kombin" };

export default function Page() {
  return (
    <>
      <PageHeader title="Kombin" />
      <EmptyState icon="layers" title="Yakında" text='Kombin önerileri ve kayıtlı kombinler 3. aşamada.' />
    </>
  );
}
