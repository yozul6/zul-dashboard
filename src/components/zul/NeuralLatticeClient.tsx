import { lazy, Suspense, useEffect, useState } from "react";

const Lattice = lazy(() =>
  import("./NeuralLattice").then((m) => ({ default: m.NeuralLattice })),
);

// Persistent ambient 3D backdrop. Fixed full-viewport, behind UI.
// Lazy + client-only — never SSR-touches three.
export function NeuralLatticeClient() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // Defer one frame so first paint is the UI, not the canvas.
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);
  if (!mounted) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0"
      style={{
        opacity: 0.55,
        maskImage:
          "radial-gradient(ellipse 80% 70% at 50% 50%, #000 55%, transparent 100%)",
        WebkitMaskImage:
          "radial-gradient(ellipse 80% 70% at 50% 50%, #000 55%, transparent 100%)",
      }}
    >
      <Suspense fallback={null}>
        <Lattice />
      </Suspense>
    </div>
  );
}
