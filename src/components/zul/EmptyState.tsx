import { useConnectivity } from "../../lib/connectivity";

// Single source of truth for "there's nothing here yet" states.
// Two modes, auto-picked from connectivity:
//   - backend unreachable → rust dot + "backend unreachable"
//   - backend reachable   → muted dot + "awaiting signal"
// A `label` override lets a panel say something more specific
// (e.g. "no events", "no mail") while still respecting the two states.

export function EmptyState({
  label,
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  const online = useConnectivity();
  const text = !online
    ? "backend unreachable"
    : (label ?? "awaiting signal");
  const tone = !online ? "text-rust" : "text-muted-foreground";
  const dot = !online ? "bg-rust" : "bg-muted-foreground/60";

  return (
    <div
      className={`flex items-center justify-center gap-2 label-tactical ${tone} ${
        compact ? "px-3 py-4" : "px-4 py-12"
      }`}
    >
      <span className={`inline-block size-1.5 rounded-full ${dot}`} aria-hidden />
      <span>{text}</span>
    </div>
  );
}
