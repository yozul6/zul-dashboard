import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { AnimatePresence, motion, Swap } from "./Animated";
import { EmptyState } from "./EmptyState";

type Row = { model: string; tokens: number; cost_usd: number };
export function CostTable({ range = "24h" }: { range?: string }) {
  const { data } = useQuery({
    queryKey: ["cost-breakdown", range],
    queryFn: () => api<Row[]>(`/api/metrics/cost-by-model?range=${range}`),
    refetchInterval: 30000,
    placeholderData: keepPreviousData,
  });

  const rows = data ?? [];

  return (
    <section className="panel panel-corners">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <span className="label-tactical">Cost · per model · today</span>
        <span className="label-tactical text-muted-foreground">usd</span>
      </header>
      {rows.length === 0 ? (
        <EmptyState label="no spend recorded" />
      ) : (
        <motion.div
          layout
          transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
          data-lenis-prevent
          className="max-h-[60vh] overflow-auto overscroll-contain"
        >
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface">
              <tr className="label-tactical">
                <th className="text-left px-4 py-2">Model</th>
                <th className="text-right px-4 py-2">Tokens</th>
                <th className="text-right px-4 py-2">Cost</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {rows.map((r) => {
                  const tok = (r.tokens ?? 0).toLocaleString();
                  const cost = `$${(r.cost_usd ?? 0).toFixed(4)}`;
                  return (
                    <motion.tr
                      key={r.model}
                      layout
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
                      className="border-t border-border/60 hover:bg-surface-2/50"
                    >
                      <td className="px-4 py-2 font-mono text-bone">{r.model}</td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">
                        <Swap value={tok}>{tok}</Swap>
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums text-rust">
                        <Swap value={cost}>{cost}</Swap>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </motion.div>
      )}
    </section>
  );
}

