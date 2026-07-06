// Cognition state — the "what is ZUL doing right now" signal that drives
// both the hero core animation and the small label under it.
//
// The backend drives this by calling `window.__zul_cognition.set(...)`
// (see the setter exposed below) or by swapping `useCognition` for a
// WebSocket-backed hook. Default state is `{ mode: "idle" }`.


import { useEffect, useState } from "react";

export type CognitionMode =
  | "idle"
  | "listening"
  | "thinking"
  | "researching"
  | "reading"
  | "editing"
  | "creating"
  | "deleting"
  | "answering"
  | "speaking";

export type CognitionState = {
  mode: CognitionMode;
  // Optional target — the thing being acted on. Use a `kind:` prefix so the
  // UI can style it and so we stay aligned with the real MCP surface:
  //   file:  raw filesystem path        (MCP: server-filesystem)
  //   note:  semantic note in a vault   (MCP: obsidian / basic-memory)
  //   dir:   directory / folder         (MCP: server-filesystem)
  //   email: message subject or id      (MCP: gmail / imap)
  //   web:   URL or search query        (MCP: fetch / brave-search)
  //   db:    table / row / query        (MCP: postgres / supabase)
  //   tool:  bare MCP tool invocation   (fallback)
  // The mode is always the verb the runtime physically emitted (read / edit /
  // create / delete / …). The `kind:` only decorates the label — it must
  // NEVER gate animation. A note-read and a file-read look identical because
  // the MCP call is identical; only the noun differs.
  target?: string;
};


type Listener = (s: CognitionState) => void;

const listeners = new Set<Listener>();
let current: CognitionState = { mode: "idle" };

function emit(next: CognitionState) {
  current = next;
  listeners.forEach((l) => l(current));
}

export const cognition = {
  get(): CognitionState {
    return current;
  },
  set(next: CognitionState) {
    emit(next);
  },
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

// Backend hook: `window.__zul_cognition.set({ mode: "thinking" })`
if (typeof window !== "undefined") {
  (window as unknown as { __zul_cognition: typeof cognition }).__zul_cognition =
    cognition;
}

export function useCognition(): CognitionState {
  const [s, setS] = useState<CognitionState>(cognition.get());
  useEffect(() => cognition.subscribe(setS), []);
  return s;
}

// Backend drives cognition via `window.__zul_cognition.set(...)` or a
// WebSocket-backed hook. No demo cycler ships in the client bundle.

