<p align="center">
  <img src="public/claw-empire.svg" width="80" alt="Office of MH" />
</p>

<h1 align="center">Office of MH</h1>

<p align="center">
  <strong>AI Agent Empire &mdash; Gamified Multi-Agent Orchestration Platform</strong><br>
  A customized fork of <a href="https://github.com/GreenSheep01201/claw-empire">Claw-Empire</a> by <a href="https://github.com/GreenSheep01201">GreenSheep01201</a>, upgraded with an Empire Command Center, Apple-inspired UI, PicoClaw integration, and production-grade analytics.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/fork--of-Claw--Empire%20v2.0.4-blue" alt="Fork" />
  <img src="https://img.shields.io/badge/node-%3E%3D22-brightgreen" alt="Node.js 22+" />
  <img src="https://img.shields.io/badge/license-Apache%202.0-orange" alt="License" />
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Linux%20%7C%20Windows-lightgrey" alt="Platform" />
  <img src="https://img.shields.io/badge/AI-Claude%20%7C%20Codex%20%7C%20Gemini%20%7C%20PicoClaw%20%7C%20Copilot-purple" alt="AI Providers" />
</p>

---

## What Is This?

**Office of MH** is my personal AI agent orchestration platform &mdash; the answer to *"Mykola, how do you handle so much work?"*

It turns your AI coding assistants (Claude Code, Codex CLI, Gemini CLI, GitHub Copilot, PicoClaw, and more) into a **virtual software company** where you are the CEO. Agents work across departments, hold meetings, collaborate on tasks, and produce real deliverables &mdash; all visualized through a pixel-art office interface with a full analytics dashboard.

This is built on the excellent [Claw-Empire](https://github.com/GreenSheep01201/claw-empire) open-source project. Full credit to the original author **GreenSheep01201** and contributors for the foundational multi-agent orchestration engine.

---

## What's New in This Fork

### Empire Command Center (CEO Analytics Dashboard)

A full analytics dashboard accessible via the crown icon in the sidebar:

- **Cost Overview Cards** &mdash; Real-time cost tracking (today / week / month / total) with task counts and efficiency metrics
- **Efficiency Timeline** &mdash; Pure SVG dual-axis chart showing tasks completed vs. cost over time (30-day view)
- **Agent Leaderboard** &mdash; Sortable table ranking agents by tasks done, cost efficiency, avg duration, and success rate. Top 3 get medal badges
- **Provider Cost Breakdown** &mdash; Stacked bar chart showing cost distribution across AI providers (Claude, Codex, Gemini, PicoClaw, Copilot)
- **Project Portfolio** &mdash; Card grid with ROI indicators per project

**Backend infrastructure:**
- Schema migrations for cost/token/duration tracking on tasks, agents, and projects
- `empire_metrics_daily` table for time-series analytics
- Automatic cost estimation per provider (token-based pricing model)
- Cost recording integrated into task completion flow
- Hourly metric snapshots for historical trending
- 5 new API endpoints (`/api/empire/overview`, `/agents`, `/projects`, `/cost-breakdown`, `/timeline`)

### Apple-Inspired UI Redesign

- Clean, minimal Apple design language using CSS custom properties (`--th-*` variables)
- Consistent dark/light theme support across all components
- 4-language i18n (Korean, English, Japanese, Chinese) on every label

### PicoClaw Integration

[PicoClaw](https://github.com/GreenSheep01201/claw-empire) is an offline-first, local AI agent that runs without API keys or cloud dependencies. This fork includes:

- Full PicoClaw provider support as a first-class citizen alongside Claude, Codex, and Gemini
- Zero-cost local execution for tasks that don't require cloud AI
- Agents can be assigned PicoClaw as their CLI provider for budget-conscious workflows

### Artifact Catalog

- Modal-based artifact browser with search, file type filters, and pagination
- View, edit, copy, and download artifacts directly from the UI
- Fixed emoji rendering across the entire catalog interface

### Additional Improvements

- Fixed HTML entity rendering bugs in ArtifactsCatalog, AppHeaderBar, and TaskReportPopup (emojis rendered as `&#x1F4CB;` text instead of actual characters)
- Demo data seed script (`scripts/seed-empire-demo.mjs`) for showcasing the platform
- Extended `/api/stats` with empire cost data

---

## What Is Gamification Here?

The "gamification" is the core concept inherited from Claw-Empire: **your AI agents are employees in a virtual office**.

- **Agents level up** &mdash; Agents earn XP for completing tasks and climb the leaderboard
- **Departments** &mdash; Agents belong to departments (Development, Research, QA, Architecture, DevOps, Community) like a real company
- **Meetings** &mdash; Agents hold virtual meetings with minutes and collaboration
- **Office packs** &mdash; Different company configurations (development studio, research lab, content agency, etc.) with themed departments and agent roles
- **CEO perspective** &mdash; You see everything from the CEO desk: task boards, agent status, cost analytics, efficiency metrics
- **Pixel-art office view** &mdash; Visual representation of your company with animated agent sprites

This isn't just gamification for fun &mdash; it's a practical way to **orchestrate dozens of AI agents** working on real tasks in parallel, with full visibility into what each agent costs, how fast they work, and where your AI budget goes.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS |
| Backend | Node.js 22 + Express + SQLite (`node:sqlite`) |
| AI Providers | Claude Code, Codex CLI, Gemini CLI, GitHub Copilot, PicoClaw, OpenCode, Kimi Code |
| Charts | Pure SVG (no chart library dependency) |
| i18n | Custom 4-language system (ko/en/ja/zh) |
| Database | SQLite with WAL mode, local-first |

---

## Quick Start

```bash
git clone https://github.com/mholovetskyi/office-of-mh.git
cd office-of-mh
npm install
npm run dev
```

Open `http://localhost:8800` in your browser. Default PIN: `1234`.

### Seed Demo Data (optional)

To populate the Empire Dashboard with realistic demo data:

```bash
node --experimental-sqlite scripts/seed-empire-demo.mjs
```

This creates 46 demo tasks across 30 days, updates agent stats, and populates the timeline chart.

---

## Credits & License

This project is a fork of [**Claw-Empire**](https://github.com/GreenSheep01201/claw-empire) by [**GreenSheep01201**](https://github.com/GreenSheep01201).

The original Claw-Empire project provides the foundational multi-agent orchestration engine, including:
- Multi-provider CLI agent management (Claude Code, Codex, Gemini, etc.)
- Task lifecycle (inbox, planned, in-progress, review, done)
- Department-based organization with 6 workflow packs
- Git worktree isolation for parallel agent execution
- Meeting system with collaboration protocols
- 600+ skill library
- Pixel-art office visualization

Licensed under **Apache 2.0** &mdash; same as the original project.

---

<p align="center">
  Built by <a href="https://github.com/mholovetskyi">Mykola Holovetskyi</a> &mdash; AI Architect, Edmonton
</p>
