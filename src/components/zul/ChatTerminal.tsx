import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Paperclip,
  Upload,
  ChevronRight,
  ChevronDown,
  Download,
  X,
  Square,
  EyeOff,
  Eye,
} from "lucide-react";
import { wsUrl } from "../../lib/api";
import { proactive, type ProactiveMessage } from "../../lib/proactive";
import { chatMode, useIncognito } from "../../lib/chatMode";

type Attachment = {
  id?: string;
  name: string;
  size: string;
  kind: "pdf" | "md" | "csv" | "png" | "json";
  leaving?: boolean;
};

type ToolStep = {
  id: string;
  tool: string;
  target?: string;
  ms?: number;
  done: boolean;
};

type Thought = {
  id: string;
  label: string;
  detail: string;
  status: "active" | "done";
};

type Line =
  | { id: string; role: "user"; text: string; ts: string; attachments?: Attachment[] }
  | {
      id: string;
      role: "agent";
      text: string;
      ts: string;
      attachments?: Attachment[];
      steps?: ToolStep[];
      streaming?: boolean;
    }
  | { id: string; role: "system"; text: string; ts: string };

type ConnState = "CONNECTED" | "DISCONNECTED";

// WS frame shapes the backend will emit. See docs — canonical shape.
type WsFrame =
  | { type: "tool_start"; tool: string; target?: string }
  | { type: "tool_end"; tool: string; ms?: number }
  | { type: "status"; content: string }
  | { type: "token"; content: string }
  | { type: "done"; content?: string }
  | { type: "pong" };

