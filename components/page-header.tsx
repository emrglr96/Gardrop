import Link from "next/link";
import { IconChevronLeft } from "./icons";

export function PageHeader({
  title,
  subtitle,
  right,
  back,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  back?: string;
}) {
  return (
    <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-bg/90 px-4 py-3 backdrop-blur">
      {back && (
        <Link href={back} aria-label="Geri" className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full">
          <IconChevronLeft />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="truncate text-sm text-muted">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}
