import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { api } from "../../lib/api";
import { AnimatePresence, motion, Swap } from "./Animated";
import { EmptyState } from "./EmptyState";

type Email = { id: string; from: string; subject: string; preview: string; received_at: string };
type Briefing = { unread: number; last_checked: string; emails: Email[] };

export function EmailBriefing() {
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({
    queryKey: ["email-briefing"],
    queryFn: () => api<Briefing>("/api/email/briefing"),
    refetchInterval: 60000,
  });

  const emails = data?.emails ?? [];

  return (
    <section className="panel panel-corners">
      <Header unread={data?.unread} lastChecked={data?.last_checked} />
      <motion.div
        layout
        transition={{ duration: 0.34, ease: [0.22, 0.61, 0.36, 1] }}
        data-lenis-prevent
        className="max-h-[460px] overflow-auto overscroll-contain divide-y divide-border"
      >
        {isLoading && <EmptyState label="reading the wire" />}
        {!isLoading && emails.length === 0 && <EmptyState label="no mail" />}
        <AnimatePresence initial={false}>
          {emails.map((e) => (
            <motion.div
              key={e.id}
              layout
              initial={{ opacity: 0, x: -12, height: 0 }}
              animate={{ opacity: 1, x: 0, height: "auto" }}
              exit={{ opacity: 0, x: 24, height: 0, filter: "blur(3px)" }}
              transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
              className="group px-4 py-3 grid grid-cols-[1fr_auto] gap-4 items-start hover:bg-surface-2/60 transition-colors overflow-hidden"
            >
              <div className="min-w-0">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-[12px] text-bone truncate">{e.from}</span>
                  <span className="label-tactical">{timeAgo(e.received_at)}</span>
                </div>
                <div className="serif-display text-lg truncate text-bone mt-0.5">{e.subject}</div>
                <div className="text-[12px] text-muted-foreground truncate mt-1">{e.preview}</div>
              </div>
              <button
                onClick={() => navigate({ to: "/chat", search: { ctx: `email:${e.id}` } as never })}
                className="opacity-0 group-hover:opacity-100 transition-opacity label-tactical text-rust hover:text-bone whitespace-nowrap inline-flex items-center gap-1.5"
              >
                <ArrowRight size={14} strokeWidth={2.25} />
                ask zul
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}

function Header({ unread, lastChecked }: { unread?: number; lastChecked?: string }) {
  const label = lastChecked ? timeAgo(lastChecked) : "—";
  return (
    <div className="px-4 py-3 flex items-center justify-between border-b border-border">
      <div className="flex items-baseline gap-3">
        <span className="label-tactical">Inbox</span>
        <span className="serif-display text-2xl text-bone tabular-nums">
          <Swap value={unread ?? "—"}>{unread ?? "—"}</Swap>
        </span>
        <span className="label-tactical">unread</span>
      </div>
      <span className="label-tactical">
        last sweep · <Swap value={label} className="text-bone">{label}</Swap>
      </span>
    </div>
  );
}


function timeAgo(iso?: string) {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "—";
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return `${Math.floor(s)}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}
