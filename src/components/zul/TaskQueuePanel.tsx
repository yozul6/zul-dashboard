import { useQuery } from "@tanstack/react-query";
import { Clock3, Loader2, CheckCircle2, XCircle, CalendarClock, Repeat } from "lucide-react";
import { api } from "../../lib/api";
import { AnimatePresence, motion, Swap } from "./Animated";
import { EmptyState } from "./EmptyState";

type Task = {
  id: string;
  title: string;
  kind: "cron" | "once" | "trigger";
  status: "running" | "queued" | "done" | "failed";
  when: string;
  duration_ms?: number;
};

export function TaskQueuePanel() {
  const { data } = useQuery({
    queryKey: ["task-queue"],
    queryFn: () => api<Task[]>("/api/queue"),
    refetchInterval: 8000,
  });
  const tasks = data ?? [];
  const running = tasks.filter((t) => t.status === "running").length;
  const queued = tasks.filter((t) => t.status === "queued").length;

  return (
    <section className="panel panel-corners h-full flex flex-col">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <div className="flex items-baseline gap-3">
          <span className="label-tactical">Queue</span>
          <span className="serif-display text-2xl text-bone tabular-nums">
            <Swap value={queued + running}>{queued + running}</Swap>
          </span>
          <span className="label-tactical">pending</span>
        </div>
        <span className="label-tactical text-muted-foreground">
          <Swap value={running} className="text-phosphor tabular-nums">{running}</Swap> running
        </span>
      </header>
      <motion.div
        layout
        transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
        data-lenis-prevent
        className="flex-1 max-h-[420px] overflow-auto overscroll-contain divide-y divide-border/60"
      >
        {tasks.length === 0 && <EmptyState label="queue empty" />}
        <AnimatePresence initial={false}>
          {tasks.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, x: -8, height: 0 }}
              animate={{ opacity: 1, x: 0, height: "auto" }}
              exit={{ opacity: 0, x: 12, height: 0, filter: "blur(2px)" }}
              transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
              className="px-4 py-2.5 grid grid-cols-[auto_1fr_auto] items-center gap-3 overflow-hidden hover:bg-surface-2/40 transition-colors"
            >
              <StatusIcon status={t.status} />
              <div className="min-w-0">
                <div className="text-[13px] text-bone truncate">{t.title}</div>
                <div className="label-tactical text-muted-foreground flex items-center gap-1.5 mt-0.5">
                  <KindIcon kind={t.kind} />
                  <span>{t.kind}</span>
                  <span className="text-rust/40">·</span>
                  <span className="tabular-nums">{whenLabel(t.when, t.status)}</span>
                </div>
              </div>
              {typeof t.duration_ms === "number" && (
                <span className="label-tactical tabular-nums text-rust/80 shrink-0">
                  {(t.duration_ms / 1000).toFixed(1)}s
                </span>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}

function StatusIcon({ status }: { status: Task["status"] }) {
  if (status === "running")
    return <Loader2 size={14} className="text-phosphor animate-spin shrink-0" aria-label="running" />;
  if (status === "queued")
    return <Clock3 size={14} className="text-rust/80 shrink-0" aria-label="queued" />;
  if (status === "done")
    return <CheckCircle2 size={14} className="text-bone/60 shrink-0" aria-label="done" />;
  return <XCircle size={14} className="text-rust shrink-0" aria-label="failed" />;
}

function KindIcon({ kind }: { kind: Task["kind"] }) {
  if (kind === "cron") return <Repeat size={10} aria-hidden />;
  if (kind === "trigger") return <span aria-hidden>›</span>;
  return <CalendarClock size={10} aria-hidden />;
}

function whenLabel(iso: string, status: Task["status"]) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "—";
  const delta = (t - Date.now()) / 1000;
  if (status === "done" || status === "failed") {
    const past = -delta;
    if (past < 60) return `${Math.floor(past)}s ago`;
    if (past < 3600) return `${Math.floor(past / 60)}m ago`;
    return `${Math.floor(past / 3600)}h ago`;
  }
  if (delta <= 0) return "now";
  if (delta < 60) return `in ${Math.floor(delta)}s`;
  if (delta < 3600) return `in ${Math.floor(delta / 60)}m`;
  if (delta < 86400) return `in ${Math.floor(delta / 3600)}h`;
  return `in ${Math.floor(delta / 86400)}d`;
}
