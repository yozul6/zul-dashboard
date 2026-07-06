import { useState } from "react";
import { api } from "../../../lib/api";
import { toast } from "../../../lib/toast";

type Action = {
  id: string;
  label: string;
  short: string;         // used in the toast — matches the shutdown panel style
  danger?: boolean;
  confirm: string;
  tone?: "ok" | "warn" | "err";
};

// Order mirrors the shutdown panel (ollama, mcp, telegram, voice) so the
// two sections read as one system. Two general utilities follow at the
// bottom; the destructive one is last.
const ACTIONS: Action[] = [
  { id: "restart-ollama",   label: "Restart Ollama",        short: "ollama",   confirm: "Restart the Ollama runtime? Loaded models will unload." },
  { id: "restart-mcp",      label: "Restart MCP servers",   short: "mcp",      confirm: "Restart every MCP server?" },
  { id: "restart-telegram", label: "Restart Telegram bot",  short: "telegram", confirm: "Restart the Telegram bot loop?" },
  { id: "restart-voice",    label: "Restart voice",         short: "voice",    confirm: "Restart TTS / STT pipeline?" },
  { id: "reload-config",    label: "Reload configuration",  short: "config",   confirm: "Reload all YAML config files?" },
  { id: "clear-history",    label: "Clear chat history",    short: "history",  danger: true, confirm: "Wipe local chat history. Cannot be undone." },
];

export function ActionsPanel() {
  const [busy, setBusy] = useState<string | null>(null);

  const fire = async (a: Action) => {
    if (!window.confirm(a.confirm)) return;
    setBusy(a.id);
    const res = await api<{ ok: boolean; status: string }>(`/api/system/actions/${a.id}`, { method: "POST" });
    // small delay so the button doesn't flash back to "execute" the instant
    // the mock resolves — reads as intent, not a flicker.
    window.setTimeout(() => setBusy((b) => (b === a.id ? null : b)), 320);
    if (res?.ok) toast(`${a.short} · ${a.id.startsWith("restart") ? "restarted" : a.id === "reload-config" ? "reloaded" : "cleared"}`, a.danger ? "err" : "ok");
    else toast(`${a.short} · offline`, "err");
  };

  return (
    <div className="panel panel-corners divide-y divide-border/60">
      {ACTIONS.map((a) => (
        <div key={a.id} className="px-4 py-4 flex items-center justify-between gap-6">
          <div>
            <div className={`serif-display text-xl ${a.danger ? "text-blood" : "text-bone"}`}>{a.label}</div>
            <div className="label-tactical mt-1">{a.confirm}</div>
          </div>
          <button
            onClick={() => fire(a)}
            disabled={busy === a.id}
            className={`label-tactical px-3 py-2 border transition-all duration-200 min-w-[104px] text-center ${
              a.danger
                ? "border-blood text-blood hover:bg-blood/10"
                : "border-rust text-rust hover:bg-rust/10 hover:-translate-y-px"
            } disabled:opacity-70 disabled:cursor-wait`}
          >
            <span key={busy === a.id ? "busy" : "idle"} className="inline-block content-in">
              {busy === a.id ? "working…" : "execute"}
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}
