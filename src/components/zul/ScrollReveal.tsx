import { useEffect, useRef, type ReactNode, type CSSProperties } from "react";

// IntersectionObserver-driven reveal: opacity + translateY + scale + blur.
// Cheap, GPU-friendly, doesn't fight smooth-scroll. Re-arms when the
// section leaves the viewport so the choreography replays on scroll-back.
type Props = {
  children: ReactNode;
  delay?: number;          // ms
  y?: number;              // px translate from
  scale?: number;          // start scale
  blur?: number;           // start blur px
  duration?: number;       // ms
  once?: boolean;
  className?: string;
  as?: keyof React.JSX.IntrinsicElements;
  style?: CSSProperties;
};

export function ScrollReveal({
  children,
  delay = 0,
  y = 32,
  scale = 0.985,
  blur = 6,
  duration = 900,
  once = false,
  className = "",
  as: Tag = "div",
  style,
}: Props) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            el.style.transitionDelay = `${delay}ms`;
            el.style.opacity = "1";
            el.style.transform = "translate3d(0,0,0) scale(1)";
            el.style.filter = "blur(0px)";
            if (once) obs.unobserve(el);
          } else if (!once) {
            el.style.transitionDelay = "0ms";
            el.style.opacity = "0";
            el.style.transform = `translate3d(0,${y}px,0) scale(${scale})`;
            el.style.filter = `blur(${blur}px)`;
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [delay, y, scale, blur, once]);

  const baseStyle: CSSProperties = {
    opacity: 0,
    transform: `translate3d(0,${y}px,0) scale(${scale})`,
    filter: `blur(${blur}px)`,
    transition: `opacity ${duration}ms cubic-bezier(.2,.7,.2,1), transform ${duration}ms cubic-bezier(.2,.7,.2,1), filter ${duration}ms cubic-bezier(.2,.7,.2,1)`,
    willChange: "opacity, transform, filter",
    ...style,
  };

  // @ts-expect-error — dynamic tag
  return <Tag ref={ref as never} className={className} style={baseStyle}>{children}</Tag>;
}
