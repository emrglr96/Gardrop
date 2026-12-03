import { requireUser } from "@/lib/auth";
import { TabBar } from "@/components/tab-bar";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div data-theme={user.gender} className="min-h-dvh bg-bg text-fg">
      <div className="mx-auto min-h-dvh max-w-lg pb-tabbar">
        {children}
        <TabBar />
      </div>
    </div>
  );
}
