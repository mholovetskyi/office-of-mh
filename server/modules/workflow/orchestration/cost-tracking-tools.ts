import type { DatabaseSync } from "node:sqlite";

// ── Provider cost estimation (per 1M tokens, USD) ────────────────────────────
const PROVIDER_COST_PER_M_TOKENS: Record<string, { input: number; output: number }> = {
  claude: { input: 3.0, output: 15.0 },
  codex: { input: 2.0, output: 8.0 },
  gemini: { input: 1.25, output: 5.0 },
  opencode: { input: 1.5, output: 6.0 },
  kimi: { input: 1.0, output: 4.0 },
  copilot: { input: 1.0, output: 4.0 },
  antigravity: { input: 2.0, output: 8.0 },
  api: { input: 3.0, output: 15.0 },
  picoclaw: { input: 0, output: 0 },
};

// Rough heuristic: ~4 chars per token for English text
const CHARS_PER_TOKEN = 4;

type CreateCostTrackingToolsDeps = {
  db: DatabaseSync;
  nowMs: () => number;
};

export function createCostTrackingTools(deps: CreateCostTrackingToolsDeps) {
  const { db, nowMs } = deps;

  /** Record cost & duration after a task completes */
  function recordTaskCompletion(taskId: string, exitCode: number): void {
    try {
      const task = db.prepare(
        "SELECT assigned_agent_id, started_at, project_id, workflow_pack_key FROM tasks WHERE id = ?",
      ).get(taskId) as {
        assigned_agent_id: string | null;
        started_at: number | null;
        project_id: string | null;
        workflow_pack_key: string | null;
      } | undefined;
      if (!task) return;

      const now = nowMs();
      const durationMs = task.started_at ? Math.max(0, now - task.started_at) : 0;

      // Look up agent's CLI provider for cost estimation
      let provider = "claude";
      if (task.assigned_agent_id) {
        const agent = db.prepare("SELECT cli_provider FROM agents WHERE id = ?").get(task.assigned_agent_id) as
          | { cli_provider: string }
          | undefined;
        if (agent?.cli_provider) provider = agent.cli_provider;
      }

      // Estimate tokens from log file size (rough heuristic)
      let estimatedInputTokens = 0;
      let estimatedOutputTokens = 0;
      try {
        const logs = db.prepare(
          "SELECT SUM(LENGTH(message)) AS total_chars FROM task_logs WHERE task_id = ?",
        ).get(taskId) as { total_chars: number | null } | undefined;
        const totalChars = logs?.total_chars ?? 0;
        // Approximate: 30% input, 70% output
        estimatedInputTokens = Math.round((totalChars * 0.3) / CHARS_PER_TOKEN);
        estimatedOutputTokens = Math.round((totalChars * 0.7) / CHARS_PER_TOKEN);
      } catch {
        // Log table might not have data
      }

      // Calculate cost
      const rates = PROVIDER_COST_PER_M_TOKENS[provider] ?? PROVIDER_COST_PER_M_TOKENS.claude;
      const costUsd =
        (estimatedInputTokens / 1_000_000) * rates.input +
        (estimatedOutputTokens / 1_000_000) * rates.output;

      // Update task
      db.prepare(`
        UPDATE tasks
        SET execution_duration_ms = ?,
            token_count_input = ?,
            token_count_output = ?,
            actual_cost_usd = ?
        WHERE id = ?
      `).run(durationMs, estimatedInputTokens, estimatedOutputTokens, costUsd, taskId);

      // Update agent aggregates
      if (task.assigned_agent_id) {
        const isSuccess = exitCode === 0 ? 1 : 0;
        db.prepare(`
          UPDATE agents
          SET total_cost_usd = total_cost_usd + ?,
              total_tokens_used = total_tokens_used + ?,
              total_execution_ms = total_execution_ms + ?,
              stats_tasks_done = stats_tasks_done + 1,
              last_active_at = ?,
              success_rate = CASE
                WHEN stats_tasks_done > 0
                  THEN (success_rate * stats_tasks_done + ?) / (stats_tasks_done + 1)
                ELSE ?
              END
          WHERE id = ?
        `).run(
          costUsd,
          estimatedInputTokens + estimatedOutputTokens,
          durationMs,
          now,
          isSuccess,
          isSuccess,
          task.assigned_agent_id,
        );
      }

      // Update project aggregates
      if (task.project_id) {
        db.prepare(`
          UPDATE projects
          SET total_cost_usd = total_cost_usd + ?,
              total_tasks_completed = total_tasks_completed + 1
          WHERE id = ?
        `).run(costUsd, task.project_id);
      }
    } catch (err) {
      console.error("[empire] recordTaskCompletion error:", err);
    }
  }

  /** Snapshot today's aggregated metrics for time-series charts */
  function snapshotDailyMetrics(): void {
    try {
      const dateKey = new Date().toISOString().slice(0, 10);
      const dayStartMs = new Date(dateKey + "T00:00:00Z").getTime();
      const dayEndMs = dayStartMs + 86_400_000;

      // Tasks completed today
      const taskStats = db.prepare(`
        SELECT COUNT(*) AS cnt,
               COALESCE(SUM(actual_cost_usd), 0) AS cost,
               COALESCE(SUM(token_count_input + token_count_output), 0) AS tokens,
               COALESCE(AVG(execution_duration_ms), 0) AS avg_duration
        FROM tasks
        WHERE status = 'done' AND completed_at >= ? AND completed_at < ?
      `).get(dayStartMs, dayEndMs) as {
        cnt: number;
        cost: number;
        tokens: number;
        avg_duration: number;
      };

      const upsert = db.prepare(`
        INSERT INTO empire_metrics_daily (date_key, metric_type, metric_key, metric_value)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(date_key, metric_type, metric_key) DO UPDATE SET metric_value = excluded.metric_value
      `);

      upsert.run(dateKey, "throughput", "tasks_completed", taskStats.cnt);
      upsert.run(dateKey, "cost", "total_cost", taskStats.cost);
      upsert.run(dateKey, "throughput", "total_tokens", taskStats.tokens);
      upsert.run(dateKey, "efficiency", "avg_duration_ms", taskStats.avg_duration);

      // Agent utilization (working / total)
      const agentStats = db.prepare(`
        SELECT COUNT(*) AS total,
               SUM(CASE WHEN status = 'working' THEN 1 ELSE 0 END) AS working
        FROM agents
      `).get() as { total: number; working: number };

      const utilization = agentStats.total > 0 ? agentStats.working / agentStats.total : 0;
      upsert.run(dateKey, "efficiency", "agent_utilization", utilization);
    } catch (err) {
      console.error("[empire] snapshotDailyMetrics error:", err);
    }
  }

  /** Get empire overview KPIs */
  function getEmpireOverview(): Record<string, unknown> {
    const now = nowMs();
    const todayStart = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z").getTime();
    const weekStart = todayStart - 6 * 86_400_000;
    const monthStart = todayStart - 29 * 86_400_000;

    const rangeQuery = (from: number, to: number) =>
      db.prepare(`
        SELECT COUNT(*) AS tasks,
               COALESCE(SUM(actual_cost_usd), 0) AS cost,
               COALESCE(AVG(execution_duration_ms), 0) AS avg_duration
        FROM tasks
        WHERE status = 'done' AND completed_at >= ? AND completed_at < ?
      `).get(from, to) as { tasks: number; cost: number; avg_duration: number };

    const today = rangeQuery(todayStart, now + 86_400_000);
    const week = rangeQuery(weekStart, now + 86_400_000);
    const month = rangeQuery(monthStart, now + 86_400_000);

    const total = db.prepare(`
      SELECT COUNT(*) AS tasks,
             COALESCE(SUM(actual_cost_usd), 0) AS cost,
             COALESCE(AVG(execution_duration_ms), 0) AS avg_duration
      FROM tasks WHERE status = 'done'
    `).get() as { tasks: number; cost: number; avg_duration: number };

    const agents = db.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'working' THEN 1 ELSE 0 END) AS working FROM agents").get() as { total: number; working: number };
    const successRate = db.prepare("SELECT AVG(success_rate) AS rate FROM agents WHERE stats_tasks_done > 0").get() as { rate: number | null };

    return {
      cost_today: Math.round(today.cost * 1000) / 1000,
      cost_week: Math.round(week.cost * 1000) / 1000,
      cost_month: Math.round(month.cost * 1000) / 1000,
      cost_total: Math.round(total.cost * 1000) / 1000,
      tasks_today: today.tasks,
      tasks_week: week.tasks,
      tasks_month: month.tasks,
      tasks_total: total.tasks,
      avg_duration_ms: Math.round(total.avg_duration),
      utilization_pct: agents.total > 0 ? Math.round((agents.working / agents.total) * 100) : 0,
      success_rate: Math.round((successRate.rate ?? 1) * 100),
    };
  }

  /** Get per-agent efficiency metrics */
  function getAgentLeaderboard(): Array<Record<string, unknown>> {
    const rows = db.prepare(`
      SELECT a.id, a.name, a.name_ko, a.sprite_number, a.cli_provider,
             a.stats_tasks_done, a.total_cost_usd, a.total_tokens_used,
             a.total_execution_ms, a.success_rate, a.last_active_at,
             COALESCE(d.name, '') AS department_name,
             COALESCE(d.name_ko, '') AS department_name_ko
      FROM agents a
      LEFT JOIN departments d ON d.id = a.department_id
      ORDER BY a.stats_tasks_done DESC, a.total_cost_usd ASC
    `).all() as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      ...r,
      cost_per_task: (r.stats_tasks_done as number) > 0
        ? Math.round(((r.total_cost_usd as number) / (r.stats_tasks_done as number)) * 1000) / 1000
        : 0,
      avg_duration_ms: (r.stats_tasks_done as number) > 0
        ? Math.round((r.total_execution_ms as number) / (r.stats_tasks_done as number))
        : 0,
    }));
  }

  /** Get per-project metrics */
  function getProjectPortfolio(): Array<Record<string, unknown>> {
    return db.prepare(`
      SELECT p.id, p.name, p.project_path, p.default_pack_key,
             p.total_cost_usd, p.total_tasks_completed,
             (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'in_progress') AS active_tasks,
             (SELECT COUNT(DISTINCT t.assigned_agent_id) FROM tasks t WHERE t.project_id = p.id AND t.status = 'in_progress') AS active_agents
      FROM projects p
      ORDER BY p.total_tasks_completed DESC
    `).all() as Array<Record<string, unknown>>;
  }

  /** Get cost breakdown by provider, department, pack */
  function getCostBreakdown(): Record<string, unknown> {
    const byProvider = db.prepare(`
      SELECT a.cli_provider AS provider,
             COALESCE(SUM(t.actual_cost_usd), 0) AS cost,
             COUNT(*) AS tasks
      FROM tasks t
      LEFT JOIN agents a ON a.id = t.assigned_agent_id
      WHERE t.status = 'done' AND t.actual_cost_usd > 0
      GROUP BY a.cli_provider
      ORDER BY cost DESC
    `).all();

    const byDepartment = db.prepare(`
      SELECT d.id, d.name, d.name_ko,
             COALESCE(SUM(t.actual_cost_usd), 0) AS cost,
             COUNT(*) AS tasks
      FROM tasks t
      LEFT JOIN departments d ON d.id = t.department_id
      WHERE t.status = 'done' AND t.actual_cost_usd > 0
      GROUP BY t.department_id
      ORDER BY cost DESC
    `).all();

    const byPack = db.prepare(`
      SELECT workflow_pack_key AS pack,
             COALESCE(SUM(actual_cost_usd), 0) AS cost,
             COUNT(*) AS tasks
      FROM tasks
      WHERE status = 'done' AND actual_cost_usd > 0
      GROUP BY workflow_pack_key
      ORDER BY cost DESC
    `).all();

    return { by_provider: byProvider, by_department: byDepartment, by_pack: byPack };
  }

  /** Get time-series data from daily snapshots */
  function getTimeline(
    granularity: "day" | "week" = "day",
    from?: string,
    to?: string,
  ): Array<Record<string, unknown>> {
    const fromDate = from ?? new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
    const toDate = to ?? new Date().toISOString().slice(0, 10);

    if (granularity === "week") {
      // Aggregate by ISO week
      const rows = db.prepare(`
        SELECT
          SUBSTR(date_key, 1, 4) || '-W' || PRINTF('%02d', (CAST(JULIANDAY(date_key) - JULIANDAY(SUBSTR(date_key,1,4)||'-01-01') AS INT) / 7) + 1) AS period,
          metric_key,
          SUM(metric_value) AS value
        FROM empire_metrics_daily
        WHERE date_key >= ? AND date_key <= ?
          AND metric_type IN ('cost', 'throughput')
        GROUP BY period, metric_key
        ORDER BY period ASC
      `).all(fromDate, toDate) as Array<{ period: string; metric_key: string; value: number }>;

      // Pivot into {period, cost, tasks, tokens}
      const map = new Map<string, Record<string, unknown>>();
      for (const r of rows) {
        const entry = map.get(r.period) ?? { date: r.period, cost: 0, tasks: 0, tokens: 0 };
        if (r.metric_key === "total_cost") entry.cost = Math.round(r.value * 1000) / 1000;
        if (r.metric_key === "tasks_completed") entry.tasks = r.value;
        if (r.metric_key === "total_tokens") entry.tokens = r.value;
        map.set(r.period, entry);
      }
      return [...map.values()];
    }

    // Daily granularity
    const rows = db.prepare(`
      SELECT date_key, metric_key, metric_value
      FROM empire_metrics_daily
      WHERE date_key >= ? AND date_key <= ?
        AND metric_type IN ('cost', 'throughput')
      ORDER BY date_key ASC
    `).all(fromDate, toDate) as Array<{ date_key: string; metric_key: string; metric_value: number }>;

    const map = new Map<string, Record<string, unknown>>();
    for (const r of rows) {
      const entry = map.get(r.date_key) ?? { date: r.date_key, cost: 0, tasks: 0, tokens: 0 };
      if (r.metric_key === "total_cost") entry.cost = Math.round(r.metric_value * 1000) / 1000;
      if (r.metric_key === "tasks_completed") entry.tasks = r.metric_value;
      if (r.metric_key === "total_tokens") entry.tokens = r.metric_value;
      map.set(r.date_key, entry);
    }
    return [...map.values()];
  }

  return {
    recordTaskCompletion,
    snapshotDailyMetrics,
    getEmpireOverview,
    getAgentLeaderboard,
    getProjectPortfolio,
    getCostBreakdown,
    getTimeline,
  };
}
