"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Gardrop", icon: "👕" },
  { href: "/kombin", label: "Kombin", icon: "🧩" },
  { href: "/gunluk", label: "Günlük", icon: "📅" },
  { href: "/alisveris", label: "Alışveriş", icon: "🛍️" },
  { href: "/ozet", label: "Özet", icon: "📊" },
];

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur safe-bottom">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {TABS.map((t) => {
          const active = t.href === "/" ? path === "/" || path.startsWith("/parca") : path.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] ${
                  active ? "text-accent font-semibold" : "text-muted"
                }`}
              >
                <span className="text-xl leading-none">{t.icon}</span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
