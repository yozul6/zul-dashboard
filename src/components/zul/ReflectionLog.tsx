import { useQuery } from "@tanstack/react-query";
import { BookOpen } from "lucide-react";
import { api } from "../../lib/api";
import { AnimatePresence, motion, Swap } from "./Animated";
import { EmptyState } from "./EmptyState";

type Reflection = {
  id: string;
  at: string;
  title: string;
  body: string;
  changed: number;
};

export function ReflectionLog() {
  const { data } = useQuery({
    queryKey: ["reflections"],
    queryFn: () => api<Reflection[]>("/api/reflections"),
    refetchInterval: 45000,
  });
  const items = data ?? [];

  return (
    <section className="panel panel-corners">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <div className="flex items-baseline gap-3">
          <BookOpen size={14} className="text-rust translate-y-0.5" aria-hidden />
          <span className="label-tactical">Reflection log</span>
          <span className="serif-display text-2xl text-bone tabular-nums">
            <Swap value={items.length}>{items.length}</Swap>
          </span>
        </div>
        <span className="label-tactical text-muted-foreground">
          last · <Swap value={items[0]?.at ?? "—"} className="text-bone">{timeAgo(items[0]?.at)}</Swap>
        </span>
      </header>
      <motion.div
        layout
        transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
        data-lenis-prevent
        className="max-h-[360px] overflow-auto overscroll-contain divide-y divide-border/60"
      >
        {items.length === 0 && <EmptyState label="no reflections" />}
        <AnimatePresence initial={false}>
          {items.map((r) => (
            <motion.article
              key={r.id}
              layout
              initial={{ opacity: 0, y: 8, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -8, height: 0, filter: "blur(2px)" }}
              transition={{ duration: 0.3, ease: [0.22, 0.61, 0.36, 1] }}
              className="px-4 py-3 overflow-hidden"
            >
              <div className="flex items-baseline justify-between gap-3">
                <div className="serif-display text-lg text-bone truncate">{r.title}</div>
                <span className="label-tactical shrink-0">{timeAgo(r.at)}</span>
              </div>
              <div className="text-[12px] text-muted-foreground mt-1 leading-relaxed">
                {r.body}
              </div>
              {r.changed > 0 && (
                <div className="label-tactical text-rust mt-2">
                  {r.changed} belief{r.changed === 1 ? "" : "s"} updated
                </div>
              )}
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}

function timeAgo(iso?: string) {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "—";
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return `${Math.floor(s)}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}
