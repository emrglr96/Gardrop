"use client";
import { useRef } from "react";
import { useRouter } from "next/navigation";

/**
 * Görünürde sıradan başlık. Uzun basınca (0,8 sn) ya da hızlı üç dokunuşla sohbete gider.
 * Sohbet yoksa (href null) sadece başlık.
 */
export function HiddenChatTrigger({ href, children, className }: { href: string | null; children: React.ReactNode; className?: string }) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const taps = useRef<number[]>([]);
  if (!href) return <h1 className={className}>{children}</h1>;
  const go = () => router.push(href);
  const down = () => {
    timer.current = setTimeout(go, 800);
  };
  const up = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 900), now];
    if (taps.current.length >= 3) {
      taps.current = [];
      go();
    }
  };
  return (
    <h1
      className={`${className ?? ""} select-none`}
      onPointerDown={down}
      onPointerUp={up}
      onPointerLeave={() => {
        if (timer.current) clearTimeout(timer.current);
        timer.current = null;
      }}
      onPointerCancel={() => {
        if (timer.current) clearTimeout(timer.current);
        timer.current = null;
      }}
      onContextMenu={(e) => e.preventDefault()}
      style={{ WebkitTouchCallout: "none", touchAction: "manipulation" }}
    >
      {children}
    </h1>
  );
}
