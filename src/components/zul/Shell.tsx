import { Link, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Mic, MicOff } from "lucide-react";
import { ParticleField } from "./ParticleField";
import { DriftLine } from "./DriftLine";
import { Clock } from "./Clock";
import { NeuralLatticeClient } from "./NeuralLatticeClient";
import { DataTicker } from "./DataTicker";
import { SmoothScroll } from "./SmoothScroll";
import { Toaster } from "./Toaster";
import { ConnectivityBanner } from "./ConnectivityBanner";
import { resolveIdentity, type Identity } from "../../lib/identity";
import { useConnectivity } from "../../lib/connectivity";
import { useVoice } from "../../lib/voice";
import { toast } from "../../lib/toast";


const NAV = [
  { to: "/", label: "Overview", code: "00" },
  { to: "/chat", label: "Interface", code: "01" },
  { to: "/vault", label: "Vault", code: "02" },
  { to: "/metrics", label: "Metrics", code: "03" },
  { to: "/system", label: "System", code: "04" },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const showLattice = !pathname.startsWith("/vault");
  return (
    <div className="relative min-h-screen flex flex-col alive-bg">
      <SmoothScroll />
      <div className="machine-grid" aria-hidden />
      {showLattice && <NeuralLatticeClient />}
      <div className="machine-scan" aria-hidden />
      <div className="machine-vignette" aria-hidden />
      <ParticleField />
      <DriftLine />
      <Header pathname={pathname} />
      <ConnectivityBanner />
      <main key={pathname} className="relative z-10 flex-1 route-enter">{children}</main>
      <DataTicker />
      <Footer />
      <Toaster />
    </div>
  );
}

function Header({ pathname }: { pathname: string }) {
  const online = useConnectivity();
  return (
    <header className="relative z-20 border-b border-border bg-background/60 backdrop-blur-sm">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 h-14 flex items-center gap-4 sm:gap-8">
        <Link to="/" className="flex items-center gap-3 group shrink-0">
          <Sigil />
          <div className="leading-none">
            <div className="serif-display text-xl tracking-tight">ZUL</div>
            <div className="label-tactical mt-0.5">sovereign</div>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:ml-4 min-w-0 flex-1 overflow-x-auto no-scrollbar">
          {NAV.map((item) => {
            const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`group relative shrink-0 px-2 sm:px-3 py-2 label-tactical transition-colors ${
                  active ? "text-bone" : "text-muted-foreground hover:text-bone"
                }`}
              >
                <span className="text-rust/70 mr-1 sm:mr-2">{item.code}</span>
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-px h-px bg-rust" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto hidden md:flex items-center gap-4 sm:gap-6 shrink-0">
          <VoiceToggle />
          <Clock />
          <div className="flex items-center gap-2 label-tactical">
            <span className="relative inline-flex">
              <span className={`block size-1.5 rounded-full ${online ? "bg-phosphor breathe text-phosphor" : "bg-rust text-rust"}`} />
              {online && <span className="sonar-ring text-phosphor" />}
            </span>
            <span className={online ? "text-bone" : "text-rust"}>{online ? "LIVE" : "OFFLINE"}</span>
          </div>
        </div>

      </div>
    </header>
  );
}

function Footer() {
  const { data } = useQuery<Identity>({
    queryKey: ["system-identity"],
    queryFn: () => resolveIdentity(),
    staleTime: 5 * 60 * 1000,
  });

  const coord = data
    ? `${Math.abs(data.lat).toFixed(2)}°${data.lat >= 0 ? "N" : "S"}  ${Math.abs(data.lng).toFixed(2)}°${data.lng >= 0 ? "E" : "W"}`
    : null;

  const sourceLabel =
    data?.source === "geoip" ? "geoip"
    : data?.source === "override" ? "pinned"
    : data?.source === "fallback" ? "default"
    : "—";

  return (
    <footer className="relative z-10 border-t border-border bg-background/60">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 min-h-8 py-1.5 sm:py-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 label-tactical text-muted-foreground">
        {data ? (
          <>
            <span className="flex items-center gap-2 sm:gap-2.5 min-w-0" title={`${data.city}${data.region ? ", " + data.region : ""} · resolved via ${sourceLabel}`}>
              <span className="relative inline-flex shrink-0">
                <span className="block size-1 rounded-full bg-rust/80 breathe" />
                <span className="sonar-ring text-rust" />
              </span>
              <span className="text-bone truncate">{data.city}</span>
              {data.region && <span className="text-rust/50 hidden sm:inline">{data.region}</span>}
              <span className="text-rust/40 hidden sm:inline">/</span>
              <span className="tabular-nums tracking-wider hidden sm:inline">{coord}</span>
              <span className="text-rust/40 hidden md:inline">·</span>
              <span className="opacity-70 hidden md:inline">{sourceLabel}</span>
            </span>
            <span className="flex items-center gap-2 shrink-0">
              <span className="text-bone">v{data.version}</span>
              <span className="text-rust/40">·</span>
              <span>{data.scope}</span>
            </span>
          </>
        ) : (
          <span className="mx-auto opacity-50">— locating —</span>
        )}
      </div>
    </footer>
  );
}

function VoiceToggle() {
  // Dual-purpose control: renders the current voice-channel state AND flips
  // it. Zul reads the same flag on the backend (GET /api/system/voice) so he
  // knows whether TTS/STT are online before acting. Placeholder — replace
  // the `voice` store's PUT with a real WebSocket ack once wired.
  const { enabled, set } = useVoice();
  const [busy, setBusy] = useState(false);
  const click = async () => {
    if (busy) return;
    setBusy(true);
    const next = !enabled;
    try {
      await set(next);
      toast(`voice · ${next ? "online" : "muted"}`, next ? "ok" : "warn");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      type="button"
      onClick={click}
      disabled={busy}
      aria-pressed={enabled}
      title={enabled ? "voice online · click to mute" : "voice muted · click to bring online"}
      className={`label-tactical inline-flex items-center gap-1.5 border px-2 py-1 transition-all duration-300 hover:-translate-y-px active:translate-y-0 ${
        enabled
          ? "border-phosphor text-phosphor bg-phosphor/10 shadow-[0_0_10px_rgba(120,255,180,0.15)]"
          : "border-iron text-muted-foreground hover:text-bone hover:border-rust"
      }`}
    >
      <span key={`voice-${enabled}`} className="inline-flex items-center gap-1.5 content-in">
        {enabled ? <Mic size={12} aria-hidden /> : <MicOff size={12} aria-hidden />}
        {enabled ? "voice on" : "voice off"}
      </span>
    </button>
  );
}

function Sigil() {

  return (
    <svg width="28" height="28" viewBox="0 0 28 28" className="text-rust">
      <g fill="none" stroke="currentColor" strokeWidth="1">
        <circle cx="14" cy="14" r="12" />
        <circle cx="14" cy="14" r="7" opacity="0.6" />
        <path d="M14 2 L14 26 M2 14 L26 14" opacity="0.4" />
        <path d="M14 7 L19 14 L14 21 L9 14 Z" className="fill-rust/30" />
      </g>
    </svg>
  );
}
