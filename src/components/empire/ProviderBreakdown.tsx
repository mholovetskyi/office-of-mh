import { useI18n } from "../../i18n";
import type { CostBreakdown } from "../../api";

interface Props {
  breakdown: CostBreakdown | null;
}

const PROVIDER_COLORS: Record<string, string> = {
  claude: "#d97706",
  codex: "#10b981",
  gemini: "#6366f1",
  picoclaw: "#ec4899",
  copilot: "#3b82f6",
  api: "#8b5cf6",
  unknown: "#64748b",
};

function fmtUsd(v: number): string {
  if (v >= 1000) return `$${(v / 1000).toFixed(1)}k`;
  if (v >= 1) return `$${v.toFixed(2)}`;
  if (v > 0) return `$${v.toFixed(3)}`;
  return "$0";
}

export default function ProviderBreakdown({ breakdown }: Props) {
  const { t } = useI18n();

  const providers = breakdown?.by_provider ?? [];
  const totalCost = providers.reduce((s, p) => s + (p.cost ?? 0), 0);

  return (
    <div
      className="rounded-xl"
      style={{ background: "var(--th-bg-surface)", border: "1px solid var(--th-border)" }}
    >
      <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--th-border)" }}>
        <h3 className="text-sm font-semibold" style={{ color: "var(--th-text-heading)" }}>
          {t({ ko: "제공자별 비용", en: "Cost by Provider", ja: "プロバイダー別コスト", zh: "按提供商成本" })}
        </h3>
      </div>
      <div className="p-4 space-y-3">
        {providers.length === 0 ? (
          <div className="py-6 text-center text-xs" style={{ color: "var(--th-text-muted)" }}>
            {t({ ko: "데이터 없음", en: "No data yet", ja: "データなし", zh: "暂无数据" })}
          </div>
        ) : (
          <>
            {/* Stacked bar */}
            <div className="flex h-5 w-full overflow-hidden rounded-full" style={{ background: "var(--th-bg-elevated)" }}>
              {providers.map((p) => {
                const pct = totalCost > 0 ? (p.cost / totalCost) * 100 : 0;
                if (pct < 0.5) return null;
                return (
                  <div
                    key={p.provider}
                    style={{
                      width: `${pct}%`,
                      background: PROVIDER_COLORS[p.provider] ?? PROVIDER_COLORS.unknown,
                    }}
                    title={`${p.provider}: ${fmtUsd(p.cost)} (${pct.toFixed(1)}%)`}
                  />
                );
              })}
            </div>

            {/* Legend */}
            <div className="space-y-2">
              {providers.map((p) => {
                const pct = totalCost > 0 ? (p.cost / totalCost) * 100 : 0;
                return (
                  <div key={p.provider} className="flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ background: PROVIDER_COLORS[p.provider] ?? PROVIDER_COLORS.unknown }}
                      />
                      <span className="truncate" style={{ color: "var(--th-text-primary)" }}>
                        {p.provider}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-medium" style={{ color: "var(--th-text-primary)" }}>
                        {fmtUsd(p.cost)}
                      </span>
                      <span className="w-10 text-right" style={{ color: "var(--th-text-muted)" }}>
                        {pct.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Total */}
            <div
              className="flex items-center justify-between pt-2 text-xs font-semibold"
              style={{ borderTop: "1px solid var(--th-border)", color: "var(--th-text-heading)" }}
            >
              <span>{t({ ko: "총계", en: "Total", ja: "合計", zh: "总计" })}</span>
              <span>{fmtUsd(totalCost)}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
