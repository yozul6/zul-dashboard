import { useEffect, useState } from "react";
import { api } from "../../../lib/api";
import { toast } from "../../../lib/toast";

type FileKey = "models.yaml" | "mcp_servers.yaml";
const FILES: FileKey[] = ["models.yaml", "mcp_servers.yaml"];

export function ConfigEditor() {
  const [file, setFile] = useState<FileKey>("models.yaml");
  const [text, setText] = useState<string>("");
  const [saving, setSaving] = useState(false);
  

  useEffect(() => {
    let alive = true;
    (async () => {
      const res = await api<{ content: string }>(`/api/system/config/${file}`);
      if (alive) setText(res?.content ?? "");
    })();
    return () => { alive = false; };
  }, [file]);

  const save = async () => {
    setSaving(true);
    const res = await api<{ ok: boolean; status: string }>(`/api/system/config/${file}`, {
      method: "PUT",
      body: JSON.stringify({ content: text }),
    });
    setSaving(false);
    if (res?.ok) {
      toast(res.status ?? `${file} · saved`);
    } else {
      toast("save failed · offline", "err");
    }
  };

  // Ctrl/Cmd+S
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      if (!saving) void save();
    }
  };

  return (
    <div className="panel panel-corners">
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-1">
          {FILES.map((f) => (
            <button
              key={f}
              onClick={() => setFile(f)}
              className={`label-tactical px-2 py-1 transition-all duration-300 hover:-translate-y-px active:translate-y-0 ${file === f ? "text-bone bg-surface-2" : "text-muted-foreground hover:text-bone"}`}
            >
              <span key={`tab-${f}-${file === f}`} className="inline-block content-in">{f}</span>
            </button>
          ))}
        </div>
        <button
          onClick={save}
          disabled={saving}
          className={`label-tactical px-2 py-1 border transition-all duration-300 disabled:opacity-50 ${saving ? "border-blood text-blood bg-blood/10" : "border-iron text-rust hover:text-bone hover:border-rust"}`}
        >
          <span key={`save-${saving}`} className="inline-block content-in">
            {saving ? "saving…" : "[ctrl+s] save & reload"}
          </span>
        </button>
      </header>
      <div key={`body-${file}`} className="content-in">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          className="w-full h-[60vh] bg-background text-bone font-mono text-[12px] p-4 outline-none resize-none overscroll-contain"
          data-lenis-prevent
          placeholder="# yaml configuration"
        />
      </div>
    </div>
  );
}
