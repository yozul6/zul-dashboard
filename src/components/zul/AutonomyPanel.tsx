import { useEffect, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { AnimatePresence, motion, Swap } from "./Animated";
import { EmptyState } from "./EmptyState";

type Pulse = {
  state: string;
  mode: string;
  since: string;
  counters: {
    memory_growth_mb: number;
  };
  stream: { id: string; t: string; kind: string; text: string }[];
};

type GrowthPoint = { d: string; mb: number };

// Autonomy panel — the dashboard's beating proof that the system is
// running itself. Live state, counters that tick up, action stream,
// and a 30-day memory-growth sparkline (it gets smarter over time).
const RANGES = ["24h", "7d", "30d", "6m", "1y"] as const;
type Range = (typeof RANGES)[number];

export function AutonomyPanel() {
  const [range, setRange] = useState<Range>("30d");

  const { data: pulse } = useQuery({
    queryKey: ["autonomy-pulse"],
    queryFn: () => api<Pulse>("/api/autonomy/pulse"),
    refetchInterval: 5000,
  });
  const { data: growth } = useQuery({
    queryKey: ["autonomy-growth", range],
    queryFn: () => api<GrowthPoint[]>(`/api/autonomy/memory-growth?range=${range}`),
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  });

  const latest = growth?.[growth.length - 1]?.mb;
  const first = growth?.[0]?.mb;
  const delta = latest != null && first != null ? latest - first : null;

  return (
    <section className="panel panel-corners">
      <header className="px-5 py-3 border-b border-border flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <StateDot live={!!pulse} />
          <span className="label-tactical">autonomy</span>
          <span className={`serif-display text-xl ${pulse ? "text-bone" : "text-muted-foreground"}`}>
            {pulse?.state ?? "OFFLINE"}
          </span>
        </div>
        <div className="label-tactical text-muted-foreground truncate max-w-[60%]">
          <span className="text-rust mr-2">»</span>
          {pulse?.mode ?? "no signal"}
        </div>
        <Uptime since={pulse?.since} />
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-px bg-border">
        <div className="bg-surface p-5 min-h-[325px] flex flex-col">
          <div className="flex h-full flex-col">
            <div className="flex items-baseline justify-between mb-2 gap-3 flex-wrap">
              <div className="flex items-baseline gap-3">
                <span className="label-tactical">memory ·</span>
                <span className="label-tactical text-bone">
                  <Swap value={range}>{range}</Swap> growth
                </span>
              </div>
              <RangePicker range={range} onChange={setRange} />
            </div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="label-tactical text-rust">
                <Swap value={pulse ? formatSize(pulse.counters.memory_growth_mb) : "—"}>
                  {pulse ? formatSize(pulse.counters.memory_growth_mb) : "—"}
                </Swap>
              </span>
              {delta != null && (
                <span className="label-tactical text-muted-foreground">
                  +<Swap value={`${range}-${delta.toFixed(1)}`} className="text-phosphor tabular-nums">
                    {formatSize(delta)}
                  </Swap>{" "}over {range}
                </span>
              )}
            </div>
            <div className="mt-auto pt-6">
              <AnimatedSparkline points={growth ?? []} rangeKey={range} />
            </div>
          </div>
        </div>


        <div className="bg-surface">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <span className="label-tactical">action stream</span>
            <span className="label-tactical text-muted-foreground">unattended</span>
          </div>
          <motion.div
            layout
            transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
            data-lenis-prevent
            className="max-h-[320px] overflow-auto overscroll-contain divide-y divide-border/60"
          >
            {(pulse?.stream?.length ?? 0) === 0 && (
              <EmptyState label="no autonomous activity" compact />
            )}
            <AnimatePresence initial={false}>
              {(pulse?.stream ?? []).slice(0, 7).map((e) => (
                <motion.div
                  key={e.id}
                  layout
                  initial={{ opacity: 0, x: -8, height: 0 }}
                  animate={{ opacity: 1, x: 0, height: "auto" }}
                  exit={{ opacity: 0, x: 12, height: 0 }}
                  transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
                  className="px-4 py-2.5 grid grid-cols-[68px_72px_1fr] gap-3 items-baseline overflow-hidden"
                >
                  <span className="label-tactical tabular-nums">{e.t.slice(11, 19)}</span>
                  <KindTag kind={e.kind} />
                  <span className="text-[13px] text-bone truncate">{e.text}</span>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </section>
  );
}


function StateDot({ live }: { live: boolean }) {
  const tone = live ? "text-phosphor bg-phosphor" : "text-muted-foreground bg-muted-foreground/50";
  return (
    <span className="relative inline-flex">
      <span className={`block size-2 rounded-full ${live ? "breathe" : ""} ${tone}`} />
      {live && <span className="sonar-ring text-phosphor" />}
    </span>
  );
}


function KindTag({ kind }: { kind: string }) {
  const color =
    kind === "mail"  ? "text-rust"     :
    kind === "reply" ? "text-rust"     :
    kind === "learn" ? "text-bone"     :
    "text-muted-foreground";
  return (
    <span className={`font-mono text-[12px] uppercase tracking-wider ${color}`}>
      {kind}
    </span>
  );
}

function formatSize(mb: number): string {
  if (!isFinite(mb)) return "—";
  if (mb >= 1024 * 1024) return (mb / (1024 * 1024)).toFixed(2) + " tb";
  if (mb >= 1024) return (mb / 1024).toFixed(2) + " gb";
  return mb.toFixed(1) + " mb";
}

function Uptime({ since }: { since?: string }) {
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  if (!since) return <span className="label-tactical">uptime · —</span>;
  const s = Math.max(0, Math.floor((Date.now() - new Date(since).getTime()) / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return (
    <span className="label-tactical">
      uptime ·{" "}
      <span className="text-bone font-mono tabular-nums">
        {d}d {String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(sec).padStart(2, "0")}
      </span>
    </span>
  );
}

function RangePicker({ range, onChange }: { range: Range; onChange: (r: Range) => void }) {
  return (
    <div className="relative inline-flex items-center border border-border bg-background/40 p-0.5">
      {RANGES.map((r) => {
        const active = r === range;
        return (
          <button
            key={r}
            type="button"
            onClick={() => onChange(r)}
            className={`relative px-2.5 py-1 label-tactical transition-colors ${
              active ? "text-bone" : "text-muted-foreground hover:text-bone"
            }`}
          >
            {active && (
              <motion.span
                layoutId="range-pill"
                className="absolute inset-0 bg-rust/25 border border-rust/60"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              />
            )}
            <span className="relative">{r}</span>
          </button>
        );
      })}
    </div>
  );
}

function AnimatedSparkline({ points, rangeKey }: { points: GrowthPoint[]; rangeKey: string }) {
  const w = 800, h = 90, padX = 4, padTop = 4, padBottom = 4;
  if (!points.length) {
    return <div className="h-[90px] border border-border/60 bg-background/40" />;
  }
  const xs = points.map((_, i) => padX + (i * (w - padX * 2)) / Math.max(1, points.length - 1));
  const ys = points.map((p) => p.mb);
  const min = Math.min(...ys), max = Math.max(...ys);
  const span = Math.max(1e-6, max - min);
  const yScale = (v: number) =>
    padTop + (1 - (v - min) / span) * (h - padTop - padBottom);
  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xs[i].toFixed(1)} ${yScale(p.mb).toFixed(1)}`)
    .join(" ");
  const area = path + ` L ${xs[xs.length - 1].toFixed(1)} ${h - padBottom} L ${xs[0].toFixed(1)} ${h - padBottom} Z`;

  const dotEvery = Math.max(1, Math.ceil(points.length / 8));
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[90px]" preserveAspectRatio="none">
        <defs>
          <linearGradient id="growGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"  stopColor="oklch(0.62 0.14 38)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="oklch(0.62 0.14 38)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <AnimatePresence mode="wait" initial={false}>
          <motion.g
            key={rangeKey}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <motion.path
              d={area}
              fill="url(#growGrad)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.15 }}
            />
            <motion.path
              d={path}
              fill="none"
              stroke="oklch(0.7 0.14 38)"
              strokeWidth="1.25"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.75, ease: [0.22, 0.61, 0.36, 1] }}
            />
            {xs.map((x, i) =>
              i % dotEvery === 0 ? (
                <motion.circle
                  key={i}
                  cx={x}
                  cy={yScale(ys[i])}
                  r="1.6"
                  fill="oklch(0.92 0.012 80)"
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25, delay: 0.4 + i * 0.01 }}
                />
              ) : null,
            )}
          </motion.g>
        </AnimatePresence>
      </svg>
      <div className="mt-1 flex justify-between label-tactical text-muted-foreground">
        <Swap value={`${rangeKey}-lo`}>{String(points[0]?.d ?? "")}</Swap>
        <Swap value={`${rangeKey}-hi`}>{String(points[points.length - 1]?.d ?? "")}</Swap>
      </div>
    </div>
  );
}

