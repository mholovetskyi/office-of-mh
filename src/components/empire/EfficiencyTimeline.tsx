import { useI18n } from "../../i18n";
import type { TimelinePoint } from "../../api";

interface Props {
  timeline: TimelinePoint[];
}

export default function EfficiencyTimeline({ timeline }: Props) {
  const { t } = useI18n();

  if (timeline.length === 0) {
    return (
      <div
        className="rounded-xl p-6 text-center"
        style={{ background: "var(--th-bg-surface)", border: "1px solid var(--th-border)" }}
      >
        <div className="text-sm" style={{ color: "var(--th-text-muted)" }}>
          {t({
            ko: "아직 시계열 데이터가 없습니다. 작업이 완료되면 여기에 표시됩니다.",
            en: "No timeline data yet. Complete some tasks to see trends here.",
            ja: "まだ時系列データがありません。タスクが完了すると表示されます。",
            zh: "暂无时间序列数据。完成一些任务后将在此显示趋势。",
          })}
        </div>
      </div>
    );
  }

  const W = 700;
  const H = 200;
  const PAD = { top: 20, right: 40, bottom: 30, left: 50 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const maxCost = Math.max(...timeline.map((p) => p.cost), 0.001);
  const maxTasks = Math.max(...timeline.map((p) => p.tasks), 1);

  const costPoints = timeline
    .map((p, i) => {
      const x = PAD.left + (i / Math.max(timeline.length - 1, 1)) * plotW;
      const y = PAD.top + plotH - (p.cost / maxCost) * plotH;
      return `${x},${y}`;
    })
    .join(" ");

  const taskPoints = timeline
    .map((p, i) => {
      const x = PAD.left + (i / Math.max(timeline.length - 1, 1)) * plotW;
      const y = PAD.top + plotH - (p.tasks / maxTasks) * plotH;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div
      className="rounded-xl p-4"
      style={{ background: "var(--th-bg-surface)", border: "1px solid var(--th-border)" }}
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: "var(--th-text-heading)" }}>
          {t({ ko: "효율 타임라인", en: "Efficiency Timeline", ja: "効率タイムライン", zh: "效率时间线" })}
        </h3>
        <div className="flex items-center gap-4 text-[10px]" style={{ color: "var(--th-text-muted)" }}>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-4 rounded" style={{ background: "#f59e0b" }} />
            {t({ ko: "비용", en: "Cost", ja: "コスト", zh: "成本" })}
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-4 rounded" style={{ background: "#3b82f6" }} />
            {t({ ko: "완료 수", en: "Tasks", ja: "タスク数", zh: "任务数" })}
          </span>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxHeight: 220 }}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const y = PAD.top + plotH * (1 - frac);
          return (
            <line
              key={frac}
              x1={PAD.left}
              y1={y}
              x2={W - PAD.right}
              y2={y}
              stroke="var(--th-border)"
              strokeWidth={0.5}
            />
          );
        })}
        {/* Cost line */}
        <polyline fill="none" stroke="#f59e0b" strokeWidth={2} points={costPoints} strokeLinejoin="round" />
        {/* Tasks line */}
        <polyline fill="none" stroke="#3b82f6" strokeWidth={2} points={taskPoints} strokeLinejoin="round" />
        {/* X-axis labels */}
        {timeline.length <= 14
          ? timeline.map((p, i) => {
              const x = PAD.left + (i / Math.max(timeline.length - 1, 1)) * plotW;
              return (
                <text
                  key={p.date}
                  x={x}
                  y={H - 5}
                  textAnchor="middle"
                  fill="var(--th-text-muted)"
                  fontSize={9}
                >
                  {p.date.slice(5)}
                </text>
              );
            })
          : [0, Math.floor(timeline.length / 2), timeline.length - 1].map((idx) => {
              const p = timeline[idx];
              const x = PAD.left + (idx / Math.max(timeline.length - 1, 1)) * plotW;
              return (
                <text key={idx} x={x} y={H - 5} textAnchor="middle" fill="var(--th-text-muted)" fontSize={9}>
                  {p.date.slice(5)}
                </text>
              );
            })}
        {/* Y-axis labels (cost) */}
        <text x={PAD.left - 4} y={PAD.top + 4} textAnchor="end" fill="#f59e0b" fontSize={9}>
          ${maxCost.toFixed(2)}
        </text>
        <text x={PAD.left - 4} y={PAD.top + plotH + 4} textAnchor="end" fill="#f59e0b" fontSize={9}>
          $0
        </text>
        {/* Y-axis labels (tasks) */}
        <text x={W - PAD.right + 4} y={PAD.top + 4} textAnchor="start" fill="#3b82f6" fontSize={9}>
          {maxTasks}
        </text>
        <text x={W - PAD.right + 4} y={PAD.top + plotH + 4} textAnchor="start" fill="#3b82f6" fontSize={9}>
          0
        </text>
        {/* Dots */}
        {timeline.map((p, i) => {
          const x = PAD.left + (i / Math.max(timeline.length - 1, 1)) * plotW;
          const yCost = PAD.top + plotH - (p.cost / maxCost) * plotH;
          const yTasks = PAD.top + plotH - (p.tasks / maxTasks) * plotH;
          return (
            <g key={i}>
              <circle cx={x} cy={yCost} r={2.5} fill="#f59e0b" />
              <circle cx={x} cy={yTasks} r={2.5} fill="#3b82f6" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
