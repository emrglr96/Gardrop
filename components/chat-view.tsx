"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { extForBlob, resizeImage } from "@/lib/image-client";
import type { ChatMessage } from "@/lib/data/chats";
import { IconCamera, IconChevronLeft, IconX } from "./icons";

const EMOJIS = ["❤️", "😘", "🥰", "😍", "😂", "🙈", "🔥", "😏", "🤗", "💋", "🌹", "✨", "🥂", "😢", "👍", "🙏", "😴", "🍷", "💐", "🤤"];

function fmtTime(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const same = d.toDateString() === today.toDateString();
  const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return same ? hm : `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")} ${hm}`;
}

/** İki kişilik sohbet. 4 saniyede bir yeni mesajları çeker; sayfa gizliyken durur. */
export function ChatView({ chatId, meId, partnerName, initial, back }: { chatId: string; meId: string; partnerName: string; initial: ChatMessage[]; back: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>(initial);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const lastRef = useRef<string | null>(initial.length ? initial[initial.length - 1].created_at : null);
  const listRef = useRef<HTMLUListElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // Klavye açılınca görünür alan küçülür; kutu klavyenin hemen üstünde kalsın diye görünür alanı izleriz.
  const [vv, setVv] = useState<{ h: number; top: number; kb: boolean } | null>(null);

  const scrollDown = useCallback(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);
  useEffect(() => {
    scrollDown();
  }, [messages.length, scrollDown]);

  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return;
    const on = () => {
      setVv({ h: Math.round(v.height), top: Math.round(v.offsetTop), kb: v.height < window.innerHeight - 100 });
      window.scrollTo(0, 0);
      scrollDown();
    };
    on();
    v.addEventListener("resize", on);
    v.addEventListener("scroll", on);
    document.documentElement.classList.add("overflow-hidden");
    return () => {
      v.removeEventListener("resize", on);
      v.removeEventListener("scroll", on);
      document.documentElement.classList.remove("overflow-hidden");
    };
  }, [scrollDown]);

  const poll = useCallback(async () => {
    try {
      const q = lastRef.current ? `?after=${encodeURIComponent(lastRef.current)}` : "";
      const res = await fetch(`/api/sohbet/${chatId}${q}`, { cache: "no-store" });
      if (!res.ok) return;
      const j = (await res.json()) as { messages: ChatMessage[] };
      if (j.messages.length) {
        setMessages((m) => {
          const ids = new Set(m.map((x) => x.id));
          const add = j.messages.filter((x) => !ids.has(x.id));
          return add.length ? [...m, ...add] : m;
        });
        lastRef.current = j.messages[j.messages.length - 1].created_at;
      }
    } catch {
      /* ağ yoksa sessizce geç */
    }
  }, [chatId]);

  useEffect(() => {
    let t: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (!t) t = setInterval(poll, 4000);
    };
    const stop = () => {
      if (t) clearInterval(t);
      t = null;
    };
    const vis = () => (document.visibilityState === "visible" ? (poll(), start()) : stop());
    start();
    document.addEventListener("visibilitychange", vis);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", vis);
    };
  }, [poll]);

  function pick(f: File | null) {
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  async function send() {
    if (busy || (!text.trim() && !file)) return;
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("body", text);
      if (file) {
        const [photo, thumb] = await Promise.all([resizeImage(file, 1200, 0.82), resizeImage(file, 400, 0.8)]);
        fd.set("photo", photo.blob, `f.${extForBlob(photo.blob)}`);
        fd.set("thumb", thumb.blob, `t.${extForBlob(thumb.blob)}`);
      }
      const res = await fetch(`/api/sohbet/${chatId}`, { method: "POST", body: fd });
      const j = (await res.json().catch(() => ({}))) as { message?: ChatMessage; error?: string };
      if (!res.ok || !j.message) throw new Error(j.error ?? "Gönderilemedi");
      setMessages((m) => [...m, j.message!]);
      lastRef.current = j.message.created_at;
      setText("");
      pick(null);
      setShowEmoji(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Hata");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Bu mesaj silinsin mi?")) return;
    const res = await fetch(`/api/sohbet/${chatId}?mesaj=${id}`, { method: "DELETE" });
    if (res.ok) setMessages((m) => m.filter((x) => x.id !== id));
  }

  return (
    <div className="fixed inset-x-0 top-0 z-50 mx-auto flex h-dvh max-w-lg flex-col bg-bg" style={vv ? { height: vv.h, top: vv.top } : undefined}>
      <header className="flex shrink-0 items-center gap-2 border-b border-border bg-bg px-4 py-3" style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}>
        <Link href={back} aria-label="Geri" className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full">
          <IconChevronLeft />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold tracking-tight">{partnerName}</h1>
          <p className="text-xs text-muted">Yalnızca ikiniz görürsünüz</p>
        </div>
      </header>

      <ul ref={listRef} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 py-4 [overscroll-behavior:contain]">
        {messages.length === 0 && <li className="py-10 text-center text-sm text-muted">Henüz mesaj yok. İlk sen yaz.</li>}
        {messages.map((m) => {
          const mine = m.sender_id === meId;
          return (
            <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-3xl px-3.5 py-2 ${mine ? "bg-accent text-accent-fg" : "bg-surface-2"}`}>
                {m.thumb_path && (
                  <button type="button" onClick={() => setLightbox(m.photo_path)} className="mb-1 block overflow-hidden rounded-2xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/foto/${m.thumb_path}`} alt="" loading="lazy" className="max-h-64 w-full object-cover" />
                  </button>
                )}
                {m.body && <p className="whitespace-pre-wrap break-words text-[15px] leading-snug">{m.body}</p>}
                <p className={`mt-0.5 flex items-center justify-end gap-2 text-[10px] ${mine ? "text-accent-fg/70" : "text-muted"}`}>
                  {fmtTime(m.created_at)}
                  {mine && (
                    <button type="button" onClick={() => remove(m.id)} aria-label="Mesajı sil" className="underline">
                      sil
                    </button>
                  )}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="shrink-0 border-t border-border bg-bg p-3" style={{ paddingBottom: vv?.kb ? "0.75rem" : "max(0.75rem, env(safe-area-inset-bottom))" }}>
        {preview && (
          <div className="relative mb-2 inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="" className="h-24 rounded-xl object-cover" />
            <button type="button" aria-label="Fotoğrafı kaldır" className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white" onClick={() => pick(null)}>
              <IconX size={14} />
            </button>
          </div>
        )}
        {showEmoji && (
          <div className="mb-2 flex flex-wrap gap-1">
            {EMOJIS.map((e) => (
              <button key={e} type="button" className="h-10 w-10 rounded-xl text-2xl active:bg-surface-2" onClick={() => { setText((t) => t + e); inputRef.current?.focus(); }}>
                {e}
              </button>
            ))}
          </div>
        )}
        {error && <p className="mb-1 text-xs text-danger">{error}</p>}
        <div className="flex items-end gap-2">
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
          <button type="button" aria-label="Fotoğraf" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-2" onClick={() => fileRef.current?.click()}>
            <IconCamera size={20} />
          </button>
          <button type="button" aria-label="Emoji" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xl" onClick={() => setShowEmoji((v) => !v)}>
            🙂
          </button>
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !("ontouchstart" in window)) {
                e.preventDefault();
                send();
              }
            }}
            rows={1}
            placeholder="Mesaj"
            autoComplete="off"
            enterKeyHint="enter"
            onFocus={() => setTimeout(scrollDown, 300)}
            className="input max-h-32 min-h-11 flex-1 resize-none py-2.5 [touch-action:manipulation]"
          />
          <button type="button" className="btn-primary h-11 shrink-0 px-4" disabled={busy || (!text.trim() && !file)} onClick={send}>
            {busy ? "…" : "Gönder"}
          </button>
        </div>
      </div>

      {lightbox && (
        <button type="button" className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-2" onClick={() => setLightbox(null)} aria-label="Kapat">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/foto/${lightbox}`} alt="" className="max-h-full max-w-full rounded-xl object-contain" />
        </button>
      )}
    </div>
  );
}
