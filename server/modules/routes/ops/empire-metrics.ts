import type { RuntimeContext } from "../../../types/runtime-context.ts";
import { createCostTrackingTools } from "../../workflow/orchestration/cost-tracking-tools.ts";

export function registerEmpireMetricsRoutes(ctx: RuntimeContext): void {
  const { app, db, nowMs } = ctx;
  const { getEmpireOverview, getAgentLeaderboard, getProjectPortfolio, getCostBreakdown, getTimeline } =
    createCostTrackingTools({ db, nowMs });

  app.get("/api/empire/overview", (_req, res) => {
    try {
      res.json({ ok: true, ...getEmpireOverview() });
    } catch (err) {
      console.error("[empire] overview error:", err);
      res.status(500).json({ ok: false, error: "Failed to fetch empire overview" });
    }
  });

  app.get("/api/empire/agents", (_req, res) => {
    try {
      res.json({ ok: true, agents: getAgentLeaderboard() });
    } catch (err) {
      console.error("[empire] agents error:", err);
      res.status(500).json({ ok: false, error: "Failed to fetch agent metrics" });
    }
  });

  app.get("/api/empire/projects", (_req, res) => {
    try {
      res.json({ ok: true, projects: getProjectPortfolio() });
    } catch (err) {
      console.error("[empire] projects error:", err);
      res.status(500).json({ ok: false, error: "Failed to fetch project metrics" });
    }
  });

  app.get("/api/empire/cost-breakdown", (_req, res) => {
    try {
      res.json({ ok: true, ...getCostBreakdown() });
    } catch (err) {
      console.error("[empire] cost-breakdown error:", err);
      res.status(500).json({ ok: false, error: "Failed to fetch cost breakdown" });
    }
  });

  app.get("/api/empire/timeline", (req, res) => {
    try {
      const granularity = req.query.granularity === "week" ? "week" : "day";
      const from = typeof req.query.from === "string" ? req.query.from : undefined;
      const to = typeof req.query.to === "string" ? req.query.to : undefined;
      res.json({ ok: true, timeline: getTimeline(granularity, from, to) });
    } catch (err) {
      console.error("[empire] timeline error:", err);
      res.status(500).json({ ok: false, error: "Failed to fetch timeline" });
    }
  });
}
