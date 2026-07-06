// Voice channel state — synced with the backend so Zul knows whether his
// TTS/STT surface is live. Two-way: reading tells the operator the current
// status, writing flips it and the backend will pick that up on its next
// pulse.
//
// Backend contract (placeholder):
//   GET  /api/system/voice          → { enabled: boolean }
//   PUT  /api/system/voice          → { enabled: boolean }  body: { enabled }
//   Any planner call that requires audio checks this flag before acting.
//   When disabled, Zul falls back to text-only reasoning and skips STT wake.

import { useEffect, useState } from "react";
import { api } from "./api";

type Listener = (v: boolean) => void;
const listeners = new Set<Listener>();
let enabled = false;
let hydrated = false;

async function hydrate() {
  const res = await api<{ enabled: boolean }>("/api/system/voice");
  if (res && typeof res.enabled === "boolean") {
    enabled = res.enabled;
    listeners.forEach((l) => l(enabled));
  }
  hydrated = true;
}

export const voice = {
  get(): boolean { return enabled; },
  hydrated(): boolean { return hydrated; },
  async set(v: boolean) {
    enabled = v;
    listeners.forEach((l) => l(v));
    await api("/api/system/voice", {
      method: "PUT",
      body: JSON.stringify({ enabled: v }),
    });
  },
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => { listeners.delete(l); };
  },
};

if (typeof window !== "undefined") {
  void hydrate();
}

export function useVoice(): { enabled: boolean; set: (v: boolean) => Promise<void> } {
  const [v, setV] = useState<boolean>(voice.get());
  useEffect(() => voice.subscribe(setV), []);
  return { enabled: v, set: voice.set };
}
