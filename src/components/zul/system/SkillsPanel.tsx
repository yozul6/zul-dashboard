import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, X } from "lucide-react";
import { api } from "../../../lib/api";

type Skill = { id: string; name: string; category: string };
type Resp = { skills: Skill[]; count: number };
type FileResp = { path: string; content: string };

export function SkillsPanel() {
  const { data } = useQuery({
    queryKey: ["skills"],
    queryFn: () => api<Resp>("/api/skills"),
    refetchInterval: 30000,
  });
  const skills = data?.skills ?? [];
  const count = data?.count ?? skills.length;

  const [openId, setOpenId] = useState<string | null>(null);
  const file = useQuery({
    queryKey: ["skill-file", openId],
    enabled: !!openId,
    queryFn: () => api<FileResp>(`/api/skills/file?id=${encodeURIComponent(openId!)}`),
  });
  const openSkill = skills.find((s) => s.id === openId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4">
      <div className="panel panel-corners">
        <header className="px-4 py-3 border-b border-border flex items-center justify-between">
          <span className="label-tactical">skills · loaded from ~/zul/skills/</span>
          <span className="label-tactical text-rust tabular-nums">{count}</span>
        </header>
        {skills.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-muted-foreground italic">No skills indexed.</div>
        ) : (
          <ul data-lenis-prevent className="divide-y divide-border/60 max-h-[70vh] overflow-auto overscroll-contain">
            {skills.map((s) => {
              const active = s.id === openId;
              return (
                <li key={s.id}>
                  <button
                    onClick={() => setOpenId(s.id)}
                    className={`w-full px-4 py-2.5 grid grid-cols-[1fr_auto] items-center gap-3 text-left transition-colors ${
                      active ? "bg-surface-2" : "hover:bg-surface-2/60"
                    }`}
                  >
                    <span className={`font-mono text-[13px] truncate ${active ? "text-rust" : "text-bone"}`}>{s.name}</span>
                    <span className="label-tactical text-muted-foreground group-hover:text-bone inline-flex items-center gap-1">
                      <Eye size={12} aria-hidden /> view
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="panel panel-corners">
        <header className="px-4 py-3 border-b border-border flex items-center justify-between gap-3">
          <span className="label-tactical truncate">
            {file.data?.path ?? (openSkill ? `~/zul/skills/${openSkill.name}.py` : "no skill selected")}
          </span>
          {openId && (
            <button
              onClick={() => setOpenId(null)}
              aria-label="close"
              className="text-muted-foreground hover:text-bone"
            ><X size={12} /></button>
          )}
        </header>
        <div data-lenis-prevent className="p-4 h-[70vh] overflow-auto overscroll-contain">
          {!openId && (
            <div className="text-sm text-muted-foreground italic">Pick a skill on the left to inspect its source.</div>
          )}
          {openId && !file.data && (
            <div key={`loading-${openId}`} className="text-sm text-muted-foreground italic content-in">reading…</div>
          )}
          {file.data && (
            <pre key={openId} className="whitespace-pre-wrap font-mono text-[12px] text-bone leading-relaxed content-in">{file.data.content}</pre>
          )}
        </div>
      </div>
    </div>
  );
}
