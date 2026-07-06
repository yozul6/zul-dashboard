import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { TokenFlow } from "../components/zul/TokenFlow";
import { CostTable } from "../components/zul/CostTable";
import { ToolBreakdown } from "../components/zul/ToolBreakdown";
import { ModelDistribution } from "../components/zul/ModelDistribution";

export const Route = createFileRoute("/metrics")({
  head: () => ({
    meta: [
      { title: "ZUL · Metrics" },
      { name: "description", content: "Tokens, cost, and tool usage. What the machine spent and where." },
    ],
  }),

  component: MetricsPage,
});

const RANGES = ["1h", "24h", "7d", "30d"] as const;
export type Range = (typeof RANGES)[number];

function MetricsPage() {
  const [range, setRange] = useState<Range>("24h");
  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <header className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <div className="label-tactical">03 · METRICS</div>
          <h1 className="serif-display text-4xl text-bone mt-2">The receipts.</h1>
        </div>
        <div className="flex gap-1 panel panel-corners p-1">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1 label-tactical transition-colors ${
                range === r ? "bg-rust-dim text-bone" : "text-muted-foreground hover:text-bone"
              }`}
            >{r}</button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TokenFlow range={range} />
        <ModelDistribution range={range} />
        <CostTable range={range} />
        <ToolBreakdown range={range} />
      </div>
    </div>
  );
}
