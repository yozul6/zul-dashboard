import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Search, X } from "lucide-react";
import { api } from "../../lib/api";
import { toast } from "../../lib/toast";

type VaultNode = { path: string; type: "file" | "dir" };
type FileResp = { path: string; content: string };
type SearchHit = { path: string; preview: string; score: number };
type SearchResp = { results: SearchHit[] };

export function VaultBrowser() {
  const qc = useQueryClient();
  const [path, setPath] = useState<string>("/");
  const [selected, setSelected] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [reloading, setReloading] = useState(false);
  const [reloadTurns, setReloadTurns] = useState(0);


  useEffect(() => {
    const id = setTimeout(() => setDebouncedQ(q.trim()), 220);
    return () => clearTimeout(id);
  }, [q]);

  const list = useQuery({
    queryKey: ["vault-list", path],
    queryFn: () => api<VaultNode[]>(`/api/vault/list?path=${encodeURIComponent(path)}`),
  });

  const search = useQuery({
    queryKey: ["vault-search", debouncedQ],
    enabled: debouncedQ.length > 0,
    queryFn: () => api<SearchResp>(`/api/vault/search?q=${encodeURIComponent(debouncedQ)}`),
  });

  const file = useQuery({
    queryKey: ["vault-file", selected],
    enabled: !!selected,
    queryFn: () => api<FileResp>(`/api/vault/file?path=${encodeURIComponent(selected!)}`),
  });

  const crumbs = path.split("/").filter(Boolean);
  const openFile = (p: string) => {
    setSelected(p);
    const parent = p.substring(0, p.lastIndexOf("/")) || "/";
    setPath(parent);
  };

  const results = search.data?.results ?? [];
  const searching = debouncedQ.length > 0;

  const reload = async () => {
    if (reloading) return;
    setReloading(true);
    setReloadTurns((turns) => turns + 2);
    // Kick every vault query — the backend will re-scan Obsidian and rebuild
    // the index. This is the "unstick Obsidian" button the operator asked for.
    try {
      await Promise.all([
        Promise.all([
          qc.invalidateQueries({ queryKey: ["vault-list"] }),
          qc.invalidateQueries({ queryKey: ["vault-search"] }),
          qc.invalidateQueries({ queryKey: ["vault-file"] }),
        ]),
        new Promise((resolve) => window.setTimeout(resolve, 980)),
      ]);
      toast("vault · reindexed", "ok");
    } finally {
      setReloading(false);
    }
  };


  return (
    <div className="space-y-4">
      <div className="panel panel-corners">
        <div className="flex items-stretch gap-0">
          <div className="flex-1 flex items-center gap-2 px-3 py-2 border-r border-border">
            <Search size={13} aria-hidden className="text-rust shrink-0" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="search vault"
              className="flex-1 bg-transparent outline-none font-mono text-[13px] text-bone placeholder:text-muted-foreground"
            />
            {q && (
              <button
                onClick={() => setQ("")}
                aria-label="clear search"
                className="text-muted-foreground hover:text-bone transition-colors"
              ><X size={13} /></button>
            )}
          </div>
          <button
            type="button"
            onClick={reload}
            disabled={reloading}
            aria-label="reload vault"
            title="re-scan obsidian · unstick the vault"
            className="shrink-0 inline-flex w-10 items-center justify-center text-muted-foreground hover:text-bone hover:bg-surface-2 transition-all duration-200 disabled:opacity-60"
          >
            <RefreshCw
              size={14}
              aria-hidden
              className="vault-reload-icon"
              style={{ transform: `rotate(${reloadTurns * 360}deg)` }}
            />

          </button>
        </div>
      </div>


      {searching ? (
        <div key="results" className="panel panel-corners content-in">
          <div className="px-3 py-2 border-b border-border label-tactical flex items-center justify-between">
            <span>results · {results.length}</span>
            <span className="text-muted-foreground">for “{debouncedQ}”</span>
          </div>
          <div data-lenis-prevent className="max-h-72 overflow-auto overscroll-contain">
            {search.isLoading && (
              <div className="px-3 py-6 text-center text-sm text-muted-foreground italic">searching…</div>
            )}
            {!search.isLoading && results.length === 0 && (
              <div className="px-3 py-6 text-center text-sm text-muted-foreground italic">nothing found.</div>
            )}
            <ul>
              {results.map((r, i) => (
                <li
                  key={r.path}
                  className="thread-in"
                  style={{ animationDelay: `${Math.min(i * 28, 220)}ms` }}
                >
                  <button
                    onClick={() => openFile(r.path)}
                    className="w-full text-left px-3 py-2 hover:bg-surface-2 hover:pl-4 transition-all duration-200 group"
                  >
                    <div className="font-mono text-[12px] text-bone group-hover:text-rust truncate">{r.path}</div>
                    <div className="text-[11px] text-muted-foreground truncate mt-0.5">{r.preview}</div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div key={`list-${path}`} className="panel panel-corners content-in">
          <div className="px-3 py-2 border-b border-border flex items-center gap-2 label-tactical">
            <button onClick={() => setPath("/")} className="text-rust hover:text-bone transition-colors">~</button>
            {crumbs.map((c, i) => {
              const sub = "/" + crumbs.slice(0, i + 1).join("/");
              return (
                <span key={sub} className="flex items-center gap-2">
                  <span className="text-muted-foreground">/</span>
                  <button onClick={() => setPath(sub)} className="text-rust hover:text-bone transition-colors">{c}</button>
                </span>
              );
            })}
          </div>
          <div data-lenis-prevent className="max-h-72 overflow-auto overscroll-contain">
            {(!list.data || list.data.length === 0) ? (
              <div className="px-3 py-8 text-center text-sm text-muted-foreground italic">Empty.</div>
            ) : (
              <ul>
                {path !== "/" && (
                  <li>
                    <button
                      onClick={() => setPath(("/" + crumbs.slice(0, -1).join("/")) || "/")}
                      className="w-full text-left px-3 py-1.5 font-mono text-[12px] text-muted-foreground hover:bg-surface-2 hover:pl-4 transition-all duration-200"
                    >..</button>
                  </li>
                )}
                {list.data.map((n, i) => {
                  const name = n.path.split("/").filter(Boolean).pop() ?? n.path;
                  return (
                    <li
                      key={n.path}
                      className="thread-in"
                      style={{ animationDelay: `${Math.min(i * 22, 200)}ms` }}
                    >
                      <button
                        onClick={() => n.type === "dir" ? setPath(n.path) : setSelected(n.path)}
                        className={`w-full text-left px-3 py-1.5 font-mono text-[12px] hover:bg-surface-2 hover:pl-4 transition-all duration-200 ${
                          n.type === "dir" ? "text-bone" : "text-foreground"
                        }`}
                      >
                        <span className="text-rust mr-2">{n.type === "dir" ? "▸" : "·"}</span>
                        {name}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      <div className="panel panel-corners">
        <div key={`hdr-${selected ?? "none"}`} className="px-3 py-2 border-b border-border label-tactical truncate content-in">
          {selected ?? "no file selected"}
        </div>
        <div data-lenis-prevent className="px-4 py-3 max-h-72 overflow-auto overscroll-contain text-sm leading-relaxed">
          {!selected && <div className="text-muted-foreground italic">Pick a file.</div>}
          {selected && !file.data && <div key={`loading-${selected}`} className="text-muted-foreground italic content-in">Reading…</div>}
          {file.data && (
            <pre key={selected} className="whitespace-pre-wrap font-mono text-[12px] text-bone content-in">{file.data.content}</pre>
          )}
        </div>
      </div>
    </div>
  );
}
