import { useQuery } from "@tanstack/react-query";
import { CalendarDays } from "lucide-react";
import { api } from "../../lib/api";
import { AnimatePresence, motion, Swap } from "./Animated";
import { EmptyState } from "./EmptyState";

type Event = {
  id: string;
  title: string;
  start: string;
  end: string;
  location?: string;
  kind: "meeting" | "focus" | "call" | "block";
};

type Payload = { today: string; events: Event[] };

const KIND_ACCENT: Record<Event["kind"], string> = {
  meeting: "bg-rust",
  call: "bg-phosphor",
  focus: "bg-bone/70",
  block: "bg-iron",
};

export function CalendarPanel() {
  const { data } = useQuery({
    queryKey: ["calendar-today"],
    queryFn: () => api<Payload>("/api/calendar/today"),
    refetchInterval: 60_000,
  });
  const events = data?.events ?? [];
  const upcoming = events.filter((e) => new Date(e.end).getTime() > Date.now());

  return (
    <section className="panel panel-corners h-full flex flex-col">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <div className="flex items-baseline gap-3">
          <CalendarDays size={14} className="text-rust translate-y-0.5" aria-hidden />
          <span className="label-tactical">Calendar</span>
          <span className="serif-display text-2xl text-bone tabular-nums">
            <Swap value={upcoming.length}>{upcoming.length}</Swap>
          </span>
          <span className="label-tactical">ahead</span>
        </div>
        <span className="label-tactical text-muted-foreground">
          <Swap value={data?.today ?? "—"} className="text-bone">{data?.today ?? "—"}</Swap>
        </span>
      </header>
      <motion.div
        layout
        transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
        data-lenis-prevent
        className="flex-1 max-h-[420px] overflow-auto overscroll-contain divide-y divide-border/60"
      >
        {events.length === 0 && <EmptyState label="no events" />}
        <AnimatePresence initial={false}>
          {events.map((e) => {
            const past = new Date(e.end).getTime() < Date.now();
            const live = new Date(e.start).getTime() < Date.now() && !past;
            return (
              <motion.div
                key={e.id}
                layout
                initial={{ opacity: 0, x: -10, height: 0 }}
                animate={{ opacity: past ? 0.45 : 1, x: 0, height: "auto" }}
                exit={{ opacity: 0, x: 18, height: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 0.61, 0.36, 1] }}
                className="px-4 py-2.5 grid grid-cols-[auto_1fr_auto] gap-3 items-center overflow-hidden hover:bg-surface-2/40 transition-colors"
              >
                <span className={`block w-1 self-stretch ${KIND_ACCENT[e.kind]} ${live ? "shadow-[0_0_8px_currentColor]" : ""}`} />
                <div className="min-w-0">
                  <div className="text-[13px] text-bone truncate">{e.title}</div>
                  <div className="label-tactical text-muted-foreground mt-0.5 truncate">
                    {e.kind}
                    {e.location ? <> · <span className="text-bone/70">{e.location}</span></> : null}
                    {live && <> · <span className="text-phosphor">now</span></>}
                  </div>
                </div>
                <span className="label-tactical tabular-nums text-bone shrink-0">
                  {clock(e.start)}–{clock(e.end)}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}

function clock(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--:--";
  return d.toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit" });
}
