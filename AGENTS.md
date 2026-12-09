# Project

This repository holds the user's agent tooling: skills (`skills/`, `extended/`), the global directives (`AGENTS.global.md`) and the `fs-harness` CLI that installs them. `AGENTS.global.md` is not project-scoped — `fs-harness` links it into every agent folder, so it loads for every session on this machine, not just this repo.

# Constraints

## Skill Modification Rules

- **Only modify skills whose source is `local`** — i.e., files under `skills/` or `.claude/skills/` in this repository.
- **Never modify skills installed globally** (e.g. `~/.claude/skills/`) or sourced from external vendors (Tech Leads Club, Matt Pocock). Those are treated as read-only dependencies; override them via `extended/<skill>/` instead.
- If a globally installed skill needs changes, raise it with the user instead of editing it directly.
- **Mentions of other skills need approval.** When creating or modifying a skill, point out any mention of another skill to the user and get their approval before adding it.

## Skill Decision Log

Every skill in `skills/` or `extended/` keeps its own `STATE.md` — a per-skill decision log, appended whenever that skill changes for a real reason. See [docs/skill-adr.md](docs/skill-adr.md) for the format and write triggers.

## Change Request Workflow

- Commit directly to `main` — no feature-branch-first workflow for this repository; most of it is `.md` skill/config content, not application code with a release/PR-gated `main`.
- Commit and push automatically as soon as a change is done and verified; do not ask first. Stage only the files that belong to the change and leave unrelated pre-existing modifications out.

# Skills

- **A skill may ship its own scripts** under `skills/<name>/scripts/` (e.g. `increment-flow/scripts/pending.py`). Reach for one when a step is genuinely mechanical — a fixed transformation, or an API delivery sequence with no per-call judgment — and especially when a prose rule governing that step has demonstrably failed to hold across real runs. A script is the right fix there precisely because it removes the step from model judgment instead of warning about it again. Keep judgment in the `.md`; keep determinism in the script.
- **Hooks:** if a probabilistic instruction in a skill or any `.md` file could become a hook, stop and tell the user.
- **README skill tables:** whenever a skill is added or removed — `fs-harness add`/`delete`, or a skill created, merged, renamed, or deleted under `skills/` — update the matching source table in `README.md`'s "Skills" section in the same change.

# fs-harness

`fs-harness` (`scripts/bin/fs-harness.mjs`, registry `config/skills.json`) manages skills, vendor links and hooks. Before invoking it or touching `scripts/bin/`, `config/skills.json` or `config/vendors.json`, read [docs/cli.md](docs/cli.md): commands, flags, gotchas and the rules for maintaining the CLI.
