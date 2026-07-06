import { useEffect, useState } from "react";
import { api } from "../../../lib/api";
import { toast } from "../../../lib/toast";

type Scope = "WORKSPACE" | "UNRESTRICTED";

export function ScopeToggle() {
  const [scope, setScope] = useState<Scope>("WORKSPACE");
  // "loading" until first GET resolves; "ready" if backend answered;
  // "unreachable" if it didn't. The button is only interactive when ready —
  // otherwise flipping would lie to the user (state changes locally, backend
  // never hears about it).
  const [status, setStatus] = useState<"loading" | "ready" | "unreachable">("loading");
  // Monotonic bump so React always remounts the inner block on every flip,
  // even if the CSS animation happens to already be running. Without this,
  // an in-flight animation can swallow the next state change and it looks
  // like one direction "doesn't animate".
  const [bump, setBump] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      const res = await api<{ scope: Scope }>("/api/system/scope");
      if (!alive) return;
      if (res?.scope === "UNRESTRICTED" || res?.scope === "WORKSPACE") {
        setScope(res.scope);
        setStatus("ready");
      } else {
        setStatus("unreachable");
      }
    })();
    return () => { alive = false; };
  }, []);

  const flip = async () => {
    if (status !== "ready") return;
    const prev = scope;
    const next: Scope = scope === "WORKSPACE" ? "UNRESTRICTED" : "WORKSPACE";
    if (next === "UNRESTRICTED" && !window.confirm("Disengage workspace boundary. ZUL will access the entire filesystem. Proceed?")) return;
    // Wait for the browser to fully dismiss the confirm() modal and repaint
    // before we mutate state. Otherwise the flip animation queues while the
    // modal is still tearing down and the user sees no motion.
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
    setScope(next);
    setBump((b) => b + 1);
    const res = await api<{ scope: Scope }>("/api/system/scope", { method: "PUT", body: JSON.stringify({ scope: next }) });
    if (!res || (res.scope !== "WORKSPACE" && res.scope !== "UNRESTRICTED")) {
      // Backend refused or unreachable — roll back and mark the control cold.
      setScope(prev);
      setBump((b) => b + 1);
      setStatus("unreachable");
      toast("scope unchanged · backend unreachable", "err");
    }
  };

  const danger = scope === "UNRESTRICTED";

  return (
    <button
      onClick={flip}
      disabled={status !== "ready"}
      className={`w-full px-4 py-3 text-left transition-all duration-500 disabled:cursor-not-allowed ${
        danger ? "bg-blood/10 hover:bg-blood/20" : "bg-surface hover:bg-surface-2"
      }`}
    >
      <div key={`scope-${scope}-${bump}`} className="scope-flip">
        <div className="flex items-center justify-between">
          <span className={`label-tactical ${danger ? "text-blood" : "text-phosphor"}`}>
            {danger ? "● UNRESTRICTED" : "● WORKSPACE"}
          </span>
          <span className="label-tactical text-muted-foreground">
            {status === "loading" ? "…" : status === "unreachable" ? "offline" : "flip"}
          </span>
        </div>
        <div className={`serif-display text-base mt-1.5 italic ${danger ? "text-blood" : "text-bone/80"}`}>
          {status === "unreachable"
            ? "Backend unreachable. Scope is read-only."
            : danger ? "Safety off. Full filesystem." : "Sealed to ~/zul/."}
        </div>
      </div>
    </button>
  );
}

