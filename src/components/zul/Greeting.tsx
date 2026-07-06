import { useEffect, useState } from "react";
import { pickGreeting } from "../../lib/greetings";

// Types itself out with irregular speed. Occasional brief glitch.
export function Greeting() {
  const [phrase, setPhrase] = useState<string>("");
  const [shown, setShown] = useState<string>("");
  const [glitch, setGlitch] = useState(false);

  // pick on mount (client-only so SSR matches)
  useEffect(() => { setPhrase(pickGreeting()); }, []);

  // type out with irregular delays
  useEffect(() => {
    if (!phrase) return;
    setShown("");
    let i = 0;
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      i += 1;
      setShown(phrase.slice(0, i));
      if (i < phrase.length) {
        const base = 38;
        const jitter = Math.random() * 90;
        const pause = phrase[i - 1] === "." || phrase[i - 1] === "?" ? 280 : 0;
        setTimeout(tick, base + jitter + pause);
      }
    };
    const start = setTimeout(tick, 350);
    return () => { cancelled = true; clearTimeout(start); };
  }, [phrase]);

  // rare glitches
  useEffect(() => {
    let alive = true;
    let outer: ReturnType<typeof setTimeout> | null = null;
    let inner: ReturnType<typeof setTimeout> | null = null;
    const loop = () => {
      const delay = 8000 + Math.random() * 7000;
      outer = setTimeout(() => {
        if (!alive) return;
        if (Math.random() < 0.15) {
          setGlitch(true);
          inner = setTimeout(() => {
            if (!alive) return;
            setGlitch(false);
            // ~half of the glitches also swap the phrase — like the AI's
            // stream-of-consciousness re-catching itself on a new thought.
            if (Math.random() < 0.5) setPhrase(pickGreeting());
          }, 360);
        }
        loop();
      }, delay);
    };
    loop();
    return () => {
      alive = false;
      if (outer) clearTimeout(outer);
      if (inner) clearTimeout(inner);
    };
  }, []);

  return (
    <h1 className={`serif-display text-5xl md:text-7xl text-bone min-h-[1.2em] ${glitch ? "glitching" : ""}`}>
      <span>{shown}</span>
      <span className="caret text-rust">▍</span>
    </h1>
  );
}
