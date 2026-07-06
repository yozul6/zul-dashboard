import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Search, Plus, X } from "lucide-react";
import {
  type Thread,
  useThreads,
  searchThreads,
  threadsStore,
  formatWhen,
} from "../../lib/threads";
import { chatMode, useIncognito } from "../../lib/chatMode";
import { toast } from "../../lib/toast";

const mountedThreadIds = new Set<string>();

// Left-hand chat sidebar. Three "windows" stacked: (1) deep-search + new,
// (2) operator threads (you · zul), (3) proactive threads (from zul). Backend
// will replace the in-memory `threadsStore` with SQLite + ChromaDB.
export function ChatSidebar({
  activeId,
  onSelect,
  onNew,
}: {
  activeId?: string;
  onSelect: (id: string) => void;
  onNew: () => void;
}) {
  const [q, setQ] = useState("");
  const all = useThreads();
  const incognito = useIncognito();

  useEffect(() => {
    if (activeId) threadsStore.markRead(activeId);
  }, [activeId, all]);

  const filtered = useMemo(() => searchThreads(all, q), [all, q]);
  const user = useMemo(
    () => filtered.filter((t) => t.kind === "user").sort((a, b) => b.updatedAt - a.updatedAt),
    [filtered],
  );
  const proact = useMemo(
    () => filtered.filter((t) => t.kind === "proactive").sort((a, b) => b.updatedAt - a.updatedAt),
    [filtered],
  );

  const handleNew = () => {
    // Incognito is off-record — no thread row, no vault write. The backend
    // will mirror this contract on /ws when incognito=true is set on frames.
    if (incognito) {
      toast("incognito · off-record. flip to on-record to save a thread.", "warn");
      // Deselect any active thread so the operator has a clean ephemeral pane.
      onSelect("");
      // Also drop the incognito flag off before creating? No — keep it,
      // the operator explicitly enabled it. Just skip persistence.
      chatMode.set(true);
      return;
    }
    onNew();
  };

  return (
    <aside className="flex flex-col gap-3 w-full md:w-[320px] shrink-0 md:h-[70vh]">
      {/* Window 1 · search + new */}
      <section className="panel panel-corners p-3 shrink-0">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search
              size={13}
              aria-hidden
              className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="deep search"
              className="w-full bg-surface border border-iron pl-7 pr-2 py-2 label-tactical text-bone placeholder:text-muted-foreground outline-none focus:border-rust transition-colors"
            />
          </div>
          <button
            type="button"
            onClick={handleNew}
            aria-label="new chat"
            title={incognito ? "incognito is on — new chat won't be saved" : "new chat"}
            className="shrink-0 border border-rust text-rust px-2.5 py-2 hover:bg-rust/10 transition-all duration-200 hover:-translate-y-px active:translate-y-0"
          >
            <Plus size={15} aria-hidden />
          </button>
        </div>
        {q && (
          <div key={`hits-${filtered.length}`} className="mt-2 label-tactical text-muted-foreground content-in">
            {filtered.length} hit{filtered.length === 1 ? "" : "s"}
          </div>
        )}
      </section>

      {/* Window 2 · operator threads */}
      <ThreadWindow
        label="you · zul"
        count={user.length}
        items={user}
        empty={q ? "no matches." : "no threads yet."}
        activeId={activeId}
        onSelect={onSelect}
      />

      {/* Window 3 · proactive from zul */}
      <ThreadWindow
        label="from zul"
        count={proact.length}
        items={proact}
        empty={q ? "no matches." : "quiet — nothing proactive."}
        activeId={activeId}
        onSelect={onSelect}
        tone="proactive"
      />
    </aside>
  );
}

function ThreadWindow({
  label,
  count,
  items,
  empty,
  activeId,
  onSelect,
  tone,
}: {
  label: string;
  count: number;
  items: Thread[];
  empty: string;
  activeId?: string;
  onSelect: (id: string) => void;
  tone?: "proactive";
}) {
  const unreadCount = items.filter((t) => t.unread).length;
  return (
    <section className="panel panel-corners flex flex-col flex-1 min-h-[140px] md:min-h-0">
      <header className="px-3 py-2 border-b border-border flex items-center justify-between shrink-0">
        <span className={`label-tactical flex items-center gap-2 ${tone === "proactive" ? "text-rust" : "text-phosphor"}`}>
          {label}
          {tone === "proactive" && unreadCount > 0 && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-rust text-bone rounded-sm animate-pulse tabular-nums text-[10px]">
              {unreadCount} new
            </span>
          )}
        </span>
        <span className="label-tactical text-muted-foreground tabular-nums">{count}</span>
      </header>
      {/* data-lenis-prevent: keeps inertial page scroll from hijacking the
          in-panel wheel — the chat list scrolls locally, page stays put. */}
      <div className="flex-1 overflow-auto min-h-0 overscroll-contain" data-lenis-prevent>
        {items.length === 0 ? (
          <div className="px-3 py-3 label-tactical text-muted-foreground italic">{empty}</div>
        ) : (
          <ul>
            {items.map((t, i) => (
              <ThreadRowShell
                key={t.id}
                index={i}
                thread={t}
                active={t.id === activeId}
                onSelect={() => {
                  threadsStore.markRead(t.id);
                  onSelect(t.id);
                }}
                tone={tone}
              />
            ))}
          </ul>
        )}
      </div>

    </section>
  );
}

