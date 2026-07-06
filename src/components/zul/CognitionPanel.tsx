import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { NetworkMap } from "./NetworkMap";
import { Swap } from "./Animated";

type Stats = {
  cost_today_usd: number;
  tokens_today: number;
  vault_notes: number;
  mcp_tools: number;
  skills?: number;
  active_model?: string;
};

// Overview centerpiece: live egress network map + 3×2 telemetry grid.
// The hero already carries the 3D cognition core; this panel shows where
// the machine actually reaches out to.
export function CognitionPanel() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const { data: stats } = useQuery({
    queryKey: ["stats-today"],
    queryFn: () => api<Stats>("/api/stats/today"),
    refetchInterval: 8000,
  });

  return (
    <div className="panel panel-corners overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1.15fr]">
        <div className="relative h-[320px] md:h-[420px] border-b md:border-b-0 md:border-r border-border">
          {mounted ? <NetworkMap /> : null}
        </div>

        <div className="grid grid-cols-3 grid-rows-2">
          <Rail label="tokens · today"   value={stats ? compact(stats.tokens_today) : "—"} accent="bone" borderR borderB />
          <Rail label="spend · today"    value={stats ? `$${stats.cost_today_usd.toFixed(2)}` : "—"} accent="rust" borderR borderB />
          <Rail label="model · active"   value={stats?.active_model ?? "—"} accent="bone" borderB size="sm" />
          <Rail label="vault · notes"    value={stats ? String(stats.vault_notes) : "—"} accent="bone" borderR />
          <Rail label="mcp · tools"      value={stats ? String(stats.mcp_tools) : "—"} accent="rust" borderR />
          <Rail label="skills · loaded"  value={stats?.skills != null ? String(stats.skills) : "—"} accent="bone" />
        </div>
      </div>
    </div>
  );
}

function Rail({ label, value, accent, borderR, borderB, size = "lg" }: {
  label: string;
  value: string;
  accent: "bone" | "rust";
  borderR?: boolean;
  borderB?: boolean;
  size?: "lg" | "sm";
}) {
  return (
    <div className={`flex flex-col justify-between px-4 py-4 min-h-[104px] ${borderR ? "border-r border-border" : ""} ${borderB ? "border-b border-border" : ""}`}>
      <div className="label-tactical">{label}</div>
      <div
        className={`serif-display tabular-nums leading-none truncate text-right ${size === "sm" ? "text-2xl" : "text-3xl"} ${accent === "rust" ? "text-rust" : "text-bone"}`}
        title={value}
      >
        <Swap value={value}>{value}</Swap>
      </div>
    </div>
  );
}

function compact(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return String(n);
}
