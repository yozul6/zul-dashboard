import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { geoPath, geoEquirectangular } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import land110m from "world-atlas/land-110m.json";
import { api } from "../../lib/api";
import { Swap } from "./Animated";

type Conn = {
  host: string;
  location: string;
  lat: number;
  lng: number;
  status: "active" | "idle";
  requests_1m: number;
  last_ms: number;
};

type Flow = { to: string; timestamp: string; type: string; bytes: number };

type Payload = {
  origin: { label: string; lat: number; lng: number };
  connections: Conn[];
  recent_flows: Flow[];
};

const W = 1000;
const H = 500;

// Equirectangular so [lng,lat] maps linearly to [x,y]. Match d3's projection
// so our host coordinates and the land paths share the same frame.
const projection = geoEquirectangular()
  .scale(W / (2 * Math.PI))
  .translate([W / 2, H / 2]);

const pather = geoPath(projection);

// Real coastlines from world-atlas (110m — ~100KB, plenty of shape at this size).
const land: Feature<Geometry> = feature(
  land110m as unknown as Topology,
  (land110m as unknown as Topology).objects.land,
) as unknown as Feature<Geometry>;
const LAND_PATH = pather(land as unknown as FeatureCollection) ?? "";

const project = (lat: number, lng: number) => {
  const p = projection([lng, lat]);
  return { x: p ? p[0] : 0, y: p ? p[1] : 0 };
};