// A row wrapper that only plays the `thread-in` entry animation the FIRST
// time this row appears in the sidebar. On subsequent renders (e.g. a new
// proactive thread lands and reshuffles the list) old rows stay perfectly
// still — nothing about a previously-opened thread should re-animate.
function ThreadRowShell({
  index,
  thread,
  active,
  onSelect,
  tone,
}: {
  index: number;
  thread: Thread;
  active: boolean;
  onSelect: () => void;
  tone?: "proactive";
}) {
  const [animateEntry, setAnimateEntry] = useState(() => {
    const shouldAnimate = !mountedThreadIds.has(thread.id);
    mountedThreadIds.add(thread.id);
    return shouldAnimate;
  });

  return (
    <li
      className={animateEntry ? "thread-in" : undefined}
      style={animateEntry ? { animationDelay: `${Math.min(index * 22, 200)}ms` } : undefined}
      onAnimationEnd={() => setAnimateEntry(false)}
    >
      <ThreadRow t={thread} active={active} onSelect={onSelect} tone={tone} />
    </li>
  );
}


function ThreadRow({
  t,
  active,
  onSelect,
  tone,
}: {
  t: Thread;
  active: boolean;
  onSelect: () => void;
  tone?: "proactive";
}) {
  const remove = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`delete "${t.title}"? this wipes the thread from memory.`)) return;
    threadsStore.remove(t.id);
  };

  const unread = !!t.unread && !active;

  // Detect the unread → read/focused flip so we can play a one-shot
  // transition without moving the title text. The marker lives in a fixed
  // left rail, so the animation cannot jitter or clip inside the label.
  const prevUnread = useRef(unread);
  const [justRead, setJustRead] = useState(false);
  useLayoutEffect(() => {
    if (prevUnread.current && !unread) {
      setJustRead(true);
      const id = window.setTimeout(() => setJustRead(false), 680);
      prevUnread.current = unread;
      return () => window.clearTimeout(id);
    }
    prevUnread.current = unread;
  }, [unread]);

  // The rail is always the same DOM element. Selecting an unread row only
  // changes its class from idle → active, letting CSS transition the rail
  // continuously instead of restarting a keyframe near the left edge.
  const railTarget = tone === "proactive" ? "var(--rust)" : "var(--phosphor)";
  const showIdleRail = unread || (justRead && !active);
  const activeBg = tone === "proactive"
    ? "bg-rust/15 shadow-[inset_0_0_0_1px_var(--rust)]/10"
    : "bg-surface-2";

  const railClass = active
    ? "thread-unread-rail-active"
    : showIdleRail
      ? "thread-unread-rail-idle"
      : "thread-unread-rail-hover";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(); } }}
      className={`group thread-row relative pl-5 pr-3 py-2.5 cursor-pointer transition-colors duration-200 ${
        active
          ? activeBg
          : unread
            ? "hover:bg-surface-2/60"
            : "hover:bg-surface-2"
      } ${unread ? "thread-row-unread" : ""}`}
    >
      <span
        aria-hidden
        className={`thread-unread-rail ${railClass}`}
        style={active ? ({ ["--rail-target" as string]: railTarget } as React.CSSProperties) : undefined}
      />



      <div className="flex items-center justify-between gap-2">
        <span className={`serif-display truncate min-w-0 leading-tight ${
          unread ? "text-bone text-[19px]" : active ? "text-bone text-[19px]" : "text-bone/90 text-[19px]"
        }`}>
          {t.title}
        </span>
        <div className="flex items-center gap-2 shrink-0 h-5">
          <span className="label-tactical text-muted-foreground tabular-nums leading-none flex items-center h-full">{formatWhen(t.updatedAt)}</span>
          <button
            type="button"
            onClick={remove}
            aria-label="delete thread"
            title="delete from memory"
            className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all duration-200 text-muted-foreground hover:text-blood inline-flex items-center justify-center size-5 leading-none"
          >
            <X size={13} aria-hidden strokeWidth={2.25} />
          </button>
        </div>
      </div>
      <div className={`mt-1 font-mono text-[12px] truncate ${unread ? "text-bone/80" : "text-muted-foreground"}`}>
        {t.preview || "—"}
      </div>
    </div>
  );
}
