import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";

export const metadata = { title: "Alışveriş" };

export default function Page() {
  return (
    <>
      <PageHeader title="Alışveriş" />
      <EmptyState icon="bag" title="Yakında" text='"Ne alırsam ne açılır" hesabı 5. aşamada.' />
    </>
  );
}
