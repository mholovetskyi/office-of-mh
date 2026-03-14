import fs from "node:fs";
import path from "node:path";
import type { RuntimeContext } from "../../../../types/runtime-context.ts";
import { createTaskReportHelpers } from "../task-reports/helpers.ts";

const TEXT_EDITABLE_EXTENSIONS = new Set([
  ".md", ".markdown", ".txt", ".json", ".yml", ".yaml",
  ".csv", ".html", ".xml", ".css", ".sql", ".log",
]);

export function registerArtifactRoutes(ctx: RuntimeContext): void {
  const { app, db, nowMs } = ctx;
  const {
    normalizeTaskText,
    extractDocumentPathCandidates,
    readReportDocument,
    sortReportDocuments,
  } = createTaskReportHelpers({ db, nowMs });

  // ── List all file artifacts across completed tasks ──────────────────────
  app.get("/api/artifacts", (req, res) => {
    try {
      const limit = Math.min(Number(req.query.limit) || 100, 200);
      const rows = db
        .prepare(
          `
        SELECT t.id, t.title, t.description, t.result, t.project_path,
               t.completed_at, t.assigned_agent_id,
               COALESCE(a.name, '') AS agent_name,
               COALESCE(a.name_ko, '') AS agent_name_ko
        FROM tasks t
        LEFT JOIN agents a ON a.id = t.assigned_agent_id
        WHERE t.status = 'done'
        ORDER BY t.completed_at DESC
        LIMIT ?
      `,
        )
        .all(limit) as Array<Record<string, unknown>>;

      // Collect report messages for path extraction
      const taskIds = rows.map((r) => String(r.id));
      const reportMsgMap = new Map<string, string[]>();
      if (taskIds.length > 0) {
        const placeholders = taskIds.map(() => "?").join(",");
        const msgs = db
          .prepare(
            `SELECT task_id, content FROM messages
             WHERE task_id IN (${placeholders}) AND message_type = 'report'
             ORDER BY created_at DESC`,
          )
          .all(...taskIds) as Array<{ task_id: string; content: string }>;
        for (const m of msgs) {
          const list = reportMsgMap.get(m.task_id) ?? [];
          if (list.length < 4) list.push(m.content);
          reportMsgMap.set(m.task_id, list);
        }
      }

      // Deduplicate files by resolved relative path
      const seen = new Map<string, Record<string, unknown>>();
      for (const row of rows) {
        const taskId = String(row.id);
        const texts = [
          normalizeTaskText(row.description),
          normalizeTaskText(row.result),
          ...(reportMsgMap.get(taskId) ?? []).map((c) => normalizeTaskText(c)),
        ];
        const candidates = extractDocumentPathCandidates(texts);
        const projectPath = normalizeTaskText(row.project_path) || null;

        for (const candidate of candidates) {
          // Try project path first, then cwd as fallback (agents may write to project root)
          let doc = readReportDocument(candidate, projectPath);
          if (!doc && projectPath) {
            doc = readReportDocument(candidate, null);
          }
          if (!doc || doc.source !== "file") continue;
          const relPath = String(doc.path ?? "");
          if (!relPath || seen.has(relPath)) continue;
          seen.set(relPath, {
            ...doc,
            task_id: taskId,
            task_title: row.title ?? "",
            agent_name: row.agent_name ?? "",
            agent_name_ko: row.agent_name_ko ?? "",
            completed_at: row.completed_at ?? null,
          });
        }
      }

      const artifacts = sortReportDocuments([...seen.values()]);
      res.json({ ok: true, artifacts });
    } catch (err) {
      console.error("[artifacts] list error:", err);
      res.status(500).json({ ok: false, error: "Failed to list artifacts" });
    }
  });

  // ── Download a file artifact ────────────────────────────────────────────
  app.get("/api/artifacts/download", (req, res) => {
    try {
      const relPath = String(req.query.path || "");
      if (!relPath) {
        res.status(400).json({ ok: false, error: "path required" });
        return;
      }

      const cwd = process.cwd();
      const absPath = path.resolve(cwd, relPath);
      if (!absPath.startsWith(cwd + path.sep) && absPath !== cwd) {
        res.status(403).json({ ok: false, error: "path_outside_project" });
        return;
      }
      if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
        res.status(404).json({ ok: false, error: "file_not_found" });
        return;
      }

      const filename = path.basename(absPath);
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("Content-Type", "application/octet-stream");
      fs.createReadStream(absPath).pipe(res);
    } catch (err) {
      console.error("[artifacts] download error:", err);
      res.status(500).json({ ok: false, error: "download_failed" });
    }
  });

  // ── Save edited content back to a text file ─────────────────────────────
  app.put("/api/artifacts/content", (req, res) => {
    try {
      const { path: relPath, content } = req.body ?? {};
      if (!relPath || typeof content !== "string") {
        res.status(400).json({ ok: false, error: "path and content required" });
        return;
      }

      const cwd = process.cwd();
      const absPath = path.resolve(cwd, String(relPath));
      if (!absPath.startsWith(cwd + path.sep) && absPath !== cwd) {
        res.status(403).json({ ok: false, error: "path_outside_project" });
        return;
      }
      if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
        res.status(404).json({ ok: false, error: "file_not_found" });
        return;
      }

      const ext = path.extname(absPath).toLowerCase();
      if (!TEXT_EDITABLE_EXTENSIONS.has(ext)) {
        res.status(400).json({ ok: false, error: "binary_not_editable" });
        return;
      }

      fs.writeFileSync(absPath, content, "utf8");
      const stat = fs.statSync(absPath);
      res.json({ ok: true, size_bytes: stat.size, updated_at: stat.mtimeMs });
    } catch (err) {
      console.error("[artifacts] save error:", err);
      res.status(500).json({ ok: false, error: "save_failed" });
    }
  });
}
