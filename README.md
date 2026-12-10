# ai-coding-tooling

Shared agent configuration and skills for Claude Code and other coding agents.

## Installation

Everything is managed by the **`fs-harness`** command (`scripts/bin/fs-harness.mjs`) — a single-file Node CLI with no dependencies. It requires this cloned repository; publishing it to npm is a deferred follow-up.

### Prerequisites

- **Node.js ≥ 18** and `npx` (bundled with Node)
- Unix-like shell (macOS/Linux)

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
> **Using nvm?** `npm link` installs the symlink under the **active** Node's global prefix, and `fs-harness` runs on whatever `node` is active in the current directory. Run `npm link` on the Node version you intend to use, and confirm with `node --version` before a real `setup`.

### 3. Run setup

```bash
fs-harness setup
```

One command bootstraps everything:

- symlinks `AGENTS.global.md` to Claude Code's global instructions (`~/.claude/CLAUDE.md`);
- installs every skill in `config/skills.json` by source (own skills via symlink; Tech Leads Club / Matt Pocock via `npx`), applies any `extended/` overrides, and installs any `personal/` skills;
- creates `config/vendors.json` and links skills and `AGENTS.global.md` into the other agent folders listed there (see [Other agent folders](#other-agent-folders-configvendorsjson));
- syncs `config/hooks.json` into `settings.json` (see [Hooks](#5-hooks)).

Existing files are never overwritten. To reverse what `setup` did, run `fs-harness destroy`. Add `--dry-run` to any command to preview it; [docs/cli.md](docs/cli.md) is the full command reference.

### 4. Install the status line script

```bash
fs-harness statusline          # skip if file already exists
fs-harness statusline --force  # overwrite with the version from this repo
```

Installs the Claude Code status line to `~/.claude/statusline-command.sh` (copied from `scripts/bin/misc/statusline.sh`). It shows the active model (with a fast-mode badge), effort level, directory, git branch, context-window usage, prompt-cache hit ratio, and session time, in one of two layouts depending on whether `ANTHROPIC_API_KEY` is set:

```
Token mode:         [Model (effort) - dir (branch)] Context:X% | Cost:$X.XX | Monthly:X% (resets in ...) | Cache:X% | Time:H:MM:SS
Subscription mode:  [Model (effort) - dir (branch)] Context:X% | Usage:X% (resets in ...) | Cache:X% | Weekly:X% (resets in ...) | Time:H:MM:SS
```

<img src="assets/images/statusline.png" alt="Status line sample" width="600">

To customize without losing changes on the next `--force` run, edit `~/.claude/statusline-command.sh` directly and omit `--force`.

### 5. Hooks

`fs-harness setup` (or `fs-harness hooks` on its own) syncs `config/hooks.json` into Claude Code's `settings.json`. The hook scripts live in `scripts/hooks/`:

| Hook | What it does |
|---|---|
| `resolve-gh-account.sh` | Scopes `gh` calls in a repo to its owning account via `GH_TOKEN` when several `gh` accounts are logged in |

## Other agent folders (`config/vendors.json`)

Skills are installed once under `~/.claude/skills`. To expose them to other agents, list their folders in `config/vendors.json` — a machine-specific, gitignored file that `fs-harness setup` creates with `.claude` only:

```json
{
  "vendors": [
    ".claude",
    { "path": ".codex", "instructions": "AGENTS.md" },
    { "path": ".hermes", "instructions": "SOUL.md", "localSkills": true, "preamble": "SOUL.hermes.md" }
  ]
}
```

An entry is a folder name under your home directory, or an absolute / `~/` path — or an object adding the file name that agent reads its global instructions from (default `CLAUDE.md`). `fs-harness link` (also run by `setup`) symlinks each Tech Leads Club / Matt Pocock skill into `<folder>/skills/` and `AGENTS.global.md` into the folder as its instruction file; `delete` and `destroy` remove those links. Own skills are linked only into entries with `"localSkills": true`, and a real file or directory already at a destination is left untouched.

An agent that needs its own text ahead of the shared directives takes a `preamble` file: `link` joins it with `AGENTS.global.md` into a file under `.generated/` and links that instead. Rerun `link` after editing either one.

## Skills

Skills are reusable agent instructions that extend AI coding tools with specialized workflows. They are grouped below by source; `fs-harness` — not a skill — installs and updates them (`add`, `delete`, `update`, `list`; see [docs/cli.md](docs/cli.md)).

### Source: This Project (`ai-coding-tooling`)

Maintained here and installed globally via `fs-harness setup` / `fs-harness add`. These are the only skills you should modify:

| Skill | Description |
|---|---|
| **code** | Delivers code work in two sizes, both cut into slices. A Feature gets its own branch from the default branch, one user-approved `design.md` (via `tlc-discover`), `pending.md` (validated by its bundled `pending.py`) and `progress.md`; a complex slice gets a `plan.md`. A Task (bug or small adjustment) needs no folder. `tlc-spec-lean` carries the build, then `the-judge` reviews it locally and every finding is fixed before anything is delivered. Each slice has its own branch, exclusive git worktree and PR, merged by the user before the next starts (its worktree and branch are then removed); one final unassigned PR (GitHub or Azure DevOps) goes to the default branch. Fires lifecycle events to an installed extension skill; with none, everything stays in `.md`. en-US and pt-BR templates. |
| **disk-evaluate** | Reports reclaimable disk space on this Mac (Docker/local Kubernetes, Homebrew, dev and system caches, `node_modules`, user temp-directory leaks, agent worktrees, large files) with the exact command to free each one. Read-only — never deletes anything — and only runs when invoked explicitly via `/disk-evaluate`. |
| **linear** | Linear extension for `code`: a Feature or Task is an issue and every slice a sub-issue, with `design.md` and `plan.md` as documents; issues move to In Progress, In Review and, on merge, Done. Names the branches after the issue. Acts only in repositories with a `Linear: <team> / <project>` line or when Linear is named. Needs the Linear connector. |

### Personal Skills (`personal/`)

You can add private, local-only skills that are never committed to git. Create a `personal/` directory at the project root and add skill subdirectories inside it — each must contain a `SKILL.md` file following the same structure as `skills/`.

```
personal/
  my-private-skill/
    SKILL.md
```

`fs-harness setup` auto-discovers and installs everything in `personal/` via symlink. These skills are never listed in `config/skills.json`, and the directory is gitignored.

### Source: [Tech Leads Club](https://techlead.club)

Installed globally by `fs-harness setup`. Treated as read-only — customize one with `fs-harness override <skill>`, which scaffolds an overlay in `extended/<skill>/`, rather than editing it directly:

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
| **tlc-spec-lean** | Spec-driven feature work that freezes obligations instead of the plan: one human-reviewed plan with EARS criteria, then proof-backed checks, then build, then an independent Verifier. |

### Source: [Matt Pocock](https://github.com/mattpocock/skills)

Installed globally by `fs-harness setup` via the `npx skills` CLI. Treated as read-only, like the Tech Leads Club skills:

| Skill | Description |
|---|---|
| **grill-me** | A relentless interview to sharpen a plan or design; user-invoked only (`/grill-me`), delegates to `grilling`. |
| **grilling** | Grills you relentlessly about a plan, decision, or idea to stress-test your thinking. |

Adopt another one with:

```bash
fs-harness add <skill> --source matt-pocock
```
