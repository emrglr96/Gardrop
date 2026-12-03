"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBag, IconCalendar, IconChart, IconLayers, IconShirt } from "./icons";

const TABS = [
  { href: "/", label: "Gardrop", Icon: IconShirt },
  { href: "/kombin", label: "Kombin", Icon: IconLayers },
  { href: "/gunluk", label: "Günlük", Icon: IconCalendar },
  { href: "/alisveris", label: "Alışveriş", Icon: IconBag },
  { href: "/ozet", label: "Özet", Icon: IconChart },
];

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur safe-bottom">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {TABS.map(({ href, label, Icon }) => {
          const active = href === "/" ? path === "/" || path.startsWith("/parca") : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] ${
                  active ? "text-accent font-semibold" : "text-muted"
                }`}
              >
                <Icon size={22} strokeWidth={active ? 2.2 : 1.8} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
