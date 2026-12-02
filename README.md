# ai-coding-tooling

Shared agent configuration and skills for Claude Code.

## Installation

Everything is managed by the **`fs-harness`** command (`scripts/bin/fs-harness.mjs`) — a single-file Node CLI with no dependencies. It replaces the former `agent-setup`/`skill-manager` skills and the `Makefile`.

> The command is **repo-local for now** — it requires this cloned repository. Making it available on any computer (publishing to npm) is a deferred follow-up (see scope in [docs/codebase/PROJECT.md](docs/codebase/PROJECT.md)).

### Prerequisites

- **Node.js ≥ 18** (oldest maintained LTS) and `npx` — bundled with Node. Developed and tested on Node 26.
- Unix-like shell (macOS/Linux)

Check your version with `node --version`. The CLI has zero runtime dependencies, so Node + `npx` is all you need.

### 1. Clone the repository

```bash
git clone <repo-url>
cd ai-coding-tooling
```

### 2. Make the `fs-harness` command available

```bash
npm link
```

This exposes `fs-harness` from any directory on this machine. (Or skip it and run `node scripts/bin/fs-harness.mjs …` from the repo.)

> **`fs-harness: command not found` right after `npm link`?**
> Your shell cached the old "not found" result. Run `rehash` (zsh) / `hash -r` (bash) in the current shell, or open a new terminal, then `which fs-harness` should resolve.
>
> **Using nvm?** `npm link` installs the symlink under the **active** Node's global prefix, and `fs-harness` runs on whatever `node` is active in the current directory (its shebang is `#!/usr/bin/env node`). Run `npm link` on the Node version you intend to use, and confirm with `node --version` before a real `setup`. If you add a `.nvmrc` that pins an old version, the CLI will execute on it.

### 3. Run setup

```bash
fs-harness setup
```

One command bootstraps everything:

- **Global:** symlinks `CLAUDE.global.md` to Claude Code's global config, installs every skill by source (project skills via symlink; Tech Leads Club / Matt Pocock via `npx`), applies all `extended/` overrides, installs any `personal/` skills, and syncs `config/hooks.json` into `settings.json` (`scripts/hooks/` — see `docs/cli.md`).
- **Project-local:** this repo's own instructions (`CLAUDE.md`) are tracked directly in the repo — no setup step needed to see them.

It refuses to overwrite an existing global config. To reverse everything `setup` did (remove the global config symlink, uninstall the skills it installed), run `fs-harness destroy`.

### 4. Install the status line script

```bash
fs-harness statusline          # skip if file already exists
fs-harness statusline --force  # overwrite with the version from this repo
```

Installs the Claude Code status line to `~/.claude/statusline-command.sh` (copied from `scripts/bin/misc/statusline.sh`). It shows the active model (with a fast-mode badge), effort level, directory, git branch, context-window usage, prompt-cache hit ratio, and session time. It picks one of two layouts from whether `ANTHROPIC_API_KEY` is set:

```
Token mode:         [Model (effort) - dir (branch)] Context:X% | Cost:$X.XX | Monthly:X% (resets in ...) | Cache:X% | Time:H:MM:SS
Subscription mode:  [Model (effort) - dir (branch)] Context:X% | Usage:X% (resets in ...) | Cache:X% | Weekly:X% (resets in ...) | Time:H:MM:SS
```

<img src="assets/images/statusline.png" alt="Status line sample" width="600">

Colors (rendered in the terminal):

| Element | Color |
|---------|-------|
| 🟦 Model (`Opus 4.8`) | bold cyan |
| 🟪 Effort (`high`) | bold magenta |
| 🟩 Directory (`my-project`) | green |
| 🟨 Branch (`main`) | yellow |
| ⬜ Labels (`Context:`, `Usage:`) | white |
| 🟩🟨🟥 Percentages | green < 50%, yellow < 80%, red ≥ 80% (`Cache:` is reversed: green ≥ 75%, yellow ≥ 50%) |

To customize without losing changes on the next `--force` run, edit `~/.claude/statusline-command.sh` directly and omit `--force`.

### 5. Hooks

`fs-harness setup` (or `fs-harness hooks` on its own) syncs `config/hooks.json` into Claude Code's `settings.json`. The hook scripts live in `scripts/hooks/`:

| Hook | What it does |
|---|---|
| `require-direnv-credential.sh` | Blocks the session when direnv is missing or has not resolved a credential for the current directory |
| `resolve-gh-account.sh` | Scopes `gh` calls in a repo to its owning account via `GH_TOKEN` when several `gh` accounts are logged in |

## Managing skills

