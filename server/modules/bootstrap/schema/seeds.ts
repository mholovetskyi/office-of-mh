import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { seedDefaultWorkflowPacks } from "./workflow-pack-seeds.ts";

type DbLike = Pick<DatabaseSync, "exec" | "prepare">;

export function applyDefaultSeeds(db: DbLike): void {
  seedDefaultWorkflowPacks(db);

  const deptCount = (db.prepare("SELECT COUNT(*) as cnt FROM departments").get() as { cnt: number }).cnt;

  if (deptCount === 0) {
    const insertDept = db.prepare(
      "INSERT INTO departments (id, name, name_ko, name_ja, name_zh, icon, color, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    );
    // Holovetskyi Labs workflow: Architecture → Development → Research → DevOps → Community → QA
    insertDept.run("planning", "Architecture", "아키텍처팀", "アーキテクチャチーム", "架构组", "🏗️", "#f59e0b", 1);
    insertDept.run("dev", "Development", "개발팀", "開発チーム", "开发组", "💻", "#3b82f6", 2);
    insertDept.run("design", "Research", "리서치팀", "リサーチチーム", "研究组", "🔬", "#8b5cf6", 3);
    insertDept.run("qa", "QA/QC", "품질관리팀", "品質管理チーム", "质量管理组", "🔍", "#ef4444", 4);
    insertDept.run(
      "devsecops",
      "DevOps",
      "데브옵스팀",
      "DevOpsチーム",
      "运维组",
      "🚀",
      "#f97316",
      5,
    );
    insertDept.run("operations", "Community", "커뮤니티팀", "コミュニティチーム", "社区组", "🌐", "#10b981", 6);
    console.log("[Claw-Empire] Seeded default departments");
  }

  const agentCount = (db.prepare("SELECT COUNT(*) as cnt FROM agents").get() as { cnt: number }).cnt;

  if (agentCount === 0) {
    const insertAgent = db.prepare(
      `INSERT INTO agents (id, name, name_ko, department_id, role, cli_provider, avatar_emoji, personality)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    // Architecture — KimiClaw leads system design
    insertAgent.run(randomUUID(), "Kimi", "키미", "planning", "team_leader", "kimi", "🐉", "Chief architect — designs system blueprints and coordinates the fleet");
    insertAgent.run(randomUUID(), "Pico-Atlas", "피코-아틀라스", "planning", "senior", "picoclaw", "🗺️", "Infrastructure mapper — charts dependencies and data flows");
    // Development — PicoClaw swarm for parallel coding
    insertAgent.run(randomUUID(), "Pico-Alpha", "피코-알파", "dev", "team_leader", "picoclaw", "⚡", "Lead coder — fast iteration, ships features");
    insertAgent.run(randomUUID(), "Pico-Beta", "피코-베타", "dev", "senior", "picoclaw", "🔧", "Backend specialist — APIs, databases, integrations");
    insertAgent.run(randomUUID(), "Pico-Gamma", "피코-감마", "dev", "junior", "picoclaw", "🌟", "Frontend builder — UI components and interactions");
    // Research — exploration and experimentation
    insertAgent.run(randomUUID(), "Pico-Sage", "피코-세이지", "design", "team_leader", "picoclaw", "🧪", "Research lead — explores new AI techniques and prototypes");
    insertAgent.run(randomUUID(), "Pico-Nova", "피코-노바", "design", "junior", "picoclaw", "💡", "Curious experimenter — benchmarks and evaluates models");
    // QA — quality gatekeepers
    insertAgent.run(randomUUID(), "Pico-Hawk", "피코-호크", "qa", "team_leader", "picoclaw", "🦅", "Quality sentinel — sharp-eyed test strategist");
    insertAgent.run(randomUUID(), "Pico-Lint", "피코-린트", "qa", "senior", "picoclaw", "🔬", "Meticulous tester — code review and coverage");
    // DevOps — deployment and infrastructure
    insertAgent.run(randomUUID(), "Pico-Turbo", "피코-터보", "devsecops", "team_leader", "picoclaw", "🛰️", "DevOps commander — CI/CD pipelines and deployments");
    insertAgent.run(randomUUID(), "Pico-Vault", "피코-볼트", "devsecops", "senior", "picoclaw", "🛡️", "Security guard — scans vulnerabilities and hardens configs");
    // Community — content and community building
    insertAgent.run(randomUUID(), "Pico-Echo", "피코-에코", "operations", "team_leader", "picoclaw", "📡", "Community voice — drafts posts, manages engagement");
    insertAgent.run(randomUUID(), "Pico-Pixel", "피코-픽셀", "operations", "junior", "picoclaw", "🎨", "Content creator — visual assets and documentation");
    console.log("[Claw-Empire] Seeded default agents");
  }

  // Seed default settings if none exist
  {
    const defaultRoomThemes = {
      ceoOffice: { accent: 0xd4a017, floor1: 0xe8dcc8, floor2: 0xe0d2b8, wall: 0x2c3e50 },
      planning: { accent: 0xf59e0b, floor1: 0xfef3c7, floor2: 0xfde68a, wall: 0x92711a },
      dev: { accent: 0x06b6d4, floor1: 0xcffafe, floor2: 0xa5f3fc, wall: 0x155e75 },
      design: { accent: 0xa855f7, floor1: 0xf3e8ff, floor2: 0xe9d5ff, wall: 0x6b21a8 },
      qa: { accent: 0xef4444, floor1: 0xfee2e2, floor2: 0xfecaca, wall: 0x991b1b },
      devsecops: { accent: 0xf97316, floor1: 0xffedd5, floor2: 0xfed7aa, wall: 0x9a3412 },
      operations: { accent: 0x22c55e, floor1: 0xdcfce7, floor2: 0xbbf7d0, wall: 0x166534 },
      breakRoom: { accent: 0xeab308, floor1: 0xfefce8, floor2: 0xfef9c3, wall: 0x854d0e },
    };

    const settingsCount = (db.prepare("SELECT COUNT(*) as c FROM settings").get() as { c: number }).c;
    const isLegacySettingsInstall = settingsCount > 0;
    if (settingsCount === 0) {
      const insertSetting = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
      insertSetting.run("companyName", "Holovetskyi Labs");
      insertSetting.run("ceoName", "Mykola");
      insertSetting.run("autoAssign", "true");
      insertSetting.run("yoloMode", "false");
      insertSetting.run("autoUpdateEnabled", "false");
      insertSetting.run("autoUpdateNoticePending", "false");
      insertSetting.run("oauthAutoSwap", "true");
      insertSetting.run("language", "en");
      insertSetting.run("defaultProvider", "kimi");
      insertSetting.run(
        "providerModelConfig",
        JSON.stringify({
          claude: { model: "claude-opus-4-6", subModel: "claude-sonnet-4-6" },
          codex: {
            model: "gpt-5.3-codex",
            reasoningLevel: "xhigh",
            subModel: "gpt-5.3-codex",
            subModelReasoningLevel: "high",
          },
          gemini: { model: "gemini-3-pro-preview" },
          opencode: { model: "github-copilot/claude-sonnet-4.6" },
          copilot: { model: "github-copilot/claude-sonnet-4.6" },
          antigravity: { model: "google/antigravity-gemini-3-pro" },
        }),
      );
      insertSetting.run("roomThemes", JSON.stringify(defaultRoomThemes));
      console.log("[Claw-Empire] Seeded default settings");
    }

    const hasLanguageSetting = db.prepare("SELECT 1 FROM settings WHERE key = 'language' LIMIT 1").get() as
      | { 1: number }
      | undefined;
    if (!hasLanguageSetting) {
      db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run("language", "en");
    }

    const hasOAuthAutoSwapSetting = db.prepare("SELECT 1 FROM settings WHERE key = 'oauthAutoSwap' LIMIT 1").get() as
      | { 1: number }
      | undefined;
    if (!hasOAuthAutoSwapSetting) {
      db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run("oauthAutoSwap", "true");
    }

    const hasAutoUpdateEnabledSetting = db
      .prepare("SELECT 1 FROM settings WHERE key = 'autoUpdateEnabled' LIMIT 1")
      .get() as { 1: number } | undefined;
    if (!hasAutoUpdateEnabledSetting) {
      db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run("autoUpdateEnabled", "false");
    }

    const hasYoloModeSetting = db.prepare("SELECT 1 FROM settings WHERE key = 'yoloMode' LIMIT 1").get() as
      | { 1: number }
      | undefined;
    if (!hasYoloModeSetting) {
      db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run("yoloMode", "false");
    }

    const hasAutoUpdateNoticePendingSetting = db
      .prepare("SELECT 1 FROM settings WHERE key = 'autoUpdateNoticePending' LIMIT 1")
      .get() as { 1: number } | undefined;
    if (!hasAutoUpdateNoticePendingSetting) {
      db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run(
        "autoUpdateNoticePending",
        isLegacySettingsInstall ? "true" : "false",
      );
    }

    const hasRoomThemesSetting = db.prepare("SELECT 1 FROM settings WHERE key = 'roomThemes' LIMIT 1").get() as
      | { 1: number }
      | undefined;
    if (!hasRoomThemesSetting) {
      db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run(
        "roomThemes",
        JSON.stringify(defaultRoomThemes),
      );
    }
  }

  // Migrate: add sort_order column & set correct ordering for existing DBs
  {
    try {
      db.exec("ALTER TABLE agents ADD COLUMN acts_as_planning_leader INTEGER NOT NULL DEFAULT 0");
    } catch {
      /* already exists */
    }
    try {
      db.exec(`
        UPDATE agents
        SET acts_as_planning_leader = CASE
          WHEN role = 'team_leader' AND department_id = 'planning' THEN 1
          ELSE COALESCE(acts_as_planning_leader, 0)
        END
      `);
    } catch {
      /* best effort */
    }

    try {
      db.exec("ALTER TABLE departments ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 99");
    } catch {
      /* already exists */
    }

    // UNIQUE 인덱스 일시 제거 → 값 갱신 → 인덱스 재생성 (충돌 방지)
    try {
      db.exec("DROP INDEX IF EXISTS idx_departments_sort_order");
    } catch {
      /* noop */
    }
    const DEPT_ORDER: Record<string, number> = { planning: 1, dev: 2, design: 3, qa: 4, devsecops: 5, operations: 6 };

    const insertDeptIfMissing = db.prepare(
      "INSERT OR IGNORE INTO departments (id, name, name_ko, icon, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
    );
    insertDeptIfMissing.run("qa", "QA/QC", "품질관리팀", "🔍", "#ef4444", 4);
    insertDeptIfMissing.run("devsecops", "DevSecOps", "인프라보안팀", "🛡️", "#f97316", 5);

    const updateOrder = db.prepare("UPDATE departments SET sort_order = ? WHERE id = ?");
    for (const [id, order] of Object.entries(DEPT_ORDER)) {
      updateOrder.run(order, id);
    }

    const allDepartments = db
      .prepare("SELECT id, sort_order FROM departments ORDER BY sort_order ASC, id ASC")
      .all() as Array<{ id: string; sort_order: number }>;
    const existingDeptIds = new Set(allDepartments.map((row) => row.id));
    const usedOrders = new Set<number>();
    for (const [id, order] of Object.entries(DEPT_ORDER)) {
      if (!existingDeptIds.has(id)) continue;
      usedOrders.add(order);
    }

    let nextOrder = 1;
    for (const row of allDepartments) {
      if (Object.prototype.hasOwnProperty.call(DEPT_ORDER, row.id)) continue;
      while (usedOrders.has(nextOrder)) nextOrder += 1;
      updateOrder.run(nextOrder, row.id);
      usedOrders.add(nextOrder);
      nextOrder += 1;
    }

    try {
      db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_departments_sort_order ON departments(sort_order)");
    } catch (err) {
      console.warn("[Claw-Empire] Failed to recreate idx_departments_sort_order:", err);
    }

    const insertAgentIfMissing = db.prepare(
      `INSERT OR IGNORE INTO agents (id, name, name_ko, department_id, role, cli_provider, avatar_emoji, personality)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    // Check which agents exist by name to avoid duplicates
    const existingNames = new Set(
      (db.prepare("SELECT name FROM agents").all() as { name: string }[]).map((r) => r.name),
    );

    const newAgents: [string, string, string, string, string, string, string][] = [
      // [name, name_ko, dept, role, provider, emoji, personality]
      ["Pico-Atlas", "피코-아틀라스", "planning", "senior", "picoclaw", "🗺️", "Infrastructure mapper"],
      ["Pico-Gamma", "피코-감마", "dev", "junior", "picoclaw", "🌟", "Frontend builder"],
      ["Pico-Nova", "피코-노바", "design", "junior", "picoclaw", "💡", "Curious experimenter"],
      ["Pico-Hawk", "피코-호크", "qa", "team_leader", "picoclaw", "🦅", "Quality sentinel"],
      ["Pico-Lint", "피코-린트", "qa", "senior", "picoclaw", "🔬", "Meticulous tester"],
      ["Pico-Turbo", "피코-터보", "devsecops", "team_leader", "picoclaw", "🛰️", "DevOps commander"],
      ["Pico-Vault", "피코-볼트", "devsecops", "senior", "picoclaw", "🛡️", "Security guard"],
      ["Pico-Echo", "피코-에코", "operations", "team_leader", "picoclaw", "📡", "Community voice"],
      ["Pico-Pixel", "피코-픽셀", "operations", "junior", "picoclaw", "🎨", "Content creator"],
    ];

    let added = 0;
    for (const [name, nameKo, dept, role, provider, emoji, personality] of newAgents) {
      if (!existingNames.has(name)) {
        if (!existingDeptIds.has(dept)) {
          console.warn(`[Claw-Empire] Skip adding agent "${name}": missing department "${dept}"`);
          continue;
        }
        try {
          insertAgentIfMissing.run(randomUUID(), name, nameKo, dept, role, provider, emoji, personality);
          added++;
        } catch (err) {
          console.warn(`[Claw-Empire] Skip adding agent "${name}":`, err);
        }
      }
    }
    if (added > 0) console.log(`[Claw-Empire] Added ${added} new agents`);
  }
}
