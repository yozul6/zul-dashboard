// Tiny cross-component store for chat mode (incognito on/off).
//
// Lifted out of ChatTerminal so the sidebar can guard actions like
// "new chat" — incognito is off-record, so we skip persistence entirely
// (no thread row, no vault write, no memory update). The backend will
// mirror this contract: /ws frames with { incognito: true } must not
// touch SQLite or Chroma.

import { useEffect, useState } from "react";

type Listener = (v: boolean) => void;
const listeners = new Set<Listener>();
let incognito = false;

export const chatMode = {
  get(): boolean { return incognito; },
  set(v: boolean) {
    if (incognito === v) return;
    incognito = v;
    listeners.forEach((l) => l(v));
  },
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => { listeners.delete(l); };
  },
};

export function useIncognito(): boolean {
  const [v, setV] = useState<boolean>(chatMode.get());
  useEffect(() => chatMode.subscribe(setV), []);
  return v;
}