export function ChatTerminal({
  contextHint,
  proactiveId,
}: {
  contextHint?: string;
  proactiveId?: string;
}) {
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState("");
  const [state, setState] = useState<ConnState>("DISCONNECTED");
  const [pending, setPending] = useState<Attachment[]>([]);
  const [waiting, setWaiting] = useState(false);
  const [liveThoughts, setLiveThoughts] = useState<Thought[]>([]);
  const incognito = useIncognito();
  const setIncognito = (v: boolean) => chatMode.set(v);

  // context is consumed on the first send.
  const [ctx, setCtx] = useState<string | undefined>(contextHint);


  const wsRef = useRef<WebSocket | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const thinkingTimersRef = useRef<number[]>([]);
  // The currently-streaming agent message id (so tokens append to it).
  const activeIdRef = useRef<string | null>(null);

  useEffect(() => {
    setCtx(contextHint);
  }, [contextHint]);

  // Seed a proactive Zul message when arriving via a "new message from zul"
  // notification. `proactive.take` is one-shot per id so a page reload won't
  // duplicate the seed.
  const seededRef = useRef<string | null>(null);
  useEffect(() => {
    if (!proactiveId || seededRef.current === proactiveId) return;
    const msg: ProactiveMessage | undefined = proactive.take(proactiveId);
    if (!msg) return;
    seededRef.current = proactiveId;
    const steps: ToolStep[] = (msg.steps ?? []).map((s) => ({
      id: crypto.randomUUID(),
      tool: s.tool,
      target: s.target,
      ms: s.ms,
      done: true,
    }));
    setLines((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "system", text: "zul opened this thread.", ts: now() },
      {
        id: crypto.randomUUID(),
        role: "agent",
        text: msg.text,
        ts: now(),
        steps,
        attachments: msg.attachments,
        streaming: false,
      },
    ]);
  }, [proactiveId]);


  useEffect(() => {
    let ws: WebSocket | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let alive = true;

    const connect = () => {
      try {
        ws = new WebSocket(wsUrl("/ws"));
        wsRef.current = ws;
        ws.onopen = () => setState("CONNECTED");
        ws.onclose = () => {
          setState("DISCONNECTED");
          if (alive) retry = setTimeout(connect, 2500);
        };
        ws.onerror = () => ws?.close();
        ws.onmessage = (ev) => {
          let frame: WsFrame | null = null;
          try {
            frame = JSON.parse(ev.data) as WsFrame;
          } catch {
            return;
          }
          if (!frame || !frame.type) return;
          handleFrame(frame);
        };
      } catch {
        setState("DISCONNECTED");
        if (alive) retry = setTimeout(connect, 2500);
      }
    };
    connect();
    return () => {
      alive = false;
      if (retry) clearTimeout(retry);
      ws?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" });
  }, [lines]);

  const clearThinkingTrace = () => {
    thinkingTimersRef.current.forEach((id) => window.clearTimeout(id));
    thinkingTimersRef.current = [];
    setLiveThoughts([]);
  };

  useEffect(() => () => clearThinkingTrace(), []);

  const beginThinkingTrace = (attachmentCount: number, demo = false) => {
    clearThinkingTrace();
    const trace: Thought[] = [
      {
        id: crypto.randomUUID(),
        label: "parse",
        detail: "locking intent and constraints",
        status: "active",
      },
      {
        id: crypto.randomUUID(),
        label: attachmentCount > 0 ? "inspect" : "context",
        detail:
          attachmentCount > 0
            ? `${attachmentCount} attachment${attachmentCount === 1 ? "" : "s"} entering vault`
            : "checking thread memory",
        status: "active",
      },
      {
        id: crypto.randomUUID(),
        label: demo ? "research" : "route",
        detail: demo ? "opening external source sweep" : "choosing tools and response path",
        status: "active",
      },
      {
        id: crypto.randomUUID(),
        label: "compose",
        detail: "holding answer until evidence lands",
        status: "active",
      },
    ];

    setLiveThoughts([{ ...trace[0] }]);
    trace.forEach((thought, index) => {
      if (index === 0) return;
      thinkingTimersRef.current.push(
        window.setTimeout(
          () => {
            setLiveThoughts((prev) => [
              ...prev.map((t) => (t.status === "active" ? { ...t, status: "done" as const } : t)),
              { ...thought },
            ]);
          },
          360 + index * 430,
        ),
      );
    });
  };

  const ensureActiveAgent = (): string => {
    if (activeIdRef.current) return activeIdRef.current;
    clearThinkingTrace();
    const id = crypto.randomUUID();
    activeIdRef.current = id;
    setLines((prev) => [
      ...prev,
      { id, role: "agent", text: "", ts: now(), steps: [], streaming: true },
    ]);
    return id;
  };

  const handleFrame = (f: WsFrame) => {
    if (f.type === "pong") return;

    if (f.type === "status") {
      setLines((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "system", text: f.content, ts: now() },
      ]);
      return;
    }

    if (f.type === "tool_start") {
      const id = ensureActiveAgent();
      const step: ToolStep = {
        id: crypto.randomUUID(),
        tool: f.tool,
        target: f.target,
        done: false,
      };
      setLines((prev) =>
        prev.map((l) =>
          l.id === id && l.role === "agent" ? { ...l, steps: [...(l.steps ?? []), step] } : l,
        ),
      );
      return;
    }

    if (f.type === "tool_end") {
      const id = activeIdRef.current;
      if (!id) return;
      setLines((prev) =>
        prev.map((l) => {
          if (l.id !== id || l.role !== "agent" || !l.steps) return l;
          // Close the last matching-open step for this tool.
          const steps = [...l.steps];
          for (let i = steps.length - 1; i >= 0; i--) {
            if (steps[i].tool === f.tool && !steps[i].done) {
              steps[i] = { ...steps[i], done: true, ms: f.ms };
              break;
            }
          }
          return { ...l, steps };
        }),
      );
      return;
    }

    if (f.type === "token") {
      const id = ensureActiveAgent();
      setLines((prev) =>
        prev.map((l) =>
          l.id === id && l.role === "agent" ? { ...l, text: l.text + f.content } : l,
        ),
      );
      return;
    }

    if (f.type === "done") {
      const id = ensureActiveAgent();
      setLines((prev) =>
        prev.map((l) => {
          if (l.id !== id || l.role !== "agent") return l;
          return {
            ...l,
            text: f.content && f.content.length > 0 ? f.content : l.text,
            streaming: false,
            steps: (l.steps ?? []).map((s) => (s.done ? s : { ...s, done: true })),
          };
        }),
      );
      activeIdRef.current = null;
      setWaiting(false);
      return;
    }
  };

  const push = (l: Line) => setLines((prev) => [...prev, l]);

  const send = () => {
    const text = draft.trim();
    if (!text && pending.length === 0) return;
    const attachmentCount = pending.length;
    push({
      id: crypto.randomUUID(),
      role: "user",
      text: text || "(files only)",
      ts: now(),
      attachments: pending.length ? pending : undefined,
    });
    setDraft("");
    setPending([]);
    setWaiting(true);
    beginThinkingTrace(attachmentCount);

    const payload: Record<string, unknown> = {
      type: "message",
      content: text,
      chat_id: 0,
      incognito,
    };
    if (ctx) payload.context = ctx;
    // context is one-shot: clear after first send.
    if (ctx) setCtx(undefined);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    } else {
      // Backend unreachable — surface a system line instead of faking a reply.
      clearThinkingTrace();
      push({
        id: crypto.randomUUID(),
        role: "system",
        text: "offline · not connected to /ws — start the backend to receive a reply.",
        ts: now(),
      });
      setWaiting(false);
    }
  };



  const stop = () => {
    clearThinkingTrace();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "stop" }));
    }
    const id = activeIdRef.current;
    if (id) {
      setLines((prev) =>
        prev.map((l) =>
          l.id === id && l.role === "agent"
            ? {
                ...l,
                streaming: false,
                steps: (l.steps ?? []).map((s) => (s.done ? s : { ...s, done: true })),
              }
            : l,
        ),
      );
    }
    activeIdRef.current = null;
    setWaiting(false);
  };

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    const next: Attachment[] = Array.from(files).map((f) => ({
      id: crypto.randomUUID(),
      name: f.name,
      size: `${(f.size / 1024).toFixed(1)} KB`,
      kind: pickKind(f.name),
    }));
    setPending((p) => [...p, ...next]);
    if (fileRef.current) fileRef.current.value = "";
  };

  // Keep the chip mounted during exit; removing immediately made the whole tray
  // collapse before the eye could read the chip leaving.
  const removePending = (id: string) => {
    setPending((p) => p.map((a) => (a.id === id ? { ...a, leaving: true } : a)));
    window.setTimeout(() => {
      setPending((p) => p.filter((a) => a.id !== id));
    }, 260);
  };

  // Whether we're currently expecting a first token — used for the "zul is
  // thinking" indicator so there's visible life between hitting enter and the
  // first token/tool_start landing.
  const activeAgent = lines.find((l) => l.role === "agent" && l.streaming);
  const showThinking = waiting && !activeAgent;




  return (
    <div
      className={`panel panel-corners flex flex-col h-[70vh] transition-all duration-500 ${incognito ? "ring-1 ring-blood/50" : ""}`}
    >
      <header className="px-4 py-2 border-b border-border flex items-center justify-between gap-3">
        <span key={`mode-${incognito}`} className="label-tactical content-in">
          {incognito ? "/dev/zul · off-record" : "/dev/zul"}
        </span>
        <div className="flex items-center gap-3">


          <button
            onClick={() => {
              setIncognito(!incognito);
              setLines([]);
              activeIdRef.current = null;
              setPending([]);
              setWaiting(false);
            }}
            className={`label-tactical inline-flex items-center gap-1.5 border px-2 py-1 transition-all duration-300 hover:-translate-y-px active:translate-y-0 ${incognito ? "border-blood text-blood bg-blood/10" : "border-iron text-muted-foreground hover:text-bone hover:border-rust"}`}
            title={
              incognito
                ? "incognito on — nothing is written to memory, ephemeral model"
                : "incognito off — normal session, writes to memory"
            }
          >
            <span key={`icn-${incognito}`} className="inline-flex items-center gap-1.5 content-in">
              {incognito ? <EyeOff size={12} aria-hidden /> : <Eye size={12} aria-hidden />}
              {incognito ? "incognito" : "on-record"}
            </span>
          </button>
          <span
            className={`label-tactical transition-colors duration-500 ${state === "CONNECTED" ? "text-phosphor" : "text-rust"}`}
          >
            ● {state === "CONNECTED" ? "LIVE" : "OFFLINE"}
          </span>
        </div>
      </header>

      {ctx && (
        <div className="px-4 py-2 border-b border-border/60 flex items-center gap-2 content-in">
          <span className="label-tactical text-rust">context</span>
          <span className="font-mono text-[12px] text-bone">{ctx}</span>
          <button
            onClick={() => setCtx(undefined)}
            aria-label="clear context"
            className="ml-2 text-muted-foreground hover:text-bone inline-flex"
          >
            <X size={12} />
          </button>
        </div>
      )}

      <div
        ref={feedRef}
        data-lenis-prevent
        className="flex-1 overflow-auto overscroll-contain px-4 py-4 font-mono text-[13px] space-y-4"
      >
        {lines.length === 0 && (
          <div className="text-muted-foreground italic text-[13px] content-in">
            {incognito
              ? "off-record. nothing written to vault. ephemeral model loaded."
              : "channel open. speak to zul."}
          </div>
        )}
        {lines.map((l) => (
          <MessageRow key={l.id} line={l} />
        ))}
        {showThinking && <ThinkingRow thoughts={liveThoughts} />}
      </div>

      <AnimatePresence initial={false}>
        {pending.length > 0 && (
          <motion.div
            key="pending-attachments"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 0.61, 0.36, 1] }}
            className="px-4 py-2 border-t border-border flex flex-wrap gap-2 overflow-hidden"
          >
            {pending.map((a) => (
              <motion.span
                layout
                key={a.id}
                initial={{ opacity: 0, x: -8, scale: 0.94, filter: "blur(3px)" }}
                animate={
                  a.leaving
                    ? { opacity: 0, x: 14, scale: 0.96, filter: "blur(3px)" }
                    : { opacity: 1, x: 0, scale: 1, filter: "blur(0px)" }
                }
                exit={{ opacity: 0, x: 14, scale: 0.96, filter: "blur(3px)" }}
                transition={{
                  duration: 0.22,
                  ease: [0.22, 0.61, 0.36, 1],
                  layout: { duration: 0.26 },
                }}
                className="attachment-pending-chip label-tactical px-2 py-1 border border-iron text-bone flex items-center gap-2"
              >
                <Paperclip size={12} aria-hidden className="text-rust" />
                <span className="attachment-chip-name">
                  {a.name} · {a.size}
                </span>
                <button
                  onClick={() => a.id && removePending(a.id)}
                  disabled={a.leaving}
                  className="text-blood hover:text-bone inline-flex transition-transform hover:scale-110 active:scale-95"
                  aria-label="remove attachment"
                >
                  <X size={12} />
                </button>
              </motion.span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <form
        ref={formRef}
        className="border-t border-border px-3 sm:px-4 py-3 flex items-center gap-2 sm:gap-3 flex-wrap"
        onSubmit={(e) => {
          e.preventDefault();
          if (waiting) return;
          // brief send flash — reads as "message left the wire"
          const f = formRef.current;
          if (f) {
            f.classList.remove("send-pulse");
            void f.offsetWidth;
            f.classList.add("send-pulse");
          }
          send();
        }}
      >
        <input
          ref={fileRef}
          type="file"
          multiple
          hidden
          onChange={(e) => onFiles(e.target.files)}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="label-tactical text-muted-foreground hover:text-rust transition-colors flex items-center gap-1.5 shrink-0"
          title="attach files"
        >
          <Upload size={14} aria-hidden /> upload
        </button>
        <span className="label-tactical text-rust hidden sm:inline">▍</span>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          autoFocus
          placeholder="speak to zul"
          className="order-3 sm:order-none basis-full sm:basis-auto sm:flex-1 min-w-0 bg-transparent outline-none font-mono text-sm text-bone placeholder:text-muted-foreground"
        />
        {waiting ? (
          <button
            type="button"
            onClick={stop}
            className="label-tactical text-blood hover:bg-blood/10 border border-blood/60 px-3 py-1 transition-colors flex items-center gap-1.5 shrink-0"
            title="stop generation"
          >
            <Square size={12} strokeWidth={2.5} aria-hidden /> stop
          </button>
        ) : (
          <button
            type="submit"
            className="label-tactical text-rust hover:text-bone transition-colors shrink-0"
          >
            <span className="hidden sm:inline">[enter] </span>transmit
          </button>
        )}
      </form>
    </div>
  );
}

function ThinkingRow({ thoughts }: { thoughts: Thought[] }) {
  const [open, setOpen] = useState(true);
  const active = thoughts.find((t) => t.status === "active") ?? thoughts.at(-1);
  const visibleThoughts =
    thoughts.length > 0
      ? thoughts
      : [
          {
            id: "boot",
            label: "parse",
            detail: "forming the next move",
            status: "active" as const,
          },
        ];

  return (
    <div className="grid grid-cols-[auto_auto_1fr] gap-3 msg-in">
      <span className="label-tactical w-16">{now()}</span>
      <span className="label-tactical w-12 text-phosphor">{"<< zul"}</span>
      <div className="min-w-0 text-muted-foreground">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="label-tactical thinking-toggle text-phosphor hover:text-bone inline-flex items-center gap-2"
        >
          {open ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
          <span className="thinking-glyph" aria-hidden>
            <span />
            <span />
            <span />
          </span>
          cognition · {active?.label ?? "thinking"}
        </button>
        {open && (
          <div className="thought-panel mt-2 border-l-2 border-phosphor/40 pl-3 space-y-1.5 text-[12px]">
            {visibleThoughts.map((thought) => (
              <div
                key={thought.id}
                className={`thought-row grid grid-cols-[auto_88px_1fr] gap-3 items-baseline ${thought.status === "active" ? "thought-row-active" : ""}`}
              >
                {thought.status === "done" ? (
                  <span className="label-tactical text-phosphor">✓</span>
                ) : (
                  <span className="working-glyph" aria-hidden>
                    <span />
                    <span />
                    <span />
                  </span>
                )}
                <span className="label-tactical text-phosphor truncate">{thought.label}</span>
                <span className="text-bone/80 font-mono text-[12px] truncate">
                  {thought.detail}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MessageRow({ line }: { line: Line }) {
  const [openThoughts, setOpenThoughts] = useState(true);
  const isUser = line.role === "user";
  const isSys = line.role === "system";
  const colorRole = isUser ? "text-rust" : isSys ? "text-blood" : "text-phosphor";
  const colorBody = isUser ? "text-bone" : isSys ? "text-blood" : "text-foreground";
  return (
    <div className="grid grid-cols-[auto_auto_1fr] gap-3 msg-in">
      <span className="label-tactical w-16">{line.ts}</span>
      <span className={`label-tactical w-12 ${colorRole}`}>
        {isUser ? ">> you" : isSys ? "!! sys" : "<< zul"}
      </span>
      <div className={`min-w-0 ${colorBody}`}>
        {line.role === "agent" && line.steps && line.steps.length > 0 && (
          <div className="mb-2">
            <button
              onClick={() => setOpenThoughts((v) => !v)}
              className="label-tactical text-muted-foreground hover:text-rust inline-flex items-center gap-1.5"
            >
              {openThoughts ? (
                <ChevronDown size={14} aria-hidden />
              ) : (
                <ChevronRight size={14} aria-hidden />
              )}
              operations · {line.steps.length}
              {line.streaming ? " · working" : ""}
            </button>
            {openThoughts && (
              <div className="mt-2 border-l-2 border-rust/40 pl-3 space-y-1.5 text-[12px]">
                {line.steps.map((s) => (
                  <StepRow key={s.id} s={s} />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="whitespace-pre-wrap leading-relaxed">
          {line.text}
          {line.role === "agent" && line.streaming && (
            <span className="text-rust caret-blink inline-block ml-0.5">▍</span>
          )}
        </div>

        {line.role !== "system" && line.attachments && line.attachments.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {line.attachments.map((a, i) => (
              <AttachmentChip key={i} a={a} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StepRow({ s }: { s: ToolStep }) {
  return (
    <div className="grid grid-cols-[auto_140px_1fr_auto] gap-3 items-baseline">
      {s.done ? (
        <span className="text-phosphor label-tactical">✓</span>
      ) : (
        <span className="working-glyph" aria-hidden>
          <span />
          <span />
          <span />
        </span>
      )}
      <span className="label-tactical text-phosphor truncate">{s.tool}</span>
      <span className="text-bone/80 whitespace-pre-wrap font-mono text-[12px] truncate">
        {s.target ?? (s.done ? "done" : "working…")}
      </span>
      <span className="label-tactical text-muted-foreground tabular-nums">
        {s.ms != null ? `${s.ms}ms` : ""}
      </span>
    </div>
  );
}

function AttachmentChip({ a }: { a: Attachment }) {
  // Wire this to /api/vault/download?path=... once the backend serves blobs.
  return (
    <button
      type="button"
      disabled
      aria-label={`download ${a.name} (${a.kind}, ${a.size}) — backend pending`}
      title="download · pending backend"
      className="group flex items-center gap-3 px-3 py-2 border border-iron hover:border-rust transition-colors disabled:cursor-not-allowed disabled:opacity-80"
    >
      <span className="label-tactical text-rust">{a.kind.toUpperCase()}</span>
      <span className="font-mono text-[12px] text-bone">{a.name}</span>
      <span className="label-tactical text-muted-foreground">{a.size}</span>
      <span
        className="label-tactical text-muted-foreground group-hover:text-bone inline-flex"
        aria-hidden
      >
        <Download size={12} />
      </span>
    </button>
  );
}

function pickKind(name: string): Attachment["kind"] {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return "pdf";
  if (ext === "csv") return "csv";
  if (ext === "png" || ext === "jpg" || ext === "jpeg") return "png";
  if (ext === "json") return "json";
  return "md";
}

function now() {
  return new Date().toLocaleTimeString([], {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