// Great-circle-flavored bezier: control point perpendicular to the chord,
// always bowing toward the pole nearest the midpoint so arcs feel geodesic.
const arcPath = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 1;
  const px = -dy / d;
  const py = dx / d;
  const bow = Math.min(d * 0.28, 130);
  const dir = my < H / 2 ? 1 : -1; // bow away from equator toward top for our set
  const cx = mx + px * bow * dir;
  const cy = my + py * bow * dir - Math.abs(bow) * 0.35;
  return `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
};

// Per-host label placement so the five real destinations never collide.
const LABEL_HINTS: Record<string, { dx: number; dy: number; anchor: "start" | "end" | "middle" }> = {
  "api.moonshot.cn":  { dx:  10, dy:  4,  anchor: "start"  },
  "api.telegram.org": { dx:   0, dy: -14, anchor: "middle" },
  "api.github.com":   { dx: -10, dy:  4,  anchor: "end"    },
  "openrouter.ai":    { dx:  10, dy: 16,  anchor: "start"  },
  "imap.gmail.com":   { dx: -10, dy: -10, anchor: "end"    },
};

export function NetworkMap() {
  const { data } = useQuery({
    queryKey: ["network-connections"],
    queryFn: () => api<Payload>("/api/network/connections"),
    refetchInterval: 4000,
  });

  const origin = data?.origin ?? { label: "self", lat: 47.4, lng: 8.5 };
  const conns = data?.connections ?? [];

  const originP = useMemo(() => project(origin.lat, origin.lng), [origin.lat, origin.lng]);

  const activeCount = conns.filter((c) => c.status === "active").length;
  const totalReq = conns.reduce((s, c) => s + c.requests_1m, 0);

  return (
    <div className="relative h-full w-full">
      {/* HUD chrome sits above the map inside its own tinted plate so it never
          fights the geography for legibility. */}
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between px-3 py-1.5 bg-background/75 backdrop-blur-sm border border-border">
        <span className="label-tactical">network monitor</span>
        <span className="label-tactical text-rust">
          <Swap value={`${activeCount}/${conns.length}`}>{activeCount}/{conns.length}</Swap> online
        </span>
      </div>
      <div className="absolute bottom-3 left-3 z-10 px-3 py-1.5 bg-background/75 backdrop-blur-sm border border-border">
        <span className="label-tactical text-muted-foreground">
          <Swap value={totalReq}>{totalReq}</Swap> req/min · <Swap value={conns.length}>{conns.length}</Swap> egress hosts
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full"
        aria-label="egress network map"
      >
        <defs>
          <radialGradient id="nm-origin" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--rust)" stopOpacity="0.9" />
            <stop offset="100%" stopColor="var(--rust)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="nm-arc-active" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%"   stopColor="var(--rust)" stopOpacity="0.2" />
            <stop offset="55%"  stopColor="var(--rust)" stopOpacity="0.95" />
            <stop offset="100%" stopColor="var(--bone)" stopOpacity="1" />
          </linearGradient>
          <pattern id="nm-land-dots" x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.9" fill="var(--bone)" opacity="0.55" />
          </pattern>
          {/* Clip the dot pattern to the coastlines — gives us a real-shape
              stippled landmass without shipping a rasterized map. */}
          <clipPath id="nm-land-clip">
            <path d={LAND_PATH} />
          </clipPath>
        </defs>

        {/* graticule — quiet grid, not competing with the coastlines */}
        <g stroke="var(--border-strong)" strokeOpacity="0.18" strokeWidth="0.5">
          {Array.from({ length: 11 }).map((_, i) => {
            const y = (i / 10) * H;
            return <line key={`h${i}`} x1={0} y1={y} x2={W} y2={y} />;
          })}
          {Array.from({ length: 13 }).map((_, i) => {
            const x = (i / 12) * W;
            return <line key={`v${i}`} x1={x} y1={0} x2={x} y2={H} />;
          })}
        </g>

        {/* land — stippled fill plus a rust-tinted coastline */}
        <g>
          <rect
            x={0} y={0} width={W} height={H}
            fill="url(#nm-land-dots)"
            clipPath="url(#nm-land-clip)"
          />
          <path
            d={LAND_PATH}
            fill="none"
            stroke="var(--rust)"
            strokeOpacity="0.35"
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
        </g>

        {/* arcs — dashed stroke that draws itself over and over, giving the
            flow a real direction of travel instead of a static line. */}
        <g fill="none">
          {conns.map((c) => {
            const dest = project(c.lat, c.lng);
            const d = arcPath(originP, dest);
            const active = c.status === "active";
            const width = active ? 1.6 + Math.min(c.requests_1m, 6) * 0.3 : 0.7;
            const opacity = active ? 0.7 + Math.min(c.requests_1m, 6) * 0.045 : 0.22;
            // Faster arcs when the host is busier; each arc gets a small phase
            // offset from its coord hash so they don't all pulse in lockstep.
            const phase = ((c.lat * 13 + c.lng * 7) % 3.14).toFixed(2);
            const flowDur = Math.max(1.4, 3.2 - c.requests_1m * 0.22);
            return (
              <g key={c.host}>
                {/* faint base line so the route stays readable when idle */}
                <path
                  d={d}
                  stroke="var(--iron)"
                  strokeOpacity={active ? 0.35 : 0.22}
                  strokeWidth={active ? 1 : 0.7}
                />
                {active && (
                  <>
                    {/* streaming dashed stroke — the "current" moving along the wire */}
                    <path
                      d={d}
                      stroke="url(#nm-arc-active)"
                      strokeWidth={width}
                      strokeLinecap="round"
                      strokeDasharray="18 22"
                      opacity={opacity}
                    >
                      <animate
                        attributeName="stroke-dashoffset"
                        from="120" to="0"
                        dur={`${flowDur}s`}
                        repeatCount="indefinite"
                        begin={`-${phase}s`}
                      />
                    </path>
                    {/* two staggered pulses so travel reads continuous, not one-shot */}
                    {[0, flowDur / 2].map((delay, i) => (
                      <circle key={i} r={3} fill="var(--bone)">
                        <animateMotion
                          dur={`${flowDur}s`}
                          repeatCount="indefinite"
                          path={d}
                          begin={`-${delay}s`}
                          rotate="auto"
                        />
                        <animate
                          attributeName="opacity"
                          values="0;1;1;0"
                          keyTimes="0;0.12;0.88;1"
                          dur={`${flowDur}s`}
                          repeatCount="indefinite"
                          begin={`-${delay}s`}
                        />
                      </circle>
                    ))}
                  </>
                )}
              </g>
            );
          })}
        </g>

        {/* destination nodes */}
        <g>
          {conns.map((c) => {
            const p = project(c.lat, c.lng);
            const active = c.status === "active";
            const hint = LABEL_HINTS[c.host] ?? { dx: 8, dy: -8, anchor: "start" as const };
            return (
              <g key={c.host + "-node"}>
                {active && (
                  <circle cx={p.x} cy={p.y} r={5}
                    fill="none" stroke="var(--rust)" strokeWidth="1.2">
                    <animate attributeName="r" values="5;18;5" dur="2.6s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.9;0;0.9" dur="2.6s" repeatCount="indefinite" />
                  </circle>
                )}
                <circle cx={p.x} cy={p.y} r={3.4}
                  fill={active ? "var(--bone)" : "var(--iron)"}
                  stroke={active ? "var(--rust)" : "var(--border-strong)"}
                  strokeWidth={1} />
                <text x={p.x + hint.dx} y={p.y + hint.dy}
                  fill={active ? "var(--bone)" : "var(--muted-foreground)"}
                  fontSize="12"
                  fontFamily="ui-monospace, monospace"
                  textAnchor={hint.anchor}
                  style={{ letterSpacing: "0.09em", textTransform: "uppercase", paintOrder: "stroke" }}
                  stroke="var(--background)"
                  strokeWidth="3"
                  strokeOpacity="0.85"
                  strokeLinejoin="round">
                  {c.location}
                </text>
              </g>
            );
          })}
        </g>

        {/* origin (you) */}
        <g>
          <circle cx={originP.x} cy={originP.y} r={26} fill="url(#nm-origin)" />
          <circle cx={originP.x} cy={originP.y} r={6.5}
            fill="none" stroke="var(--bone)" strokeWidth="1" opacity="0.85">
            <animate attributeName="r" values="6.5;13;6.5" dur="3.2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.85;0;0.85" dur="3.2s" repeatCount="indefinite" />
          </circle>
          <circle cx={originP.x} cy={originP.y} r={4} fill="var(--bone)" />
          <text x={originP.x + 10} y={originP.y - 10}
            fill="var(--bone)" fontSize="12"
            fontFamily="ui-monospace, monospace"
            style={{ letterSpacing: "0.12em", textTransform: "uppercase", paintOrder: "stroke" }}
            stroke="var(--background)"
            strokeWidth="3"
            strokeOpacity="0.9"
            strokeLinejoin="round">
            self
          </text>
        </g>
      </svg>
    </div>
  );
}
