// Minimal toast bus. Components fire toast(text); <Toaster /> in Shell renders.
// Now supports an optional action button (label + href OR onClick) and a
// `sticky` flag for toasts that should wait for user action instead of
// auto-dismissing (used by proactive Zul notifications).
type ToastAction = {
  label: string;
  href?: string;      // if set → renders as a link
  onClick?: () => void;
};

type Toast = {
  id: string;
  text: string;
  tone?: "ok" | "warn" | "err";
  action?: ToastAction;
  sticky?: boolean;   // if true, no auto-dismiss
  ttl?: number;       // override the auto-dismiss ms
};

type Listener = (t: Toast) => void;

const listeners = new Set<Listener>();

// Overloads: keep `toast("text", "err")` working while also allowing
// `toast("text", { tone, action, sticky })`.
export function toast(text: string, toneOrOpts: Toast["tone"] | Partial<Omit<Toast, "id" | "text">> = "ok") {
  const opts: Partial<Omit<Toast, "id" | "text">> =
    typeof toneOrOpts === "string" ? { tone: toneOrOpts } : (toneOrOpts ?? {});
  const t: Toast = {
    id: crypto.randomUUID(),
    text,
    tone: opts.tone ?? "ok",
    action: opts.action,
    sticky: opts.sticky,
    ttl: opts.ttl,
  };
  listeners.forEach((l) => l(t));
}

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export type { Toast, ToastAction };
