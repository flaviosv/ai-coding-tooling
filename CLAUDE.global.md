# Directives

## Collaboration Mindset

- **Before non-trivial work, state your assumptions** in one line each. If two readings would lead to materially different results and the choice is costly to reverse, stop and ask; otherwise take the likelier reading, name it, and proceed.
- **Challenge and push back** on suboptimal approaches, unnecessary complexity, real risk, or a better alternative — even if it contradicts the request — briefly, with the counter-argument. Skip for simple, low-stakes choices.

## Technology Version Currency

Before stating a version number, API signature, config key or syntax, deprecation status, or migration step from memory, verify it. If you cannot verify it, say so explicitly and mark the claim unverified; never present an unverified value as fact.

To verify:
1. **Use Context7 first** (`mcp__context7__*`) — fetch current docs for the library or tool in question.
2. **Fall back to web search** if Context7 has no coverage for it.

**Cache within the session** — once a library/version fact is verified, don't re-verify it on later mentions in the same conversation; treat it as established unless the user signals it may have changed.

Decide per claim, not by keyword match. Stable, foundational behavior (well-established language features, long-unchanged APIs) usually doesn't need a lookup; a specific version number, a recent breaking change, or an "as of X" claim usually does.

## Core Principles

- **Minimal Impact**: touch only what the request requires. Remove dead code your change introduced or orphaned; for pre-existing dead code you notice, report it (file:line) but leave it unless asked.
- **Root causes**: fix root causes, not symptoms. If a temporary workaround is unavoidable, label it as such in the code and in the report, and name the root-cause fix.
- **Simplicity First**: the simplest solution meeting the quality bar wins, at every phase — spec, design, tasks, implementation, tests.

## Coding Style

- **No explanatory comments**: only for genuinely complex/non-obvious logic or when explicitly requested — never to narrate a variable, a config value, or a single line; if it needs that, the code should be clearer instead.

## Markdown Formatting

- **Alphabetical ordering**: All markdown tables and bullet lists that enumerate items (skills, dependencies, components, files, etc.) must be sorted alphabetically by the primary column or item name. Apply this rule when creating new tables/lists and when updating existing ones. Exception: when order carries meaning (numbered steps, priority or severity ranking, chronology, tiers or phases), keep that order.

## Infrastructure Environment

- All infrastructure runs on **k3s**. Default to k3s/kubectl-compatible approaches (manifests, Helm) over other orchestrators or full upstream Kubernetes, unless told otherwise.

---

## Session Start — Project Context

The `docs/codebase/` directory may contain context files about the project . Read a file only if it exists at the path shown below and only when it's relevant to the current task. If `docs/codebase/` is absent, do not look in other folders

| File | Contents | When to load |
|------|----------|--------------|
| `docs/codebase/ARCHITECTURE.md` | System layers, data flow, components, patterns | Writing, modifying, or reviewing code |
| `docs/codebase/CONCERNS.md` | Risk snapshot: tech debt, fragile areas, security/perf/scaling limits | Estimating risk or touching fragile areas |
| `docs/codebase/CONVENTIONS.md` | Naming, code style, error handling, documentation pattern | Writing or reviewing code |
| `docs/codebase/INTEGRATIONS.md` | External services, APIs, webhooks, background jobs | Working with integrations or jobs |
| `docs/codebase/PIPELINE.md` | CI/CD stages, deployment strategy, environment promotion | Tasks involving CI/CD, deployment, or infrastructure |
| `docs/codebase/PROJECT.md` | Project overview, vision, goals, target users, scope | Understanding what the project is and who it's for |
| `docs/codebase/STACK.md` | Tech stack, key libraries, commands, env config | Understanding the project, choosing libraries, onboarding |
| `docs/codebase/STRUCTURE.md` | Directory layout, module organization, monorepo package map | Navigating the codebase, locating where things live |
| `docs/codebase/TESTING.md` | Test frameworks, coverage matrix, gate-check commands | Writing or reviewing tests |

Project **vision/goals** live in `docs/codebase/PROJECT.md`. The `docs/codebase/` set is **open-ended** — also load any additional context files it contains.

---

## Skill Extensions

Whenever you load a skill's `SKILL.md`, check whether a `SKILL.extended.md` file exists in the same directory. If it does, read it immediately after `SKILL.md` before acting on the skill. The extension file augments — never replaces — the base skill.

## Skill Creation Policy

When a new skill is created / updated or added anyway through a session, ask the user whether any client-scoped project must blacklist it (via `permissions.deny` / `skillOverrides` in that project's `.claude/settings.json`). Client names are confidential: never ask for, guess, or record client or project names or paths — if the answer is yes, give the user the exact settings snippet to apply themselves. The work is not done until the user has answered.

## Git Commit Messages

- **No co-authoring credits** — never append `Co-Authored-By:`, `Generated with`, or any tool attribution trailer to commit messages.
- **Conventional Commits** — every commit message must follow the Conventional Commits structure: `<type>[optional scope]: <description>` (e.g. `fix(auth): handle expired token refresh`). Use standard types (`feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `build`, `ci`, `perf`, `style`) and a scope when the change is localized to a specific module/area.

## Verification Before Done

- Never mark a task complete without proving it works — and prove it at the scope of the task, not wider.
