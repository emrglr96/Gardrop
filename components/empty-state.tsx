import Link from "next/link";
import { IconBag, IconCalendar, IconCamera, IconChart, IconHanger, IconLayers } from "./icons";

const ICONS = { camera: IconCamera, layers: IconLayers, calendar: IconCalendar, bag: IconBag, chart: IconChart, hanger: IconHanger };

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: keyof typeof ICONS;
  title: string;
  text?: string;
  action?: { href: string; label: string };
}) {
  const Icon = ICONS[icon];
  return (
    <div className="card mx-4 my-10 flex flex-col items-center gap-3 py-10 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-2 text-muted">
        <Icon size={30} />
      </div>
      <h2 className="text-lg font-semibold">{title}</h2>
      {text && <p className="max-w-xs text-sm text-muted">{text}</p>}
      {action && (
        <Link href={action.href} className="btn-primary mt-2">
          {action.label}
        </Link>
      )}
    </div>
  );
}
