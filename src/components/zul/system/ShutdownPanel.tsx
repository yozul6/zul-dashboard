import { useState } from "react";
import { AlertTriangle, Power } from "lucide-react";
import { api } from "../../../lib/api";
import { toast } from "../../../lib/toast";

type Target = { id: string; label: string; desc: string };
const TARGETS: Target[] = [
  { id: "ollama", label: "Ollama runtime", desc: "Unload models · stop daemon" },
  { id: "mcp", label: "MCP servers", desc: "Terminate every spawned tool process" },
  { id: "telegram", label: "Telegram bot", desc: "Stop the bot loop · drop the webhook" },
  { id: "voice", label: "Voice", desc: "Silence TTS · fall back to text-only" },
];

const afterConfirmPaint = () => new Promise<void>((resolve) => {
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
});

export function ShutdownPanel() {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  const [selected, setSelected] = useState<Record<string, boolean>>({
    ollama: true, mcp: true, telegram: true, voice: true,
  });

  const toggle = (id: string) => setSelected((s) => ({ ...s, [id]: !s[id] }));

  const labelFor = (id: string) => TARGETS.find((t) => t.id === id)?.label ?? id;

  const fire = async () => {
    const ids = Object.entries(selected).filter(([, v]) => v).map(([k]) => k);
    if (!ids.length) return;
    if (!window.confirm(`Shut down: ${ids.map(labelFor).join(", ")}?\nThis halts the machine.`)) return;
    // Treat the cover as consumed the moment the operator confirms. Keeping
    // `armed` true while the mock resolves was the visual culprit: the arm
    // cover could stay painted as armed after SHUTDOWN, especially on fast
    // responses and after the blocking confirm() modal released focus.
    setArmed(false);
    setBusy(true);
    await afterConfirmPaint();
    try {
      const res = await api<{ ok: boolean; status: string }>("/api/system/shutdown", { method: "POST", body: JSON.stringify({ targets: ids }) });
      if (res && (res as { ok?: boolean }).ok) {
        ids.forEach((id) => toast(`${labelFor(id).toLowerCase()} · shut down`, "err"));
      } else {
        toast("shutdown · offline", "err");
      }
    } finally {
      // Match the Actions panel pattern: hold the busy state briefly so the
      // button doesn't snap through multiple states in the same paint cycle.
      window.setTimeout(() => setBusy(false), 320);
      setLast(new Date().toISOString().slice(11, 19));
    }
  };

  return (
    <div className="panel panel-corners">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <span className="label-tactical text-blood flex items-center gap-2">
          <AlertTriangle size={16} strokeWidth={2} aria-hidden />
          shutdown · halt the machine
        </span>
        {last && <span className="label-tactical text-muted-foreground">last signal · {last}</span>}
      </header>

      <div className="divide-y divide-border/60">
        {TARGETS.map((t) => {
          const on = !!selected[t.id];
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(t.id)}
              className={`relative w-full text-left flex items-center gap-4 px-4 py-3 transition-colors overflow-hidden ${
                on ? "bg-blood/[0.07] hover:bg-blood/10" : "hover:bg-surface-2/40"
              }`}
            >

              <span
                aria-hidden
                className={`block size-2 rounded-full transition-colors ${
                  on ? "bg-blood shadow-[0_0_10px_var(--blood)]" : "bg-iron"
                }`}
              />
              <div className="flex-1">
                <div className={`serif-display text-lg ${on ? "text-bone" : "text-muted-foreground"}`}>{t.label}</div>
                <div className="label-tactical">{t.desc}</div>
              </div>
              <span className={`label-tactical ${on ? "text-blood" : "text-muted-foreground"}`}>
                {on ? "● target" : "○ skip"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="px-4 py-4 border-t border-border flex items-center justify-between gap-4">
        <div className="label-tactical text-muted-foreground">
          <span key={`hint-${busy ? "busy" : armed ? "armed" : "idle"}`} className="inline-block content-in">
            {busy
              ? "sending SIGTERM cascade…"
              : armed
                ? "confirm to send SIGTERM cascade"
                : "two-step. flip the cover, then push."}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setArmed((a) => !a)}
            disabled={busy}
            style={{ minWidth: 92 }}
            className={`label-tactical px-3 py-2 border transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed hover:-translate-y-px active:translate-y-0 text-center ${
              armed ? "border-blood text-blood bg-blood/10" : "border-iron text-muted-foreground hover:text-bone hover:border-rust"
            }`}
          >
            <span key={`arm-${armed}-${busy ? "busy" : "idle"}`} className="inline-block content-in tabular-nums">
              {armed ? "● armed" : "○ arm"}
            </span>
          </button>

          <button
            disabled={!armed || busy}
            onClick={fire}
            className={`label-tactical px-4 py-2 border border-blood text-blood transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-2 ${busy ? "bg-blood/20 animate-pulse" : "hover:bg-blood/15 hover:-translate-y-px active:translate-y-0"}`}
          >
            <Power size={14} strokeWidth={2.25} aria-hidden />
            <span key={`fire-${busy}`} className="inline-block content-in">
              {busy ? "shutting down…" : "SHUTDOWN"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
