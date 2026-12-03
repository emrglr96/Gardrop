import { requireUser } from "@/lib/auth";
import { TabBar } from "@/components/tab-bar";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <div className="mx-auto min-h-dvh max-w-lg pb-tabbar">
      {children}
      <TabBar />
    </div>
  );
}
