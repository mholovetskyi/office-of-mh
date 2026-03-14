import { useMemo, useState } from "react";
import { useI18n } from "../../i18n";
import type { AgentMetric } from "../../api";

interface Props {
  agents: AgentMetric[];
}

type SortKey = "stats_tasks_done" | "total_cost_usd" | "cost_per_task" | "avg_duration_ms" | "success_rate";

function fmtUsd(v: number): string {
  if (v >= 1000) return `$${(v / 1000).toFixed(1)}k`;
  if (v >= 1) return `$${v.toFixed(2)}`;
  if (v > 0) return `$${v.toFixed(3)}`;
  return "$0";
}

function fmtDuration(ms: number): string {
  if (ms <= 0) return "-";
  const s = ms / 1000;
  if (s < 60) return `${Math.round(s)}s`;
  return `${(s / 60).toFixed(1)}m`;
}

const MEDALS = ["🥇", "🥈", "🥉"];

export default function AgentLeaderboard({ agents }: Props) {
  const { t, language } = useI18n();
  const [sortKey, setSortKey] = useState<SortKey>("stats_tasks_done");
  const [sortAsc, setSortAsc] = useState(false);

  const sorted = useMemo(() => {
    const list = [...agents];
    list.sort((a, b) => {
      const va = a[sortKey] as number;
      const vb = b[sortKey] as number;
      return sortAsc ? va - vb : vb - va;
    });
    return list;
  }, [agents, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(false); }
  };

  const cols: { key: SortKey; label: string; align?: string }[] = [
    { key: "stats_tasks_done", label: t({ ko: "완료", en: "Done", ja: "完了", zh: "完成" }) },
    { key: "total_cost_usd", label: t({ ko: "비용", en: "Cost", ja: "コスト", zh: "成本" }) },
    { key: "cost_per_task", label: t({ ko: "단가", en: "$/Task", ja: "単価", zh: "单价" }) },
    { key: "avg_duration_ms", label: t({ ko: "평균", en: "Avg", ja: "平均", zh: "平均" }) },
    { key: "success_rate", label: t({ ko: "성공", en: "Rate", ja: "成功", zh: "成功" }) },
  ];

  return (
    <div
      className="rounded-xl"
      style={{ background: "var(--th-bg-surface)", border: "1px solid var(--th-border)" }}
    >
      <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--th-border)" }}>
        <h3 className="text-sm font-semibold" style={{ color: "var(--th-text-heading)" }}>
          {t({ ko: "에이전트 리더보드", en: "Agent Leaderboard", ja: "エージェントリーダーボード", zh: "代理排行榜" })}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr style={{ borderBottom: "1px solid var(--th-border)" }}>
              <th className="px-3 py-2 text-left font-medium" style={{ color: "var(--th-text-muted)" }}>#</th>
              <th className="px-3 py-2 text-left font-medium" style={{ color: "var(--th-text-muted)" }}>
                {t({ ko: "에이전트", en: "Agent", ja: "エージェント", zh: "代理" })}
              </th>
              {cols.map((c) => (
                <th
                  key={c.key}
                  className="cursor-pointer px-3 py-2 text-right font-medium transition hover:opacity-70"
                  style={{ color: sortKey === c.key ? "var(--th-text-heading)" : "var(--th-text-muted)" }}
                  onClick={() => handleSort(c.key)}
                >
                  {c.label} {sortKey === c.key ? (sortAsc ? "▲" : "▼") : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((a, i) => (
              <tr
                key={a.id}
                className="transition hover:opacity-80"
                style={{ borderBottom: i < sorted.length - 1 ? "1px solid var(--th-border)" : undefined }}
              >
                <td className="px-3 py-2" style={{ color: "var(--th-text-muted)" }}>
                  {i < 3 ? MEDALS[i] : i + 1}
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    {a.sprite_number ? (
                      <img
                        src={`/sprites/${a.sprite_number}-D-1.png`}
                        alt=""
                        className="h-5 w-5 rounded-full object-cover"
                        style={{ imageRendering: "pixelated" }}
                      />
                    ) : (
                      <span className="text-sm">🤖</span>
                    )}
                    <div>
                      <div className="font-medium" style={{ color: "var(--th-text-primary)" }}>
                        {language === "ko" ? a.name_ko || a.name : a.name}
                      </div>
                      <div className="text-[10px]" style={{ color: "var(--th-text-muted)" }}>
                        {a.cli_provider}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2 text-right font-medium" style={{ color: "var(--th-text-primary)" }}>
                  {a.stats_tasks_done}
                </td>
                <td className="px-3 py-2 text-right" style={{ color: "var(--th-text-secondary)" }}>
                  {fmtUsd(a.total_cost_usd)}
                </td>
                <td className="px-3 py-2 text-right" style={{ color: "var(--th-text-secondary)" }}>
                  {fmtUsd(a.cost_per_task)}
                </td>
                <td className="px-3 py-2 text-right" style={{ color: "var(--th-text-secondary)" }}>
                  {fmtDuration(a.avg_duration_ms)}
                </td>
                <td className="px-3 py-2 text-right">
                  <span
                    className="inline-block rounded-full px-1.5 py-0.5 text-[10px] font-medium"
                    style={{
                      background: a.success_rate >= 0.8 ? "rgba(16,185,129,0.15)" : "rgba(245,158,11,0.15)",
                      color: a.success_rate >= 0.8 ? "#10b981" : "#f59e0b",
                    }}
                  >
                    {Math.round(a.success_rate * 100)}%
                  </span>
                </td>
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center" style={{ color: "var(--th-text-muted)" }}>
                  {t({ ko: "에이전트 없음", en: "No agents", ja: "エージェントなし", zh: "无代理" })}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
