import Link from "next/link";

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: string;
  title: string;
  text?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="card mx-4 my-10 flex flex-col items-center gap-3 py-10 text-center">
      <div className="text-5xl">{icon}</div>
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
