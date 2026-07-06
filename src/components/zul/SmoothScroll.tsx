import { useEffect } from "react";
import Lenis from "lenis";

// Page-wide inertia scrolling. Mounts once at the shell level.
// Exposes the lenis instance on window for any ScrollReveal hooks
// that want to read the latest scroll position synchronously.
declare global {
  interface Window { __lenis?: Lenis }
}

export function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.2,
    });
    window.__lenis = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      window.__lenis = undefined;
    };
  }, []);
  return null;
}
