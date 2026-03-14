/**
 * Seed realistic demo data into the Empire Command Center for LinkedIn demo.
 * Usage: node --experimental-sqlite scripts/seed-empire-demo.mjs
 */
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import path from "node:path";

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), "claw-empire.sqlite");
console.log(`[seed] Opening DB: ${DB_PATH}`);
const db = new DatabaseSync(DB_PATH);

const NOW = Date.now();
const DAY = 86_400_000;
const HOUR = 3_600_000;

// ── Helper ──────────────────────────────────────────────────────────────────
function rnd(min, max) { return Math.random() * (max - min) + min; }
function rndInt(min, max) { return Math.floor(rnd(min, max + 1)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// ── 1. Get existing agents ──────────────────────────────────────────────────
const agents = db.prepare("SELECT id, name, cli_provider, department_id FROM agents").all();
if (agents.length === 0) { console.error("[seed] No agents found. Aborting."); process.exit(1); }
console.log(`[seed] Found ${agents.length} agents`);

// ── 2. Get existing departments ─────────────────────────────────────────────
const depts = db.prepare("SELECT id, name FROM departments").all();
const deptIds = depts.map(d => d.id);
console.log(`[seed] Found ${depts.length} departments`);

// ── 3. Get existing projects ────────────────────────────────────────────────
const projects = db.prepare("SELECT id, name FROM projects").all();
console.log(`[seed] Found ${projects.length} projects`);

// ── 4. Define demo task templates ───────────────────────────────────────────
const TASK_TEMPLATES = [
  // Development
  // Valid task_type values: general, development, design, analysis, presentation, documentation
  // Development
  { title: "Implement OAuth2 login flow", type: "development", dept: "dev" },
  { title: "Fix WebSocket reconnection bug", type: "development", dept: "dev" },
  { title: "Add dark mode toggle component", type: "development", dept: "dev" },
  { title: "Refactor API error handling middleware", type: "development", dept: "dev" },
  { title: "Build drag-and-drop task board", type: "development", dept: "dev" },
  { title: "Optimize database query N+1 problem", type: "development", dept: "dev" },
  { title: "Create CSV export for analytics", type: "development", dept: "dev" },
  { title: "Implement rate limiting on API endpoints", type: "development", dept: "dev" },
  { title: "Add real-time notification system", type: "development", dept: "dev" },
  { title: "Build user onboarding wizard", type: "development", dept: "dev" },
  // Research
  { title: "Research competitor pricing models (Q1 2026)", type: "analysis", dept: "research" },
  { title: "Analyze LLM cost optimization strategies", type: "analysis", dept: "research" },
  { title: "Benchmark Gemini 2.5 vs Claude 4 for code generation", type: "analysis", dept: "research" },
  { title: "Market analysis: AI agent platforms landscape", type: "analysis", dept: "research" },
  { title: "Research vector DB options for RAG pipeline", type: "analysis", dept: "research" },
  // QA
  { title: "Write E2E tests for checkout flow", type: "development", dept: "qa" },
  { title: "Load test API under 1000 concurrent users", type: "analysis", dept: "qa" },
  { title: "Security audit: OWASP Top 10 scan", type: "analysis", dept: "qa" },
  { title: "Validate i18n translations (ko/ja/zh)", type: "general", dept: "qa" },
  // Architecture
  { title: "Design microservices migration plan", type: "design", dept: "arch" },
  { title: "Create system architecture diagram", type: "design", dept: "arch" },
  { title: "Evaluate edge deployment options", type: "analysis", dept: "arch" },
  // DevOps
  { title: "Set up CI/CD pipeline with GitHub Actions", type: "development", dept: "devops" },
  { title: "Configure auto-scaling for production", type: "development", dept: "devops" },
  { title: "Implement blue-green deployment strategy", type: "development", dept: "devops" },
  // Community
  { title: "Write technical blog post: Building with AI Agents", type: "documentation", dept: "community" },
  { title: "Create API documentation for v2 endpoints", type: "documentation", dept: "community" },
  { title: "Build interactive demo for product launch", type: "presentation", dept: "community" },
  // More dev tasks for volume
  { title: "Implement file upload with progress bar", type: "development", dept: "dev" },
  { title: "Add keyboard shortcuts system", type: "development", dept: "dev" },
  { title: "Build Markdown editor with live preview", type: "development", dept: "dev" },
  { title: "Create admin analytics dashboard", type: "development", dept: "dev" },
  { title: "Implement undo/redo history system", type: "development", dept: "dev" },
  { title: "Add multi-language spell checker", type: "development", dept: "dev" },
  { title: "Build email template designer", type: "design", dept: "dev" },
  { title: "Optimize image lazy loading pipeline", type: "development", dept: "dev" },
  { title: "Fix memory leak in WebSocket handler", type: "development", dept: "dev" },
  { title: "Implement SSO with Google Workspace", type: "development", dept: "dev" },
  { title: "Add PDF generation for reports", type: "development", dept: "dev" },
  { title: "Build workflow automation engine", type: "development", dept: "dev" },
  { title: "Create REST-to-GraphQL adapter layer", type: "development", dept: "dev" },
  { title: "Implement token refresh rotation", type: "development", dept: "dev" },
  { title: "Add semantic search for documentation", type: "development", dept: "dev" },
  { title: "Build A/B testing framework", type: "development", dept: "dev" },
  { title: "Research: Fine-tuning small models for code review", type: "analysis", dept: "research" },
  { title: "Create data pipeline for analytics ETL", type: "development", dept: "dev" },
];

// Map dept hints to actual department IDs
function findDeptId(hint) {
  const lower = hint.toLowerCase();
  const found = depts.find(d => {
    const n = (d.name || "").toLowerCase();
    if (lower === "dev" && (n.includes("dev") && !n.includes("ops"))) return true;
    if (lower === "research" && n.includes("research")) return true;
    if (lower === "qa" && (n.includes("qa") || n.includes("qc") || n.includes("quality"))) return true;
    if (lower === "arch" && n.includes("architect")) return true;
    if (lower === "devops" && n.includes("devops")) return true;
    if (lower === "community" && n.includes("community")) return true;
    return false;
  });
  return found ? found.id : pick(deptIds);
}

// Provider cost rates (per 1K tokens)
const COST_RATES = {
  claude: { input: 0.003, output: 0.015 },
  codex: { input: 0.002, output: 0.008 },
  gemini: { input: 0.00125, output: 0.005 },
  picoclaw: { input: 0, output: 0 },
  copilot: { input: 0.001, output: 0.004 },
};

// ── 5. Delete existing demo tasks (keep original tasks) ─────────────────────
db.exec("DELETE FROM tasks WHERE title LIKE '%[DEMO]%'");
db.exec("DELETE FROM empire_metrics_daily");
console.log("[seed] Cleared previous demo data");

// ── 6. Insert demo tasks spread over 30 days ───────────────────────────────
const upsertTask = db.prepare(`
  INSERT INTO tasks (id, title, description, department_id, assigned_agent_id, project_id,
    status, priority, task_type, workflow_pack_key, started_at, completed_at, created_at, updated_at,
    actual_cost_usd, estimated_cost_usd, token_count_input, token_count_output,
    execution_duration_ms, retry_count)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const taskRecords = [];
const PROVIDERS = ["claude", "claude", "claude", "codex", "gemini", "picoclaw", "picoclaw", "copilot"];

for (let i = 0; i < TASK_TEMPLATES.length; i++) {
  const tmpl = TASK_TEMPLATES[i];
  const id = randomUUID();
  const deptId = findDeptId(tmpl.dept);
  const agent = pick(agents.filter(a => a.department_id === deptId) || agents);
  const projectId = projects.length > 0 ? pick(projects).id : null;

  // Spread tasks over last 30 days
  // Force first 6 tasks to be today for strong "today" numbers
  const daysAgo = i < 6 ? 0 : rndInt(0, 29);
  const createdAt = NOW - (daysAgo * DAY) - rndInt(0, 12 * HOUR);
  const durationMs = rndInt(15_000, 420_000); // 15s to 7min
  const startedAt = createdAt + rndInt(1000, 30_000);
  const completedAt = startedAt + durationMs;

  // Determine status: 85% done, 5% in_progress, 5% review, 5% planned
  const roll = Math.random();
  let status, actualCompleted;
  if (roll < 0.85) { status = "done"; actualCompleted = completedAt; }
  else if (roll < 0.90) { status = "in_progress"; actualCompleted = null; }
  else if (roll < 0.95) { status = "review"; actualCompleted = null; }
  else { status = "planned"; actualCompleted = null; }

  // Cost calculation — use varied providers for realistic demo regardless of agent's actual provider
  const provider = pick(PROVIDERS)
  const rates = COST_RATES[provider] || COST_RATES.claude;
  const tokensInput = rndInt(800, 12000);
  const tokensOutput = rndInt(2000, 35000);
  const cost = (tokensInput / 1000) * rates.input + (tokensOutput / 1000) * rates.output;
  const actualCost = status === "done" ? Math.round(cost * 1000) / 1000 : 0;

  upsertTask.run(
    id,
    `[DEMO] ${tmpl.title}`,
    `Demo task: ${tmpl.title}. Auto-generated for Empire Dashboard showcase.`,
    deptId,
    agent.id,
    projectId,
    status,
    rndInt(1, 5),
    tmpl.type,
    "development",
    status !== "planned" ? startedAt : null,
    actualCompleted,
    createdAt,
    NOW,
    actualCost,
    Math.round(cost * 1.2 * 1000) / 1000,
    tokensInput,
    tokensOutput,
    status === "done" ? durationMs : 0,
    status === "done" && Math.random() < 0.15 ? rndInt(1, 3) : 0
  );

  taskRecords.push({ id, agent, provider, cost: actualCost, durationMs, status, tokensInput, tokensOutput, daysAgo, deptId });
}
console.log(`[seed] Inserted ${TASK_TEMPLATES.length} demo tasks`);

// ── 7. Update agent stats ───────────────────────────────────────────────────
const agentStats = {};
for (const t of taskRecords) {
  if (t.status !== "done") continue;
  if (!agentStats[t.agent.id]) {
    agentStats[t.agent.id] = { tasks: 0, cost: 0, tokens: 0, execMs: 0, successes: 0, total: 0 };
  }
  const s = agentStats[t.agent.id];
  s.tasks++;
  s.cost += t.cost;
  s.tokens += t.tokensInput + t.tokensOutput;
  s.execMs += t.durationMs;
  s.total++;
  s.successes += Math.random() < 0.92 ? 1 : 0; // 92% success rate
}

const updateAgent = db.prepare(`
  UPDATE agents SET
    stats_tasks_done = stats_tasks_done + ?,
    stats_xp = stats_xp + ?,
    total_cost_usd = ?,
    total_tokens_used = ?,
    total_execution_ms = ?,
    success_rate = ?,
    last_active_at = ?
  WHERE id = ?
`);

for (const [agentId, s] of Object.entries(agentStats)) {
  const successRate = s.total > 0 ? Math.round((s.successes / s.total) * 100) / 100 : 1.0;
  updateAgent.run(
    s.tasks,
    s.tasks * rndInt(80, 200), // XP
    Math.round(s.cost * 1000) / 1000,
    s.tokens,
    s.execMs,
    successRate,
    NOW - rndInt(0, 3 * HOUR),
    agentId
  );
}
console.log(`[seed] Updated ${Object.keys(agentStats).length} agent stats`);

// ── 7b. Diversify agent providers for realistic cost breakdown ──────────────
const DEMO_PROVIDERS = ["claude", "codex", "gemini", "copilot", "picoclaw"];
const updateProvider = db.prepare("UPDATE agents SET cli_provider = ? WHERE id = ?");
const agentIds = Object.keys(agentStats);
for (let i = 0; i < agentIds.length; i++) {
  const prov = DEMO_PROVIDERS[i % DEMO_PROVIDERS.length];
  updateProvider.run(prov, agentIds[i]);
}
console.log(`[seed] Diversified agent providers across ${DEMO_PROVIDERS.length} providers`);

// ── 8. Update project stats ─────────────────────────────────────────────────
if (projects.length > 0) {
  const doneTasks = taskRecords.filter(t => t.status === "done");
  const projectCost = {};
  for (const t of doneTasks) {
    for (const p of projects) {
      if (!projectCost[p.id]) projectCost[p.id] = { cost: 0, completed: 0 };
    }
    const pid = pick(projects).id;
    projectCost[pid].cost += t.cost;
    projectCost[pid].completed++;
  }
  const updateProject = db.prepare(
    "UPDATE projects SET total_cost_usd = ?, total_tasks_completed = ? WHERE id = ?"
  );
  for (const [pid, s] of Object.entries(projectCost)) {
    updateProject.run(Math.round(s.cost * 1000) / 1000, s.completed, pid);
  }
  console.log(`[seed] Updated ${projects.length} project stats`);
}

// ── 9. Seed 30-day timeline in empire_metrics_daily ─────────────────────────
const upsertMetric = db.prepare(`
  INSERT OR REPLACE INTO empire_metrics_daily (date_key, metric_type, metric_key, metric_value, created_at)
  VALUES (?, ?, ?, ?, ?)
`);

for (let d = 29; d >= 0; d--) {
  const date = new Date(NOW - d * DAY);
  const dateKey = date.toISOString().slice(0, 10);

  const dayTasks = taskRecords.filter(t => t.daysAgo === d && t.status === "done");
  const dayTaskCount = dayTasks.length || rndInt(0, 3);
  const dayCost = dayTasks.reduce((s, t) => s + t.cost, 0) || rnd(0.01, 0.5);
  const dayTokens = dayTasks.reduce((s, t) => s + t.tokensInput + t.tokensOutput, 0) || rndInt(5000, 50000);
  const dayAvgDuration = dayTasks.length > 0
    ? dayTasks.reduce((s, t) => s + t.durationMs, 0) / dayTasks.length
    : rndInt(30000, 180000);
  const dayUtilization = rndInt(15, 85);

  upsertMetric.run(dateKey, "throughput", "tasks_completed", dayTaskCount, NOW);
  upsertMetric.run(dateKey, "cost", "total_cost", Math.round(dayCost * 1000) / 1000, NOW);
  upsertMetric.run(dateKey, "throughput", "total_tokens", dayTokens, NOW);
  upsertMetric.run(dateKey, "efficiency", "avg_duration_ms", Math.round(dayAvgDuration), NOW);
  upsertMetric.run(dateKey, "efficiency", "agent_utilization", dayUtilization, NOW);
}
console.log("[seed] Seeded 30-day timeline metrics");

// ── 10. Summary ─────────────────────────────────────────────────────────────
const totalDone = taskRecords.filter(t => t.status === "done").length;
const totalCost = taskRecords.filter(t => t.status === "done").reduce((s, t) => s + t.cost, 0);
console.log(`\n[seed] ✅ Demo data seeded successfully!`);
console.log(`  Tasks: ${TASK_TEMPLATES.length} (${totalDone} done)`);
console.log(`  Total cost: $${totalCost.toFixed(2)}`);
console.log(`  Agents updated: ${Object.keys(agentStats).length}`);
console.log(`  Timeline: 30 days of metrics`);
console.log(`\n  Restart the server to see updated data.`);

db.close();
