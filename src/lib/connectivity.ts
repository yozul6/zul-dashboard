// Tracks backend reachability. api.ts pings markOk/markFail; components
// subscribe via useConnectivity(). We flip to offline only after 10s
// of failure so a flapping request doesn't scream at the operator.
import { useEffect, useState } from "react";

type Listener = (online: boolean) => void;
const listeners = new Set<Listener>();
let lastOk = 0;
let online: boolean | null = null; // null = never contacted

export function markOk() {
  lastOk = Date.now();
  if (online !== true) {
    online = true;
    emit();
  }
}
export function markFail() {
  if (online === true && Date.now() - lastOk > 10_000) {
    online = false;
    emit();
  } else if (online === null) {
    online = false;
    emit();
  }
}
function emit() {
  listeners.forEach((l) => l(online ?? false));
}
export function subscribeConn(l: Listener): () => void {
  listeners.add(l);
  l(online ?? true);
  return () => {
    listeners.delete(l);
  };
}

export function useConnectivity(): boolean {
  const [state, setState] = useState<boolean>(online ?? true);
  useEffect(() => subscribeConn(setState), []);
  return state;
}
