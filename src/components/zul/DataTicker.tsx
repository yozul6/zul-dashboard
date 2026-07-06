import { useEffect, useRef, useState } from "react";

// A live hex/token stream that scrolls along the bottom of the viewport.
// Pure visual — gives the dashboard a constant "thinking" pulse.
// Renders nothing on SSR to avoid hydration mismatches (Math.random).

const GLYPHS = "0123456789ABCDEF·∴⟁⊹⌬◊▮▯░▒▓";

function chunk(): string {
  const len = 6 + Math.floor(Math.random() * 14);
  let s = "";
  for (let i = 0; i < len; i++) s += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
  return s;
}

export function DataTicker() {
  const [mounted, setMounted] = useState(false);
  const [, setSeed] = useState(0);
  const tokens = useRef<string[] | null>(null);

  useEffect(() => {
    tokens.current = Array.from({ length: 48 }, () => chunk());
    setMounted(true);
    const id = setInterval(() => {
      const t = tokens.current;
      if (!t) return;
      for (let i = 0; i < 6; i++) {
        t[Math.floor(Math.random() * t.length)] = chunk();
      }
      setSeed((s) => (s + 1) % 1_000_000);
    }, 220);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      aria-hidden
      className="relative z-10 border-t border-border bg-background/80 backdrop-blur-sm overflow-hidden"
    >
      <div className="ticker-track py-1.5 whitespace-nowrap font-mono text-[11px] text-rust/60 min-h-[22px]">
        {mounted && tokens.current
          ? (
            <>
              {tokens.current.map((t, i) => (
                <span key={i} className="mx-3">
                  <span className="text-muted-foreground/60 mr-1">›</span>
                  {t}
                </span>
              ))}
              {tokens.current.map((t, i) => (
                <span key={`b-${i}`} className="mx-3">
                  <span className="text-muted-foreground/60 mr-1">›</span>
                  {t}
                </span>
              ))}
            </>
          )
          : null}
      </div>
    </div>
  );
}
