import { useEffect, useState } from "react";

// Ghost in the Shell "dive" overlay: corner reticles, vignette, live depth readout.
// Depth reflects real camera distance to the sphere — closer = deeper.

function Corners() {
  const cls = "absolute w-6 h-6 border-rust/60";
  return (
    <>
      <div className={`${cls} top-2 left-2 border-t border-l`} />
      <div className={`${cls} top-2 right-2 border-t border-r`} />
      <div className={`${cls} bottom-2 left-2 border-b border-l`} />
      <div className={`${cls} bottom-2 right-2 border-b border-r`} />
    </>
  );
}

function DepthReadout() {
  const [depth, setDepth] = useState(0);
  useEffect(() => {
    let raf = 0;
    let pending: number | null = null;
    const onDepth = (e: Event) => {
      pending = (e as CustomEvent<number>).detail;
      if (!raf) {
        raf = window.requestAnimationFrame(() => {
          raf = 0;
          if (pending !== null) setDepth(pending);
        });
      }
    };
    window.addEventListener("zul:dive-depth", onDepth as EventListener);
    return () => {
      window.removeEventListener("zul:dive-depth", onDepth as EventListener);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div className="absolute bottom-3 right-4 z-10 label-tactical text-muted-foreground tabular-nums">
      depth {String(depth).padStart(4, "0")}
    </div>
  );
}

export function DiveHUD() {
  return (
    <div className="absolute inset-0 pointer-events-none">
      <Corners />
      <DepthReadout />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)",
        }}
      />
    </div>
  );
}