| Command | Action |
|---|---|
| `fs-harness add <skill> --source <local\|tech-leads-club\|matt-pocock>` | Install one skill and register it in `config/skills.json` |
| `fs-harness delete <skill>` | Remove one skill: uninstall + deregister from `config/skills.json`; keeps `skills/<skill>` source and `extended/<skill>/` |
| `fs-harness list` | Show each skill's source and install state |
| `fs-harness override <skill>` | Scaffold `extended/<skill>/` and apply the overlay onto a vendor skill |
| `fs-harness unoverride <skill>` | Undo `override`: unlink the overlay, unmark it in `config/skills.json`, delete `extended/<skill>/`; the vendor skill stays installed |
| `fs-harness update [skills...]` | Update Tech Leads Club / Matt Pocock skills |

Add `--dry-run` to any command to print the actions without changing anything. See [docs/cli.md](docs/cli.md) for the full command reference.

## Skills

Skills are reusable agent instructions that extend AI coding tools with specialized workflows. They are grouped below by source.

### Source: This Project (`ai-coding-tooling`)

Maintained here and installed globally via `fs-harness setup` / `fs-harness add`. These are the only skills you should modify:

| Skill | Description |
|---|---|
| **architecture-evaluate** | Creates and incrementally syncs the project context docs in `docs/codebase/` (PROJECT, STACK, STRUCTURE, ARCHITECTURE, CONVENTIONS, INTEGRATIONS, TESTING, CONCERNS, PIPELINE) that agents load at session start. Full mode maps the whole codebase; Incremental mode syncs only what changed (and root files like this README); Package mode documents a single module. |
| **build-feature** | Delivers a brand-new feature end-to-end: creates a worktree, branch, and draft PR, optionally grills you on scope, runs `tlc-spec-driven`'s Specify → Design → Tasks → Execute cycle, runs `code-review`, syncs architecture docs, and confirms the PR merges before marking it ready. Resumable from any interrupted step via `progress.md`. |
| **code-review** | Reviews code and tests (or either alone, via `scope`) and fixes what the review finds, as one run — architecture, code quality, performance, regression, security, and requirements; test coverage, gaps, isolation, clarity, and maintainability. Works on local changes, commits, or a GitHub or Azure DevOps PR, where it posts the review, optionally pauses for your edits (`human_review` — on Azure DevOps, on a private page before anything is posted), then fixes, pushes, and replies to and resolves every thread through verifying scripts. Also fixes existing review comments, and batch-sweeps PRs awaiting your review or where you requested changes. |
| **disk-evaluate** | Reports reclaimable disk space on this Mac (Docker/local Kubernetes, Homebrew, dev and system caches, `node_modules`, user temp-directory leaks, agent worktrees, large files) with the exact command to free each one. Read-only — never deletes anything — and only runs when invoked explicitly via `/disk-evaluate`. |
| **increment-flow** | Runs a heavy feature or research as small numbered increments under `docs/research/<topic>/`: starts the research (`pending.md`, `progress.md`, `AGENTS.md` with the research branch) around one user-approved `design.md` at its root, then opens each increment in order, each ideally carrying a `plan.md` for one deliverable of the design (fixed names and places, a `Status:` first line, approved only by the user, whatever method writes them). Manages `pending.md` — an increments table (`Open`, `In Progress`, `Done`) above an items table with strict cells, a Done table for finished items and any number of user-named side tables (e.g. "Future Features") for items kept outside the research's scope, validated by its bundled `pending.py` — and keeps `progress.md`, a short per-increment summary of decisions, completed tasks, changes, customizations and additions that an agent can read to resume. Each increment works on its own branch inside an exclusive git worktree, closes with an unassigned PR to the research branch (GitHub or Azure DevOps, host detected by `host.py`), never a direct push to it, and removes the worktree as its last step. Fires lifecycle events (`research-start`, `design-updated`, `design-approved`, `ic-open`, `plan-updated`, `plan-approved`, `pr-opened`, `ic-close`) to an installed extension skill that connects the flow to an environment's board or wiki; with none, everything stays in `.md`. en-US and pt-BR templates; an existing research keeps its language. |
| **not-your-babysitter** | Autonomous senior-operator mode: resolves tasks end to end, verifies every claim against real evidence, and interrupts only for destructive actions, evidence dead-ends, or outcome-changing ambiguity. |
| **session-evaluate** | Analyzes a completed agent session transcript for token waste, slow turns, missed parallelism, subagent misuse, self-corrected mistakes, and oversized test runs — whole session or scoped to named skills — then applies the approved fixes to the responsible skill or context file. |
| **subagent-dispatch** | Reference for dispatching and waiting on subagents via the `Agent` tool: model aliases, the concurrency cap, `subagent_type` (never `fork`), the dispatch-prompt contract, and the no-polling wait protocol. |
| **tech-reference-add** ⭐ | Adds technology-specific reference files across all skills and extends qualifying global skills. Run this when adding a new framework or language to a project's stack. |

