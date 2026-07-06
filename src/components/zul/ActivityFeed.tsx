import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { AnimatePresence, motion, Swap } from "./Animated";
import { EmptyState } from "./EmptyState";

type Event = { id?: string; ts?: string; t?: string; kind: string; text: string };

const MAX = 8;

export function ActivityFeed() {
  const { data } = useQuery({
    queryKey: ["activity"],
    queryFn: () => api<Event[]>("/api/activity/recent"),
    refetchInterval: 10000,
  });

  const events = (data ?? []).slice(0, MAX);

  return (
    <section className="panel panel-corners">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <span className="label-tactical">Activity</span>
        <span className="label-tactical text-muted-foreground">
          live · <Swap value={events.length} className="text-bone tabular-nums">{events.length}</Swap>
        </span>
      </header>
      <motion.div
        layout
        transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
        data-lenis-prevent
        className="max-h-80 overflow-auto overscroll-contain divide-y divide-border/60"
      >
        {events.length === 0 && <EmptyState label="no activity" />}
        <AnimatePresence initial={false}>
          {events.map((e, i) => {
            const ts = e.ts ?? e.t ?? "";
            const d = ts ? new Date(ts) : null;
            const label = d && !Number.isNaN(d.getTime())
              ? d.toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" })
              : "--:--:--";
            const key = e.id ?? `${ts}-${i}`;
            return (
              <motion.div
                key={key}
                layout
                initial={{ opacity: 0, x: -8, height: 0 }}
                animate={{ opacity: 1, x: 0, height: "auto" }}
                exit={{ opacity: 0, x: 12, height: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
                className="px-4 py-2 grid grid-cols-[auto_auto_1fr] gap-3 items-baseline overflow-hidden"
              >
                <span className="label-tactical w-16 tabular-nums">{label}</span>
                <span className="font-mono text-[12px] text-rust uppercase">{e.kind}</span>
                <span className="text-sm text-bone truncate">{e.text}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
