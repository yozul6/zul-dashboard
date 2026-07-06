import { useEffect, useRef, type ReactNode, type CSSProperties } from "react";

// Parallax layer driven by scrollY. `speed` is the multiplier:
//   1.0 = locked to scroll, 0.0 = doesn't move,
//   0.4 = drifts slower than the page (feels far away),
//   1.3 = moves faster (feels close).
// Use small values (0.05–0.25) for hero depth layers.
type Props = {
  children: ReactNode;
  speed?: number;          // px-per-scrolled-px offset
  rotate?: number;         // degrees per 1000px scrolled
  scale?: number;          // scale-per-1000px scrolled (e.g. -0.05)
  className?: string;
  style?: CSSProperties;
  disableOnMobile?: boolean; // freeze transform below the lg breakpoint
};

export function ParallaxLayer({
  children, speed = 0.15, rotate = 0, scale = 0, className = "", style,
  disableOnMobile = false,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef<number>(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    start.current = rect.top + window.scrollY;

    let raf = 0;
    const update = () => {
      if (disableOnMobile && window.innerWidth < 1024) {
        el.style.transform = "";
        raf = 0;
        return;
      }
      const y = window.scrollY;
      const d = y - start.current;
      const tY = -d * speed;
      const r = (d / 1000) * rotate;
      const s = 1 + (d / 1000) * scale;
      el.style.transform = `translate3d(0, ${tY.toFixed(2)}px, 0) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`;
      raf = 0;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [speed, rotate, scale, disableOnMobile]);

  return (
    <div
      ref={ref}
      className={className}
      style={{ willChange: "transform", ...style }}
    >
      {children}
    </div>
  );
}
