import { lazy, Suspense, useEffect, useState } from "react";

// Client-only wrapper for the three.js sphere. Avoids SSR window errors.
const Sphere = lazy(() => import("./KnowledgeSphere").then((m) => ({ default: m.KnowledgeSphere })));

export function KnowledgeSphereClient() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) {
    return (
      <div className="absolute inset-0 flex items-center justify-center text-muted-foreground label-tactical">
        <span className="animate-pulse">cyberbrain · booting…</span>
      </div>
    );
  }
  return (
    <Suspense fallback={
      <div className="absolute inset-0 flex items-center justify-center text-muted-foreground label-tactical">
        <span className="animate-pulse">cyberbrain · establishing dive link…</span>
      </div>
    }>
      <Sphere />
    </Suspense>
  );
}
