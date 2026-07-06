import { createFileRoute } from "@tanstack/react-router";
import { VaultBrowser } from "../components/zul/VaultBrowser";
import { KnowledgeSphereClient } from "../components/zul/KnowledgeSphereClient";
import { DiveHUD } from "../components/zul/DiveHUD";

export const Route = createFileRoute("/vault")({
  head: () => ({
    meta: [
      { title: "ZUL · Vault" },
      { name: "description", content: "The vault, from outside. Every markdown note as a neuron, every wikilink an axon." },
    ],
  }),
  component: VaultPage,
});

function VaultPage() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-8 sm:py-10">
      <header className="mb-6">
        <div className="label-tactical">02 · VAULT</div>
        <h1 className="serif-display text-3xl sm:text-4xl text-bone mt-2">The mind, from outside.</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Markdown is the memory. Each node a thought. Connected by lineage.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
        <VaultBrowser />
        <div className="panel panel-corners h-[60vh] sm:h-[70vh] relative overflow-hidden" data-lenis-prevent>
          <KnowledgeSphereClient />
          <DiveHUD />
          <div className="absolute top-3 left-4 right-4 z-10 label-tactical flex items-center gap-2 min-w-0">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-rust animate-pulse shrink-0" />
            <span className="text-bone shrink-0">cyberbrain</span>
            <span className="text-muted-foreground truncate hidden sm:inline">// dive link established</span>
          </div>
        </div>
      </div>
    </div>
  );
}
