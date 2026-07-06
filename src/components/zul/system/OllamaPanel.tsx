import { useQuery } from "@tanstack/react-query";
import { api } from "../../../lib/api";
import { AnimatePresence, motion, Swap } from "../Animated";

type Model = { name: string; size_bytes: number; family?: string; loaded?: boolean };

export function OllamaPanel() {
  const { data } = useQuery({
    queryKey: ["ollama-models"],
    queryFn: () => api<Model[]>("/api/system/ollama/models"),
    refetchInterval: 15000,
  });
  const models = data ?? [];
  return (
    <div className="panel panel-corners">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <span className="label-tactical">Ollama · models</span>
        <span className="label-tactical text-muted-foreground">
          <Swap value={models.length} className="text-bone tabular-nums">{models.length}</Swap> installed
        </span>
      </header>
      {models.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-muted-foreground italic">No models found.</div>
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
                <th className="text-left px-4 py-2">Family</th>
                <th className="text-right px-4 py-2">Size</th>
                <th className="text-right px-4 py-2">State</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {models.map((m) => (
                  <motion.tr
                    key={m.name}
                    layout
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }}
                    transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
                    className="border-t border-border/60"
                  >
                    <td className="px-4 py-2 font-mono text-bone">{m.name}</td>
                    <td className="px-4 py-2 font-mono text-muted-foreground">{m.family ?? "—"}</td>
                    <td className="px-4 py-2 text-right font-mono tabular-nums">{formatSize(m.size_bytes)}</td>
                    <td className={`px-4 py-2 text-right label-tactical ${m.loaded ? "text-phosphor" : "text-muted-foreground"}`}>
                      <Swap value={m.loaded ? "loaded" : "cold"}>{m.loaded ? "loaded" : "cold"}</Swap>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </motion.div>
      )}
    </div>
  );
}

function formatSize(b: number) {
  if (!b) return "—";
  const gb = b / 1_000_000_000;
  if (gb >= 1) return gb.toFixed(2) + " GB";
  return (b / 1_000_000).toFixed(0) + " MB";
}
