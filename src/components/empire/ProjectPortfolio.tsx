import { useI18n } from "../../i18n";
import type { ProjectMetric } from "../../api";

interface Props {
  projects: ProjectMetric[];
}

function fmtUsd(v: number): string {
  if (v >= 1000) return `$${(v / 1000).toFixed(1)}k`;
  if (v >= 1) return `$${v.toFixed(2)}`;
  if (v > 0) return `$${v.toFixed(3)}`;
  return "$0";
}

const PACK_ICONS: Record<string, string> = {
  development: "💻",
  report: "📄",
  web_research_report: "🌐",
  novel: "📖",
  video_preprod: "🎬",
  roleplay: "🎭",
};

export default function ProjectPortfolio({ projects }: Props) {
  const { t } = useI18n();

  if (projects.length === 0) return null;

  return (
    <div
      className="rounded-xl"
      style={{ background: "var(--th-bg-surface)", border: "1px solid var(--th-border)" }}
    >
      <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--th-border)" }}>
        <h3 className="text-sm font-semibold" style={{ color: "var(--th-text-heading)" }}>
          {t({ ko: "프로젝트 포트폴리오", en: "Project Portfolio", ja: "プロジェクトポートフォリオ", zh: "项目组合" })}
        </h3>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => {
          const costPerTask = p.total_tasks_completed > 0 ? p.total_cost_usd / p.total_tasks_completed : 0;
          const efficiency = costPerTask < 0.01 ? "green" : costPerTask < 0.1 ? "amber" : "red";
          const dotColor = efficiency === "green" ? "#10b981" : efficiency === "amber" ? "#f59e0b" : "#ef4444";

          return (
            <div
              key={p.id}
              className="rounded-lg p-3 transition-shadow hover:shadow-sm"
              style={{ border: "1px solid var(--th-border)", background: "var(--th-bg-elevated)" }}
            >
              <div className="mb-2 flex items-center gap-2">
                <span>{PACK_ICONS[p.default_pack_key] ?? "📦"}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium" style={{ color: "var(--th-text-primary)" }}>
                    {p.name}
                  </div>
                </div>
                <div className="h-2.5 w-2.5 rounded-full" style={{ background: dotColor }} title={`ROI: ${efficiency}`} />
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <div style={{ color: "var(--th-text-muted)" }}>
                    {t({ ko: "비용", en: "Cost", ja: "コスト", zh: "成本" })}
                  </div>
                  <div className="font-medium" style={{ color: "var(--th-text-primary)" }}>
                    {fmtUsd(p.total_cost_usd)}
                  </div>
                </div>
                <div>
                  <div style={{ color: "var(--th-text-muted)" }}>
                    {t({ ko: "완료", en: "Done", ja: "完了", zh: "完成" })}
                  </div>
                  <div className="font-medium" style={{ color: "var(--th-text-primary)" }}>
                    {p.total_tasks_completed}
                  </div>
                </div>
                <div>
                  <div style={{ color: "var(--th-text-muted)" }}>
                    {t({ ko: "진행중", en: "Active", ja: "進行中", zh: "进行中" })}
                  </div>
                  <div className="font-medium" style={{ color: "var(--th-text-primary)" }}>
                    {p.active_tasks}
                  </div>
                </div>
                <div>
                  <div style={{ color: "var(--th-text-muted)" }}>
                    {t({ ko: "에이전트", en: "Agents", ja: "エージェント", zh: "代理" })}
                  </div>
                  <div className="font-medium" style={{ color: "var(--th-text-primary)" }}>
                    {p.active_agents}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
