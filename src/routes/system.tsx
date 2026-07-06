import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { OllamaPanel } from "../components/zul/system/OllamaPanel";
import { McpPanel } from "../components/zul/system/McpPanel";
import { SkillsPanel } from "../components/zul/system/SkillsPanel";
import { ConfigEditor } from "../components/zul/system/ConfigEditor";
import { ActionsPanel } from "../components/zul/system/ActionsPanel";
import { ScopeToggle } from "../components/zul/system/ScopeToggle";
import { ShutdownPanel } from "../components/zul/system/ShutdownPanel";

const TABS = [
  { id: "ollama", label: "Ollama" },
  { id: "mcp", label: "MCP" },
  { id: "skills", label: "Skills" },
  { id: "config", label: "Config" },
  { id: "actions", label: "Actions" },
  { id: "shutdown", label: "Shutdown" },
] as const;

export const Route = createFileRoute("/system")({
  head: () => ({
    meta: [
      { title: "ZUL · System" },
      { name: "description", content: "Models, MCP servers, skills, config. The machine's own settings." },
    ],
  }),

  component: SystemPage,
});

function SystemPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("ollama");

  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-8 sm:py-10">
      <header className="mb-6">
        <div className="label-tactical">04 · SYSTEM</div>
        <h1 className="serif-display text-4xl text-bone mt-2">Controls and consequence.</h1>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6">
        <aside className="space-y-4">
          <div className="panel panel-corners">
            <div className="px-3 py-2 label-tactical border-b border-border">scope</div>
            <ScopeToggle />
          </div>
          <nav className="panel panel-corners overflow-hidden">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`w-full text-left px-4 py-2.5 label-tactical border-l-2 transition-colors ${
                  tab === t.id ? "border-rust text-bone bg-surface-2" : "border-transparent text-muted-foreground hover:text-bone"
                }`}
              >{t.label}</button>
            ))}
          </nav>
        </aside>
        <section key={tab} className="content-in min-w-0">
          {tab === "ollama" && <OllamaPanel />}
          {tab === "mcp" && <McpPanel />}
          {tab === "skills" && <SkillsPanel />}
          {tab === "config" && <ConfigEditor />}
          {tab === "actions" && <ActionsPanel />}
          {tab === "shutdown" && <ShutdownPanel />}
        </section>
      </div>
    </div>
  );
}
