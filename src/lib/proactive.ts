// Proactive messages — Zul reaches out to the operator on his own.
//
// The backend drives this by calling `window.__zul_proactive.announce(...)`
// (see the setter exposed at the bottom of the file) or by pushing a
// WebSocket frame that calls `announce` client-side.
//
// Flow:
//   1. `announce(msg)` — stores the message and fires a sticky toast with a
//      clickable action that jumps to /chat?proactive=<id>.
//   2. ChatTerminal reads the id from the search param, calls `take(id)`
//      once, and seeds a conversation opened by Zul.
//   3. If the WS is live, the operator's reply round-trips through it. If
//      not, a canned confirmation streams in as a fallback so the
//      notification flow reads as complete instead of dead-ending.

import { toast } from "./toast";
import { threadsStore } from "./threads";




export type ProactiveAttachment = {
  name: string;
  size: string;
  kind: "pdf" | "md" | "csv" | "png" | "json";
};

export type ProactiveStep = {
  tool: string;
  target?: string;
  ms: number;
};

export type ProactiveMessage = {
  id: string;
  // Short teaser rendered in the toast AND used as the sidebar thread title.
  // The backend derives this from the message content (e.g. subject line,
  // first sentence, or an explicit summary tool).
  teaser: string;
  // What Zul actually says when the chat opens.
  text: string;
  // What Zul did before pinging (rendered as the operations list).
  steps?: ProactiveStep[];
  // Optional file Zul is delivering.
  attachments?: ProactiveAttachment[];
};


const queue = new Map<string, ProactiveMessage>();

const firstLine = (s: string) => (s.split("\n").find((l) => l.trim()) ?? "").trim().slice(0, 120);


export const proactive = {
  announce(msg: Omit<ProactiveMessage, "id"> & { id?: string }): string {
    const id = msg.id ?? crypto.randomUUID();
    const full: ProactiveMessage = { ...msg, id };
    queue.set(id, full);
    // Land a matching thread in the sidebar so the ping is visible even if
    // the operator dismisses the toast. Marked unread until opened.
    threadsStore.create("proactive", {
      id,
      title: msg.teaser,
      preview: firstLine(msg.text),
      unread: true,
    });
    toast(msg.teaser, {
      tone: "warn",
      sticky: true,
      action: { label: "open", href: `/chat?proactive=${id}` },
    });
    return id;
  },

  take(id: string): ProactiveMessage | undefined {
    const m = queue.get(id);
    if (m) queue.delete(id);
    return m;
  },
  peek(id: string): ProactiveMessage | undefined {
    return queue.get(id);
  },
};

if (typeof window !== "undefined") {
  (window as unknown as { __zul_proactive: typeof proactive }).__zul_proactive = proactive;
}

// The backend drives proactive announcements via WebSocket frames that call
// `proactive.announce(...)` client-side (or by touching `window.__zul_proactive`
// directly). No mock sampler ships in the client bundle.

