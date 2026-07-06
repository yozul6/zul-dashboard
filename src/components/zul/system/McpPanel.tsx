import { useQuery } from "@tanstack/react-query";
import { api } from "../../../lib/api";
import { toast } from "../../../lib/toast";
import { AnimatePresence, motion, Swap } from "../Animated";

type Server = { name: string; up: boolean; tools: number; transport: string };

export function McpPanel() {
  const { data } = useQuery({
    queryKey: ["mcp-servers"],
    queryFn: () => api<Server[]>("/api/system/mcp/servers"),
    refetchInterval: 15000,
  });
  const servers = data ?? [];
  const restart = async (name: string) => {
    const res = await api<{ ok: boolean; status?: string; name?: string }>(
      `/api/system/mcp/restart`,
      { method: "POST", body: JSON.stringify({ name }) },
    );
    if (res && res.ok) toast(`${name} · restarted`);
    else toast(`${name} · restart failed`, "err");
  };
  return (
    <div className="panel panel-corners">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <span className="label-tactical">MCP · servers</span>
        <span className="label-tactical text-muted-foreground">
          <Swap value={servers.length} className="text-bone tabular-nums">{servers.length}</Swap> configured
        </span>
      </header>
      {servers.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-muted-foreground italic">No MCP servers configured.</div>
      ) : (
        <motion.ul
          layout
          transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
          data-lenis-prevent
          className="max-h-[60vh] overflow-auto overscroll-contain divide-y divide-border/60"
        >
          <AnimatePresence initial={false}>
            {servers.map((s) => (
              <motion.li
                key={s.name}
                layout
                initial={{ opacity: 0, x: -8, height: 0 }}
                animate={{ opacity: 1, x: 0, height: "auto" }}
                exit={{ opacity: 0, x: 12, height: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
                className="px-4 py-3 grid grid-cols-[auto_1fr_auto_auto] items-center gap-4 hover:bg-surface-2 overflow-hidden"
              >
                <span className={`size-2 rounded-full transition-colors duration-500 ${s.up ? "bg-phosphor" : "bg-blood"}`} />
                <div>
                  <div className="font-mono text-bone">{s.name}</div>
                  <div className="label-tactical">{s.transport} · <Swap value={s.tools}>{s.tools}</Swap> tools</div>
                </div>
                <span className={`label-tactical transition-colors duration-500 ${s.up ? "text-phosphor" : "text-blood"}`}>
                  <Swap value={s.up ? "up" : "down"}>{s.up ? "up" : "down"}</Swap>
                </span>
                <button
                  type="button"
                  onClick={() => restart(s.name)}
                  aria-label={`restart ${s.name}`}
                  className="label-tactical text-rust hover:text-bone transition-all duration-200 hover:-translate-y-px"
                >restart</button>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
}
