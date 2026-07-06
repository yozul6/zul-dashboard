import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { AnimatePresence, motion, Swap } from "./Animated";
import { EmptyState } from "./EmptyState";

type ToolRow = { tool: string; calls: number };
export function ToolBreakdown({ range = "24h" }: { range?: string }) {
  const { data } = useQuery({
    queryKey: ["tool-calls", range],
    queryFn: () => api<ToolRow[]>(`/api/metrics/tool-calls?range=${range}`),
    refetchInterval: 30000,
    placeholderData: keepPreviousData,
  });
  const rows = data ?? [];
  const max = Math.max(1, ...rows.map((r) => r.calls));
  return (
    <section className="panel panel-corners">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <span className="label-tactical">
          Tool calls · <Swap value={range} className="text-bone">{range}</Swap>
        </span>
        <span className="label-tactical text-muted-foreground">
          <Swap value={rows.length} className="text-bone tabular-nums">{rows.length}</Swap> tools
        </span>
      </header>
      {rows.length === 0 ? (
        <EmptyState label="no tool calls" />
      ) : (
        <motion.ul
          layout
          transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
          data-lenis-prevent
          className="max-h-[360px] overflow-auto overscroll-contain divide-y divide-border/60"
        >
          <AnimatePresence initial={false}>
            {rows.map((r) => (
              <motion.li
                key={r.tool}
                layout
                initial={{ opacity: 0, x: -8, height: 0 }}
                animate={{ opacity: 1, x: 0, height: "auto" }}
                exit={{ opacity: 0, x: 12, height: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
                className="px-4 py-2 grid grid-cols-[1fr_auto] gap-3 items-center overflow-hidden"
              >
                <div>
                  <div className="font-mono text-[12px] text-bone">{r.tool}</div>
                  <div className="mt-1 h-1 bg-border">
                    <motion.div
                      className="h-full bg-rust"
                      initial={false}
                      animate={{ width: `${(r.calls / max) * 100}%` }}
                      transition={{ duration: 0.6, ease: [0.22, 0.61, 0.36, 1] }}
                    />
                  </div>
                </div>
                <div className="font-mono tabular-nums text-sm text-rust">
                  <Swap value={r.calls}>{r.calls}</Swap>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </section>
  );
}
