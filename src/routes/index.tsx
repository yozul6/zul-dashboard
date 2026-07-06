import { createFileRoute } from "@tanstack/react-router";
import { StatusBar } from "../components/zul/StatusBar";
import { EmailBriefing } from "../components/zul/EmailBriefing";
import { CalendarPanel } from "../components/zul/CalendarPanel";
import { GoalsPanel } from "../components/zul/GoalsPanel";
import { TaskQueuePanel } from "../components/zul/TaskQueuePanel";
import { ReflectionLog } from "../components/zul/ReflectionLog";
import { ActivityFeed } from "../components/zul/ActivityFeed";
import { ToolBreakdown } from "../components/zul/ToolBreakdown";
import { MemoryFacts } from "../components/zul/MemoryFacts";
import { CognitionPanel } from "../components/zul/CognitionPanel";
import { AutonomyPanel } from "../components/zul/AutonomyPanel";
import { HeroStage } from "../components/zul/HeroStage";
import { ScrollReveal } from "../components/zul/ScrollReveal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ZUL · Overview" },
      { name: "description", content: "Wake the machine. Read the wire." },
    ],
  }),
  component: Overview,
});

function Overview() {
  return (
    <div className="space-y-16 pb-24">
      <HeroStage />

      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 space-y-10">
        <ScrollReveal>
          <StatusBar />
        </ScrollReveal>

        <div id="section-network" className="scroll-mt-24">
          <ScrollReveal delay={60}>
            <CognitionPanel />
          </ScrollReveal>
        </div>

        <div id="section-autonomy" className="scroll-mt-24">
          <ScrollReveal delay={80}>
            <AutonomyPanel />
          </ScrollReveal>
        </div>

        {/* Intent layer: goals + queue. Why he acts, and what's next. */}
        <div id="section-intent" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <ScrollReveal y={40}><GoalsPanel /></ScrollReveal>
          </div>
          <div>
            <ScrollReveal y={40} delay={80}><TaskQueuePanel /></ScrollReveal>
          </div>
        </div>

        {/* External clocks: inbox + calendar. */}
        <div id="section-inbox" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <ScrollReveal y={40}><EmailBriefing /></ScrollReveal>
          </div>
          <div>
            <ScrollReveal y={40} delay={80}><CalendarPanel /></ScrollReveal>
          </div>
        </div>

        {/* Reflex + reflection + memory. */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <ScrollReveal y={40}><ActivityFeed /></ScrollReveal>
            <ScrollReveal y={40} delay={80}><ReflectionLog /></ScrollReveal>
          </div>
          <div className="space-y-8">
            <ScrollReveal y={40} delay={40}><ToolBreakdown /></ScrollReveal>
            <div id="section-memory" className="scroll-mt-24">
              <ScrollReveal y={40} delay={120}><MemoryFacts /></ScrollReveal>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
