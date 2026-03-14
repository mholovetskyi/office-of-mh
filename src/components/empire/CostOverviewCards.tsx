import { useI18n } from "../../i18n";
import type { EmpireOverview } from "../../api";

interface Props {
  overview: EmpireOverview;
}

function fmtUsd(value: number): string {
  if (value >= 1000) return `$${(value / 1000).toFixed(1)}k`;
  if (value >= 1) return `$${value.toFixed(2)}`;
  if (value > 0) return `$${value.toFixed(3)}`;
  return "$0.00";
}

function fmtDuration(ms: number): string {
  if (ms <= 0) return "-";
  const s = ms / 1000;
  if (s < 60) return `${Math.round(s)}s`;
  const m = s / 60;
  if (m < 60) return `${m.toFixed(1)}m`;
  const h = m / 60;
  return `${h.toFixed(1)}h`;
}

export default function CostOverviewCards({ overview }: Props) {
  const { t } = useI18n();

  const cards = [
    {
      label: t({ ko: "오늘", en: "Today", ja: "今日", zh: "今天" }),
      cost: overview.cost_today,
      tasks: overview.tasks_today,
      accent: "var(--th-accent, #3b82f6)",
    },
    {
      label: t({ ko: "이번 주", en: "This Week", ja: "今週", zh: "本周" }),
      cost: overview.cost_week,
      tasks: overview.tasks_week,
      accent: "#8b5cf6",
    },
    {
      label: t({ ko: "이번 달", en: "This Month", ja: "今月", zh: "本月" }),
      cost: overview.cost_month,
      tasks: overview.tasks_month,
      accent: "#f59e0b",
    },
    {
      label: t({ ko: "전체", en: "Total", ja: "合計", zh: "总计" }),
      cost: overview.cost_total,
      tasks: overview.tasks_total,
      accent: "#10b981",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((c) => (
        <div
          key={c.label}
          className="rounded-xl p-4 transition-shadow hover:shadow-md"
          style={{
            background: "var(--th-bg-surface)",
            border: "1px solid var(--th-border)",
          }}
        >
          <div className="mb-1 text-[10px] font-medium uppercase tracking-wider" style={{ color: "var(--th-text-muted)" }}>
            {c.label}
          </div>
          <div className="text-xl font-bold" style={{ color: c.accent }}>
            {fmtUsd(c.cost)}
          </div>
          <div className="mt-1 text-xs" style={{ color: "var(--th-text-secondary)" }}>
            {c.tasks} {t({ ko: "작업", en: "tasks", ja: "タスク", zh: "任务" })}
          </div>
        </div>
      ))}

      {/* Extra KPI row */}
      <div
        className="col-span-2 flex items-center justify-between rounded-xl px-4 py-3 lg:col-span-2"
        style={{ background: "var(--th-bg-surface)", border: "1px solid var(--th-border)" }}
      >
        <div>
          <div className="text-[10px] font-medium uppercase tracking-wider" style={{ color: "var(--th-text-muted)" }}>
            {t({ ko: "평균 소요시간", en: "Avg Duration", ja: "平均所要時間", zh: "平均耗时" })}
          </div>
          <div className="text-lg font-bold" style={{ color: "var(--th-text-heading)" }}>
            {fmtDuration(overview.avg_duration_ms)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] font-medium uppercase tracking-wider" style={{ color: "var(--th-text-muted)" }}>
            {t({ ko: "가동률", en: "Utilization", ja: "稼働率", zh: "利用率" })}
          </div>
          <div className="text-lg font-bold" style={{ color: "var(--th-text-heading)" }}>
            {overview.utilization_pct}%
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] font-medium uppercase tracking-wider" style={{ color: "var(--th-text-muted)" }}>
            {t({ ko: "성공률", en: "Success Rate", ja: "成功率", zh: "成功率" })}
          </div>
          <div className="text-lg font-bold" style={{ color: overview.success_rate >= 80 ? "#10b981" : "#f59e0b" }}>
            {overview.success_rate}%
          </div>
        </div>
      </div>
    </div>
  );
}
