import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { SonarDot } from "./SonarDot";
import { Swap } from "./Animated";

type SystemStatus = {
  ollama: { up: boolean; models: number };
  telegram: { up: boolean };
  mcp: { up: boolean; servers: number };
  task: string | null;
  uptime_seconds: number;
  api: { up: boolean };
};

export function StatusBar() {
  const { data } = useQuery({
    queryKey: ["status"],
    queryFn: () => api<SystemStatus>("/api/status"),
    refetchInterval: 5000,
  });

  const items: { label: string; live: boolean; detail?: string }[] = [
    { label: "Ollama", live: !!data?.ollama?.up, detail: data?.ollama?.models != null ? `${data.ollama.models} models` : undefined },
    { label: "Telegram", live: !!data?.telegram?.up },
    { label: "MCP", live: !!data?.mcp?.up, detail: data?.mcp?.servers != null ? `${data.mcp.servers} servers` : undefined },
    { label: "API", live: !!data?.api?.up },
  ];

  return (
    <div className="panel panel-corners">
      <div className="grid grid-cols-2 md:grid-cols-5 divide-x divide-border">
        {items.map((it) => {
          const text = it.live ? (it.detail ?? "online") : "offline";
          return (
            <div key={it.label} className="px-4 py-3 flex items-center gap-3">
              <SonarDot status={it.live ? "live" : "dead"} />
              <div className="leading-tight">
                <div className="label-tactical text-bone">{it.label}</div>
                <div className="text-[12px] text-muted-foreground font-mono">
                  <Swap value={text}>{text}</Swap>
                </div>
              </div>
            </div>
          );
        })}
        <div className="px-4 py-3">
          <div className="label-tactical text-bone">Uptime</div>
          <div className="text-[12px] text-muted-foreground font-mono tabular-nums">
            {(() => { const u = formatUptime(data?.uptime_seconds); return <Swap value={u}>{u}</Swap>; })()}
          </div>
        </div>
      </div>
      <div className="px-4 py-2 border-t border-border flex items-center gap-3 text-[12px] font-mono">
        <span className="label-tactical">CURRENT</span>
        <span className={data?.task ? "breathe" : "text-muted-foreground"}>
          <Swap value={data?.task ?? "—"} className={data?.task ? "text-bone" : "text-muted-foreground"}>
            {data?.task ?? "—"}
          </Swap>
        </span>
      </div>
    </div>
  );
}

function formatUptime(s?: number) {
  if (s == null || !Number.isFinite(s)) return "—";
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d) return `${d}d ${h}h ${m}m`;
  if (h) return `${h}h ${m}m`;
  return `${m}m`;
}
