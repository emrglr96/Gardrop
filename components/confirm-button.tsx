"use client";

/** Form içinde onay isteyen gönder düğmesi. */
export function ConfirmButton({
  message,
  className,
  children,
  ariaLabel,
  formAction,
}: {
  message: string;
  className?: string;
  children: React.ReactNode;
  ariaLabel?: string;
  /** Aynı form içinde farklı bir sunucu eylemi (örn. sil). */
  formAction?: (form: FormData) => void | Promise<void>;
}) {
  return (
    <button
      type="submit"
      className={className}
      aria-label={ariaLabel}
      formAction={formAction}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
