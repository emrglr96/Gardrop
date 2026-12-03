"use client";
import { useState } from "react";

export function CopyButton({ text, className, children }: { text: string; className?: string; children: React.ReactNode }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          window.prompt("Kopyala:", text);
        }
      }}
    >
      {done ? "Kopyalandı ✓" : children}
    </button>
  );
}
