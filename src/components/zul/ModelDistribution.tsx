import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { AnimatePresence, motion, Swap } from "./Animated";
import { EmptyState } from "./EmptyState";

type Row = { model: string; share: number };
const COLORS = ["#c2683a", "#8aa17a", "#a37b5a", "#7a8aa1", "#b9a06b", "#8e6a96"];

export function ModelDistribution({ range = "24h" }: { range?: string }) {
  const { data } = useQuery({
    queryKey: ["model-distribution", range],
    queryFn: () => api<Row[]>(`/api/metrics/model-distribution?range=${range}`),
    refetchInterval: 30000,
    placeholderData: keepPreviousData,
  });
  const rows = data ?? [];
  return (
    <section className="panel panel-corners">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <span className="label-tactical">Model distribution</span>
        <span className="label-tactical text-muted-foreground">share</span>
      </header>
      {rows.length === 0 ? (
        <EmptyState label="no model traffic" />
      ) : (
        <div className="p-4 space-y-3">
          <div className="flex h-3 w-full overflow-hidden">
            {rows.map((r, i) => (
              <motion.div
                key={r.model}
                initial={false}
                animate={{ width: `${r.share * 100}%` }}
                transition={{ duration: 0.6, ease: [0.22, 0.61, 0.36, 1] }}
                style={{ background: COLORS[i % COLORS.length] }}
              />
            ))}
          </div>
          <motion.ul layout transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }} className="space-y-1.5">
            <AnimatePresence initial={false}>
              {rows.map((r, i) => {
                const pct = `${(r.share * 100).toFixed(1)}%`;
                return (
                  <motion.li
                    key={r.model}
                    layout
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
                    className="flex items-center gap-3 text-sm font-mono"
                  >
                    <span className="size-2.5" style={{ background: COLORS[i % COLORS.length] }} />
                    <span className="flex-1 text-bone truncate">{r.model}</span>
                    <span className="tabular-nums text-muted-foreground">
                      <Swap value={pct}>{pct}</Swap>
                    </span>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </motion.ul>
        </div>
      )}
    </section>
  );
}
