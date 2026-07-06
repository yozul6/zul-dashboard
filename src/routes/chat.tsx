import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChatTerminal } from "../components/zul/ChatTerminal";
import { ChatSidebar } from "../components/zul/ChatSidebar";
import { threadsStore, useThreads } from "../lib/threads";
import { useIncognito } from "../lib/chatMode";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "ZUL · Interface" },
      { name: "description", content: "The direct line. Threads, tools, and cognition traces — the operator's console." },
    ],
  }),

  validateSearch: (s: Record<string, unknown>) => ({
    ctx: typeof s.ctx === "string" ? s.ctx : undefined,
    proactive: typeof s.proactive === "string" ? s.proactive : undefined,
  }),
  component: ChatPage,
});

const LAST_THREAD_KEY = "zul:lastThreadId";

function ChatPage() {
  const { ctx, proactive: proactiveId } = Route.useSearch();
  const threads = useThreads();
  const incognito = useIncognito();
  const [activeId, setActiveId] = useState<string | undefined>(undefined);

  // Incognito is an ephemeral off-record session — no thread should appear
  // focused in the sidebar while it's engaged. Clear any prior selection so
  // the previously-open row doesn't keep its highlighted styling.
  useEffect(() => {
    if (incognito && activeId) setActiveId(undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incognito]);

  // Restore the last-opened thread on mount. If it no longer exists (or was
  // never set), leave the pane empty — the placeholder invites picking one.
  useEffect(() => {
    if (activeId || threads.length === 0) return;
    try {
      const last = window.localStorage.getItem(LAST_THREAD_KEY);
      if (last && threads.some((t) => t.id === last)) {
        setActiveId(last);
      }
    } catch { /* ignore */ }
    // Run once the thread list is first hydrated.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threads.length]);

  // Persist selection so returning to /chat lands on the same conversation.
  useEffect(() => {
    try {
      if (activeId) window.localStorage.setItem(LAST_THREAD_KEY, activeId);
      else window.localStorage.removeItem(LAST_THREAD_KEY);
    } catch { /* ignore */ }
  }, [activeId]);

  // Invariant: whatever is visibly open is read.
  useEffect(() => {
    if (activeId) threadsStore.markRead(activeId);
  }, [activeId]);

  // Proactive arrival: ensure a thread exists for the incoming notification
  // and select it. The ChatTerminal itself consumes the proactive payload.
  useEffect(() => {
    if (!proactiveId) return;
    const existing = threads.find((t) => t.id === proactiveId);
    if (!existing) {
      threadsStore.create("proactive", {
        id: proactiveId,
        title: "message from zul",
        preview: "opened by zul — awaiting your reply",
      });
    }
    setActiveId(proactiveId);
    threadsStore.markRead(proactiveId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proactiveId]);

  const handleSelect = (id: string) => {
    if (!id) { setActiveId(undefined); return; }
    threadsStore.markRead(id);
    setActiveId(id);
  };

  const newChat = () => {
    const t = threadsStore.create("user", { title: "new thread", preview: "" });
    setActiveId(t.id);
  };


  const active = threads.find((t) => t.id === activeId);

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 py-8 sm:py-10">
      <header className="mb-6">
        <div className="label-tactical">01 · INTERFACE</div>
        <h1 className="serif-display text-4xl text-bone mt-2">Speak.</h1>
        <p className="text-sm text-muted-foreground mt-2">Direct line.</p>
      </header>

      <div className="flex flex-col md:flex-row gap-4">
        <ChatSidebar activeId={activeId} onSelect={handleSelect} onNew={newChat} />
        <div className="flex-1 min-w-0">
          {incognito ? (
            <div key="incognito" className="content-in">
              <ChatTerminal />
            </div>
          ) : active ? (
            <div key={active.id} className="content-in">
              <ChatTerminal
                contextHint={ctx}
                proactiveId={active.kind === "proactive" ? active.id : undefined}
              />
            </div>
          ) : (
            <div className="panel panel-corners h-[70vh] flex items-center justify-center text-muted-foreground italic text-sm">
              Pick a thread or start a new one.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
