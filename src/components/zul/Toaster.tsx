import { useEffect, useState, useCallback } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, X } from "lucide-react";
import { subscribe, type Toast } from "../../lib/toast";

type Live = Toast & { state: "enter" | "leave" };

const DEFAULT_TTL = 3400;

export function Toaster() {
  const [items, setItems] = useState<Live[]>([]);

  const dismiss = useCallback((id: string) => {
    // trigger the leave animation first, then drop from state
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, state: "leave" } : x)));
    window.setTimeout(() => {
      setItems((prev) => prev.filter((x) => x.id !== id));
    }, 260);
  }, []);

  useEffect(() => {
    return subscribe((t) => {
      const live: Live = { ...t, state: "enter" };
      setItems((prev) => [...prev, live]);
      if (!t.sticky) {
        window.setTimeout(() => dismiss(t.id), t.ttl ?? DEFAULT_TTL);
      }
    });
  }, [dismiss]);

  return (
    <div className="fixed top-16 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-[min(92vw,360px)]">
      {items.map((t) => {
        const color =
          t.tone === "err" ? "border-blood text-blood" :
          t.tone === "warn" ? "border-rust text-rust" :
          "border-phosphor text-phosphor";
        const anim = t.state === "leave" ? "toast-out" : "toast-in";
        return (
          <div
            key={t.id}
            className={`label-tactical relative pointer-events-auto bg-background/92 backdrop-blur-sm border ${color} shadow-[0_10px_36px_-8px_rgba(0,0,0,0.55)] ${anim}`}
          >
            {/* left accent bar keeps the toast readable as a signal, not a chip */}
            <span className={`absolute left-0 top-0 bottom-0 w-[2px] ${
              t.tone === "err" ? "bg-blood" : t.tone === "warn" ? "bg-rust" : "bg-phosphor"
            }`} />
            <div className="pl-3 pr-3 py-2 flex items-center gap-3">
              <span className="relative inline-flex shrink-0">
                <span className={`block size-1.5 rounded-full breathe ${
                  t.tone === "err" ? "bg-blood" : t.tone === "warn" ? "bg-rust" : "bg-phosphor"
                }`} />
                <span className="sonar-ring" />
              </span>
              <span className="text-bone flex-1 min-w-0 truncate">{t.text}</span>
              {t.action && (
                <ToastActionButton
                  action={t.action}
                  onClose={() => dismiss(t.id)}
                />
              )}
              {t.sticky && (
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="dismiss"
                  className="text-muted-foreground hover:text-bone transition-colors shrink-0 inline-flex items-center justify-center size-5 border border-transparent hover:border-iron"
                >
                  <X size={12} aria-hidden />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ToastActionButton({
  action,
  onClose,
}: {
  action: NonNullable<Toast["action"]>;
  onClose: () => void;
}) {
  const cls =
    "label-tactical inline-flex items-center gap-1.5 border border-rust/50 text-rust hover:text-bone hover:border-rust hover:bg-rust/10 px-2 py-1 transition-colors shrink-0";
  if (action.href) {
    return (
      <Link to={action.href} onClick={onClose} className={cls}>
        {action.label}
        <ArrowRight size={12} aria-hidden />
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={() => { action.onClick?.(); onClose(); }}
      className={cls}
    >
      {action.label}
      <ArrowRight size={12} aria-hidden />
    </button>
  );
}
