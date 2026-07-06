import { lazy, Suspense, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Greeting } from "./Greeting";
import { ParallaxLayer } from "./ParallaxLayer";
import { Swap } from "./Animated";
import { api } from "../../lib/api";
import { useCognition, type CognitionMode } from "../../lib/cognition";

const Core = lazy(() =>
  import("./CognitionCore").then((m) => ({ default: m.CognitionCore })),
);

type Status = {
  ollama: { up: boolean; models: number };
  mcp: { up: boolean; servers: number };
};
type Stats = { tokens_today: number };
type Growth = { d: string; mb: number };

// Cinematic hero. Greeting on the left, cognition core on the right —
// the core is now wired to live telemetry: satellites = MCP servers,
// heart tempo = token throughput, delta = memory growth rate.
export function HeroStage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const { data: status } = useQuery({
    queryKey: ["status"],
    queryFn: () => api<Status>("/api/status"),
    refetchInterval: 6000,
  });
  const { data: stats } = useQuery({
    queryKey: ["stats-today"],
    queryFn: () => api<Stats>("/api/stats/today"),
    refetchInterval: 8000,
  });
  const { data: growth } = useQuery({
    queryKey: ["autonomy-growth"],
    queryFn: () => api<Growth[]>("/api/autonomy/memory-growth"),
    refetchInterval: 60_000,
  });

  const satellites = status?.mcp?.servers ?? 0;
  const alive = status?.ollama?.up ?? false;
  // Token throughput → heart tempo. ~184k tokens/day maps to ~1.2 Hz.
  const pulseHz = clamp(0.7 + (stats?.tokens_today ?? 0) / 250_000, 0.7, 2.2);
  const deltaLabel = formatDelta(growth ?? undefined);

  // Cognition state — drives the core's animation and its bottom-left label.
  // The backend pushes state via window.__zul_cognition.set(...); without
  // it the core sits in idle, which is the honest signal.
  const cog = useCognition();
  const cogLabel = alive ? formatCognition(cog.mode, cog.target) : "offline";

  return (
    <section className="relative min-h-[88vh] overflow-hidden">
      {/* Layer 1 — drifting glyphs / numeric chatter */}
      <ParallaxLayer speed={0.22} className="absolute inset-0 z-[1] pointer-events-none">
        <HeroGlyphs />
      </ParallaxLayer>

      {/* Layer 3 — the words */}
      <ParallaxLayer speed={0.45} className="relative z-10">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 pt-10 sm:pt-16 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-10 items-center">
            <div className="space-y-5">
              <div className="label-tactical text-rust">00 · overview</div>
              <Greeting />
              <div className="serif-display italic text-bone/70 text-2xl max-w-xl leading-snug">
                The ghost is awake. The shell is yours.
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-2">
                <JumpPill label="INTENT"  tone="rust"     target="section-intent" />
                <JumpPill label="NETWORK" tone="phosphor" target="section-network" />
                <JumpPill label="MEMORY"  tone="bone"     target="section-autonomy" />
                <JumpPill label="WIRE"    tone="iron"     target="section-inbox" />
              </div>

            </div>

            {/* Layer 4 — cognition core. Fixed square stage: the canvas,
                frame, and labels all share the same bounds at every viewport,
                so the core cannot float into the top half of its window. */}
            <div className="relative mx-auto mt-8 aspect-square w-full max-w-[min(78vw,360px)] sm:max-w-[390px] lg:mt-0 lg:max-w-[430px] xl:max-w-[480px]">
              <div className="absolute inset-0 hero-core-plate">
                {mounted && (
                  <Suspense fallback={null}>
                    <Core satellites={satellites} pulseHz={pulseHz} alive={alive} mode={cog.mode} />
                  </Suspense>
                )}
              </div>
              <CoreFrame
                alive={alive}
                deltaLabel={deltaLabel}
                cogLabel={cogLabel}
              />

            </div>
          </div>
        </div>
      </ParallaxLayer>

      {/* Bottom fade to next sections */}
      <div
        className="absolute inset-x-0 bottom-0 h-32 z-[2] pointer-events-none"
        style={{ background: "linear-gradient(to bottom, transparent, oklch(0.115 0.005 60) 95%)" }}
      />
    </section>
  );
}

