import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { AnimatePresence, motion, Swap } from "./Animated";
import { EmptyState } from "./EmptyState";

type Fact = { id: string; key: string; value: string; updated_at: string };

export function MemoryFacts() {
  const { data } = useQuery({
    queryKey: ["memory-facts"],
    queryFn: () => api<Fact[]>("/api/memory/facts"),
    refetchInterval: 60000,
  });
  const facts = data ?? [];
  return (
    <section className="panel panel-corners">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <span className="label-tactical">Memory · facts</span>
        <span className="label-tactical text-muted-foreground">
          <Swap value={facts.length} className="text-bone tabular-nums">{facts.length}</Swap> known
        </span>
      </header>
      <motion.div
        layout
        transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
        data-lenis-prevent
        className="max-h-80 overflow-auto overscroll-contain divide-y divide-border/60"
      >
        {facts.length === 0 && <EmptyState label="no facts stored" />}
        <AnimatePresence initial={false}>
          {facts.map((f) => (
            <motion.div
              key={f.id}
              layout
              initial={{ opacity: 0, x: -8, height: 0 }}
              animate={{ opacity: 1, x: 0, height: "auto" }}
              exit={{ opacity: 0, x: 12, height: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
              className="px-4 py-3 overflow-hidden"
            >
              <div className="label-tactical text-rust">{f.key}</div>
              <div className="text-sm text-bone mt-1 serif-display italic">"{f.value}"</div>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
