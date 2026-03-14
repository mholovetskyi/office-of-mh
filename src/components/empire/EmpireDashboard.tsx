import { useEffect, useState } from "react";
import { useI18n } from "../../i18n";
import type { EmpireOverview, AgentMetric, ProjectMetric, TimelinePoint, CostBreakdown } from "../../api";
import { getEmpireOverview, getAgentMetrics, getProjectMetrics, getEmpireTimeline, getCostBreakdown } from "../../api";
import CostOverviewCards from "./CostOverviewCards";
import EfficiencyTimeline from "./EfficiencyTimeline";
import AgentLeaderboard from "./AgentLeaderboard";
import ProjectPortfolio from "./ProjectPortfolio";
import ProviderBreakdown from "./ProviderBreakdown";

export default function EmpireDashboard() {
  const { t } = useI18n();
  const [overview, setOverview] = useState<EmpireOverview | null>(null);
  const [agents, setAgents] = useState<AgentMetric[]>([]);
  const [projects, setProjects] = useState<ProjectMetric[]>([]);
  const [timeline, setTimeline] = useState<TimelinePoint[]>([]);
  const [breakdown, setBreakdown] = useState<CostBreakdown | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [ov, ag, pr, tl, bd] = await Promise.all([
          getEmpireOverview(),
          getAgentMetrics(),
          getProjectMetrics(),
          getEmpireTimeline("day"),
          getCostBreakdown(),
        ]);
        if (cancelled) return;
        setOverview(ov);
        setAgents(ag);
        setProjects(pr);
        setTimeline(tl);
        setBreakdown(bd);
      } catch (err) {
        console.error("[empire] load error:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    const interval = setInterval(load, 30_000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  const title = t({
    ko: "제국 사령부",
    en: "Empire Command Center",
    ja: "エンパイア司令部",
    zh: "帝国指挥中心",
  });

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center" style={{ color: "var(--th-text-muted)" }}>
        <div className="text-center">
          <div className="text-3xl mb-2">👑</div>
          <div className="text-sm">{t({ ko: "로딩 중...", en: "Loading...", ja: "読み込み中...", zh: "加载中..." })}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <span className="text-2xl">👑</span>
          <div>
            <h2 className="text-xl font-bold" style={{ color: "var(--th-text-heading)" }}>{title}</h2>
            <p className="text-xs" style={{ color: "var(--th-text-muted)" }}>
              {t({
                ko: "AI 에이전트 팀의 비용, 성과, 효율을 한눈에",
                en: "Cost, performance & efficiency of your AI agent team at a glance",
                ja: "AIエージェントチームのコスト・成果・効率を一目で",
                zh: "一目了然地查看AI代理团队的成本、绩效和效率",
              })}
            </p>
          </div>
        </div>

        {/* Cost KPI Cards */}
        {overview && <CostOverviewCards overview={overview} />}

        {/* Timeline Chart */}
        <EfficiencyTimeline timeline={timeline} />

        {/* Agent Leaderboard + Provider Breakdown */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <AgentLeaderboard agents={agents} />
          </div>
          <div>
            <ProviderBreakdown breakdown={breakdown} />
          </div>
        </div>

        {/* Project Portfolio */}
        <ProjectPortfolio projects={projects} />
      </div>
    </div>
  );
}
