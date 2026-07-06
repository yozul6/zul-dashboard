import { useQuery } from "@tanstack/react-query";
import { Target } from "lucide-react";
import { api } from "../../lib/api";
import { AnimatePresence, motion, Swap } from "./Animated";
import { EmptyState } from "./EmptyState";

type Goal = {
  id: string;
  title: string;
  intent: string;
  status: "active" | "blocked" | "paused" | "done";
  progress: number;
  next: string;
  updated_at: string;
  actions_today: number;
};

const STATUS_COLOR: Record<Goal["status"], string> = {
  active: "text-phosphor",
  blocked: "text-rust",
  paused: "text-muted-foreground",
  done: "text-bone",
};

export function GoalsPanel() {
  const { data } = useQuery({
    queryKey: ["goals"],
    queryFn: () => api<Goal[]>("/api/goals"),
    refetchInterval: 30000,
  });
  const goals = data ?? [];
  const active = goals.filter((g) => g.status === "active").length;

  return (
    <section className="panel panel-corners">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <Target size={14} className="text-rust translate-y-0.5" aria-hidden />
          <span className="label-tactical">Goals · intent</span>
          <span className="serif-display text-2xl text-bone tabular-nums">
            <Swap value={active}>{active}</Swap>
          </span>
          <span className="label-tactical">active</span>
        </div>
        <span className="label-tactical text-muted-foreground">
          <Swap value={goals.length} className="text-bone tabular-nums">{goals.length}</Swap> total
        </span>
      </header>
      <motion.div
        layout
        transition={{ duration: 0.34, ease: [0.22, 0.61, 0.36, 1] }}
        data-lenis-prevent
        className="max-h-[420px] overflow-auto overscroll-contain divide-y divide-border/60"
      >
        {goals.length === 0 && <EmptyState label="no goals declared" />}
        <AnimatePresence initial={false}>
          {goals.map((g) => (
            <motion.article
              key={g.id}
              layout
              initial={{ opacity: 0, x: -12, height: 0 }}
              animate={{ opacity: 1, x: 0, height: "auto" }}
              exit={{ opacity: 0, x: 24, height: 0, filter: "blur(3px)" }}
              transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
              className="px-4 py-3 overflow-hidden group hover:bg-surface-2/50 transition-colors"
            >
              <div className="flex items-baseline gap-3 justify-between">
                <div className="serif-display text-lg text-bone truncate">{g.title}</div>
                <span className={`label-tactical shrink-0 ${STATUS_COLOR[g.status]}`}>
                  {g.status}
                </span>
              </div>
              <div className="text-[12px] text-muted-foreground mt-1 italic truncate">
                {g.intent}
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex-1 h-1 bg-iron/40 overflow-hidden relative">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.round(g.progress * 100)}%` }}
                    transition={{ duration: 0.9, ease: [0.22, 0.61, 0.36, 1] }}
                    className={`h-full ${g.status === "blocked" ? "bg-rust" : "bg-phosphor/80"}`}
                  />
                </div>
                <span className="label-tactical tabular-nums text-bone shrink-0 w-10 text-right">
                  <Swap value={Math.round(g.progress * 100)}>{Math.round(g.progress * 100)}%</Swap>
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-3 justify-between">
                <span className="text-[12px] text-bone/80 truncate">
                  <span className="text-rust/80 mr-1.5">next »</span>{g.next}
                </span>
                <span className="label-tactical shrink-0">
                  <Swap value={g.actions_today} className="text-bone tabular-nums">
                    {g.actions_today}
                  </Swap>{" "}actions · today
                </span>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
