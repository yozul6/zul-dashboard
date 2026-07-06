import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { EmptyState } from "./EmptyState";

type Point = { hour: string; tokens: number };

export function TokenFlow({ range = "24h" }: { range?: string }) {
  const { data } = useQuery({
    queryKey: ["token-flow", range],
    queryFn: () => api<Point[]>(`/api/metrics/tokens-hourly?range=${range}`),
    refetchInterval: 30000,
    placeholderData: keepPreviousData,
  });
  const points = data ?? [];
  const max = Math.max(1, ...points.map((p) => p.tokens));

  return (
    <section className="panel panel-corners">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <span key={`title-${range}`} className="label-tactical content-in">Token flow · {range}</span>
        <span key={`sub-${range}`} className="label-tactical text-muted-foreground content-in">
          tokens / {range === "1h" ? "5min" : (range === "7d" || range === "30d") ? "day" : "hour"}
        </span>
      </header>
      {points.length === 0 ? (
        <EmptyState label="no token flow" />
      ) : (
        <div className="px-4 py-4">
          <div className="flex items-end gap-1 h-40">
            {points.map((p, i) => {
              const h = (p.tokens / max) * 100;
              return (
                <div key={i} className="flex-1 group relative">
                  <div
                    className="w-full bg-rust/70 hover:bg-rust transition-all duration-700 ease-out"
                    style={{ height: `${h}%`, minHeight: p.tokens > 0 ? 2 : 0 }}
                  />
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block bg-background border border-border px-2 py-1 label-tactical whitespace-nowrap">
                    {p.hour} · {p.tokens.toLocaleString()}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between mt-2 label-tactical">
            <span key={`lo-${range}-${points[0]?.hour ?? ""}`} className="content-in">{points[0]?.hour}</span>
            <span key={`hi-${range}-${points[points.length - 1]?.hour ?? ""}`} className="content-in">{points[points.length - 1]?.hour}</span>
          </div>
        </div>
      )}
    </section>
  );
}
