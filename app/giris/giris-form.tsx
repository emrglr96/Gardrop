"use client";
import { useActionState } from "react";
import { girisAction, type GirisState } from "./actions";

export function GirisForm({ hasInvite }: { hasInvite: boolean }) {
  const [state, action, pending] = useActionState<GirisState, FormData>(girisAction, {});
  return (
    <form action={action} className="card flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Adın</span>
        <input name="name" className="input" placeholder="Emre" autoComplete="given-name" autoFocus required minLength={2} maxLength={40} />
      </label>
      {!hasInvite && (
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Davet anahtarı</span>
          <input name="invite" className="input" placeholder="Sana verilen anahtar" autoComplete="off" required />
          <span className="text-xs text-muted">Davet bağlantısıyla açtıysan bu alan görünmez.</span>
        </label>
      )}
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>
        {pending ? "Kuruluyor…" : "Gardrobumu kur"}
      </button>
    </form>
  );
}