> Skill installation/update is handled by the `fs-harness` command (`scripts/bin/fs-harness.mjs`), not by a skill. See [Managing skills](#managing-skills).

> ⭐ **Highlighted skills:**
>
> - **`tech-reference-add`** — The recommended way to extend the tooling for a new technology. It propagates tech-specific reference files into all relevant skills (code review, coding guidelines, tests, etc.) in one step.

### Personal Skills (`personal/`)

You can add private, local-only skills that are never committed to git. Create a `personal/` directory at the project root and add skill subdirectories inside it — each must contain a `SKILL.md` file following the same structure as `skills/`.

```
personal/
  my-private-skill/
    SKILL.md
```

`fs-harness setup` auto-discovers and installs everything in `personal/` via symlink. These skills are never listed in `config/skills.json` and are discovered dynamically at setup time.

The `personal/` directory is gitignored — nothing inside it is tracked or committed.

## Recommended MCP Servers

| MCP Server | Purpose | Used by |
|---|---|---|
| **[Context7](https://context7.com)** | Fetches up-to-date documentation and code examples for any library. Provides authoritative raw material when generating technology-specific reference files. | `tech-reference-add` (Step 7) |

Context7 is optional but strongly recommended. When available, `tech-reference-add` queries it for official documentation to ground reference files in current best practices rather than relying solely on LLM training data. If unavailable, the skill falls back to the agent's own knowledge.

### Source: [Tech Leads Club](https://techlead.club)

Installed globally by `fs-harness setup`. Treated as read-only — do not edit these directly:

| Skill | Description |
|---|---|
| **codenavi** | Pathfinder for navigating unknown codebases: investigates before acting, implements surgically, and keeps a `.notebook/` knowledge base that grows across sessions. |
| **docs-writer** | Writing, reviewing, and editing documentation and `.md` files. |
| **harness-eval** | Audits a repo's agent harness (AGENTS.md, rules, skills, skill references) for broken paths/commands, redundant instructions, and usefulness, using a dual-judge protocol with planted traps. |
| **jira-assistant** | Manages Jira issues via the Atlassian MCP — search, create, update, transition status, and handle sprint tasks. |
| **mermaid-studio** | Mermaid diagram creation, validation, and rendering (SVG/PNG/ASCII) across 20+ diagram types, with code-to-diagram analysis and theming. |
| **security-best-practices** | Language and framework specific security reviews (Python, JavaScript/TypeScript, Go). |
| **skill-architect** | Expert guide for designing and building high-quality skills from scratch through structured conversation. Covers standalone skills and MCP-enhanced workflows. |
| **subagent-creator** | Guide for creating AI subagents with isolated context for complex multi-step workflows. |
| **technical-design-doc-creator** | Creates comprehensive Technical Design Documents (TDD) following industry standards. |
| **the-judge** | Evidence-first PR judge: runs the repo's own checks, reviews correctness, security, structure, and AI slop, and posts one consolidated GitHub review with inline comments and a verdict via `gh`. |
| **the-jury** | Convenes a panel of 3 to 5 subagent jurors that form blind opinions, deliberate anonymously, and return one committed verdict with confidence, preserved dissent, and a next action. |
| **tlc-discover** | Interviews an unshaped idea into a verdict and a design document (decisions, flows, schema, contracts) that anyone can plan from. |
| **tlc-spec-driven** ⭐ | Spec-driven planning (Specify → Design → Tasks → Execute) with complexity auto-sizing, atomic tasks, requirement traceability, and persistent memory. **Extended in this project** (`extended/tlc-spec-driven/`): augments `coding-principles` with software-design/observability/stack-style references and routes security to `security-best-practices`. |
| **tlc-spec-lean** | Spec-driven feature work that freezes obligations instead of the plan: one human-reviewed plan with EARS criteria, then proof-backed checks, then build, then an independent Verifier. |

### Source: [Matt Pocock](https://github.com/mattpocock/skills)

Installed globally by `fs-harness setup` via the `npx skills` CLI. Treated as read-only — override via `extended/<skill>/` rather than editing directly:

| Skill | Description |
|---|---|
| **grill-me** | A relentless interview to sharpen a plan or design; user-invoked only (`/grill-me`), delegates to `grilling`. |
| **grilling** | Grills you relentlessly about a plan, decision, or idea to stress-test your thinking. |

Adopt another one with:

```bash
fs-harness add <skill> --source matt-pocock
```
