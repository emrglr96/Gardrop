import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";

export const metadata = { title: "Günlük" };

export default function Page() {
  return (
    <>
      <PageHeader title="Günlük" />
      <EmptyState icon="calendar" title="Yakında" text='Fit check günlüğü 4. aşamada.' />
    </>
  );
}