function JumpPill({ label, tone, target }: { label: string; tone: "phosphor" | "rust" | "bone" | "iron"; target: string }) {
  const cls = tone === "phosphor" ? "text-phosphor border-phosphor/40 hover:border-phosphor hover:shadow-[0_0_18px_-4px_oklch(0.82_0.16_150/0.55)]" :
              tone === "rust"     ? "text-rust border-rust/40 hover:border-rust hover:shadow-[0_0_18px_-4px_oklch(0.62_0.14_38/0.55)]" :
              tone === "bone"     ? "text-bone border-bone/30 hover:border-bone hover:shadow-[0_0_18px_-4px_oklch(0.9_0.02_60/0.4)]" :
                                    "text-muted-foreground border-iron hover:text-bone hover:border-bone/60 hover:shadow-[0_0_14px_-4px_oklch(0.55_0.01_60/0.4)]";
  const onClick = () => {
    const el = document.getElementById(target);
    if (!el) return;
    const lenis = window.__lenis;
    if (lenis) lenis.scrollTo(el, { offset: -80, duration: 1.4 });
    else el.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group label-tactical px-2.5 py-1.5 border cursor-pointer relative transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current ${cls}`}
    >
      <span className="absolute -left-px top-0 bottom-0 w-px bg-current opacity-70 transition-opacity group-hover:opacity-100" />
      <span className="inline-flex items-center gap-1.5">
        {label}
        <span aria-hidden className="opacity-50 transition-transform duration-300 group-hover:translate-y-0.5 group-hover:opacity-100">↓</span>
      </span>
    </button>
  );
}


function CoreFrame({
  alive,
  deltaLabel,
  cogLabel,
}: {
  alive: boolean;
  deltaLabel: string;
  cogLabel: string;
}) {
  return (
    <>
      <div className="absolute top-3 left-3 label-tactical z-10">cognition · core</div>
      <div
        className={`absolute top-3 right-3 label-tactical z-10 ${
          alive ? "text-rust" : "text-muted-foreground"
        }`}
      >
        {alive ? "online" : "offline"}
      </div>
      {/* Remount on label change so the CSS keyframe replays. `key` on the
          inner span keeps the outer positioner stable. */}
      <div
        className="absolute bottom-3 left-3 label-tactical text-muted-foreground z-10 max-w-[60%] truncate"
        title={cogLabel}
      >
        <span key={cogLabel} className="cog-label-in inline-block">{cogLabel}</span>
      </div>

      <div className="absolute bottom-3 right-3 label-tactical text-muted-foreground z-10 tabular-nums">
        <Swap value={deltaLabel}>{deltaLabel}</Swap>
      </div>
      {/* tactical corner brackets */}
      {["tl", "tr", "bl", "br"].map((p) => (
        <span key={p} className={`absolute size-3 border-rust/70 ${
          p === "tl" ? "top-0 left-0 border-t border-l" :
          p === "tr" ? "top-0 right-0 border-t border-r" :
          p === "bl" ? "bottom-0 left-0 border-b border-l" :
                      "bottom-0 right-0 border-b border-r"
        }`} />
      ))}
    </>
  );
}

function HeroGlyphs() {
  const cols = 6;
  return (
    <div className="absolute inset-0">
      {Array.from({ length: cols }).map((_, i) => (
        <div
          key={i}
          className="absolute top-0 bottom-0 w-px"
          style={{
            left: `${(i + 1) * (100 / (cols + 1))}%`,
            background:
              "linear-gradient(to bottom, transparent, oklch(0.62 0.14 38 / 0.18), transparent)",
          }}
        />
      ))}
    </div>
  );
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

// Growth series is one point per day. Δ = today − yesterday, formatted as
// mb/day, kb/day when tiny, or gb/day when huge. Falls back to "—" if data
// hasn't loaded.
function formatDelta(growth: Growth[] | undefined): string {
  if (!growth || growth.length < 2) return "Δ —";
  const a = growth[growth.length - 2].mb;
  const b = growth[growth.length - 1].mb;
  const d = Math.max(0, b - a);
  if (d < 1) return `Δ ${(d * 1024).toFixed(0)} kb/day`;
  if (d >= 1024) return `Δ ${(d / 1024).toFixed(2)} gb/day`;
  return `Δ ${d.toFixed(2)} mb/day`;
}

// Renders the cognition state as a compact status string for the core's
// bottom-left corner. Kept short — the corner is narrow.
function formatCognition(mode: CognitionMode, target?: string): string {
  const verb =
    mode === "idle"        ? "waiting" :
    mode === "listening"   ? "listening" :
    mode === "thinking"    ? "thinking" :
    mode === "researching" ? "researching" :
    mode === "reading"     ? "reading" :
    mode === "editing"     ? "editing" :
    mode === "creating"    ? "creating" :
    mode === "deleting"    ? "deleting" :
    mode === "answering"   ? "answering" :
                             "speaking";
  if (!target) return verb;
  // Split off the `kind:` prefix (file: / note: / dir: / email: / web: / db:
  // / tool:) so we can basename-trim path-shaped nouns without mangling
  // human-readable ones like "note: eu vat rules".
  const m = target.match(/^(\w+):\s*(.*)$/);
  const kind = m?.[1];
  const rest = (m?.[2] ?? target).trim();
  const pathy = kind === "file" || kind === "dir" || kind === "note";
  const noun = pathy && /[\\/]/.test(rest) ? rest.replace(/^.*[\\/]/, "") : rest;
  return kind ? `${verb} ${kind}: ${noun}` : `${verb} ${noun}`;
}

