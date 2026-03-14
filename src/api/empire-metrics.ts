import { request } from "./core";

export interface EmpireOverview {
  cost_today: number;
  cost_week: number;
  cost_month: number;
  cost_total: number;
  tasks_today: number;
  tasks_week: number;
  tasks_month: number;
  tasks_total: number;
  avg_duration_ms: number;
  utilization_pct: number;
  success_rate: number;
}

export interface AgentMetric {
  id: string;
  name: string;
  name_ko: string;
  sprite_number: number | null;
  cli_provider: string;
  stats_tasks_done: number;
  total_cost_usd: number;
  total_tokens_used: number;
  total_execution_ms: number;
  success_rate: number;
  last_active_at: number | null;
  department_name: string;
  department_name_ko: string;
  cost_per_task: number;
  avg_duration_ms: number;
}

export interface ProjectMetric {
  id: string;
  name: string;
  project_path: string;
  default_pack_key: string;
  total_cost_usd: number;
  total_tasks_completed: number;
  active_tasks: number;
  active_agents: number;
}

export interface TimelinePoint {
  date: string;
  cost: number;
  tasks: number;
  tokens: number;
}

export interface CostBreakdownItem {
  provider?: string;
  id?: string;
  name?: string;
  name_ko?: string;
  pack?: string;
  cost: number;
  tasks: number;
}

export interface CostBreakdown {
  by_provider: CostBreakdownItem[];
  by_department: CostBreakdownItem[];
  by_pack: CostBreakdownItem[];
}

export async function getEmpireOverview(): Promise<EmpireOverview> {
  const j = await request<{ ok: boolean } & EmpireOverview>("/api/empire/overview");
  return j;
}

export async function getAgentMetrics(): Promise<AgentMetric[]> {
  const j = await request<{ ok: boolean; agents: AgentMetric[] }>("/api/empire/agents");
  return j.agents;
}

export async function getProjectMetrics(): Promise<ProjectMetric[]> {
  const j = await request<{ ok: boolean; projects: ProjectMetric[] }>("/api/empire/projects");
  return j.projects;
}

export async function getEmpireTimeline(
  granularity: "day" | "week" = "day",
  from?: string,
  to?: string,
): Promise<TimelinePoint[]> {
  let url = `/api/empire/timeline?granularity=${granularity}`;
  if (from) url += `&from=${from}`;
  if (to) url += `&to=${to}`;
  const j = await request<{ ok: boolean; timeline: TimelinePoint[] }>(url);
  return j.timeline;
}

export async function getCostBreakdown(): Promise<CostBreakdown> {
  const j = await request<{ ok: boolean } & CostBreakdown>("/api/empire/cost-breakdown");
  return j;
}
