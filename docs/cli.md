# fs-harness — CLI Reference

`fs-harness` (`scripts/bin/fs-harness.mjs`) is the skill manager for this repo: installs, updates,
removes, and overrides skills, and keeps `config/skills.json` in sync. Single-file Node CLI, zero
runtime dependencies.

## Usage

```bash
fs-harness <command> [args] [--dry-run]              # after `npm link`
node scripts/bin/fs-harness.mjs <command> [args]      # without npm link, from repo root
fs-harness help                                       # print this same command list from the CLI itself
```

`fs-harness help` is the CLI's own source of truth for syntax — there is no per-command
`--help` (e.g. `fs-harness add --help` errors out), only the one global listing. Always preview a
mutating command with `--dry-run` first.

## Commands

| Command | Purpose |
| ------- | ------- |
| `add <skill> [--source <s>] [--local]` | Install one skill; registers it in `skills.json` if new |
| `delete <skill>` | Uninstall + deregister a skill (keeps `extended/<skill>/`; remove it with `unoverride`) |
| `destroy` | Undo `setup` — remove config, uninstall skills |
| `doctor` | Health check: installed-location link resolution, no skill/extended/reference file links root `AGENTS.md`/`AGENTS.global.md` by name, symlinks, skill installs, vendor links, `config/hooks.json` hooks installed |
| `help` | Show usage |
| `hooks` | Sync `config/hooks.json` into `settings.json` (run automatically by `setup`) |
| `link` | Symlink third-party skills (plus local ones for `localSkills` entries) and `AGENTS.global.md` (as the folder's instruction file) into the extra agent folders in `config/vendors.json` (skills also by `setup` and `add`; `delete`/`destroy` remove the links) |
| `list` | Show each skill's source and install state |
| `override <skill>` | Scaffold `extended/<skill>/` and apply the overlay |
| `setup` | Bootstrap: global config + all skills + overrides + `config/vendors.json` + vendor links |
| `statusline [--force]` | Install the Claude Code status line script |
| `unoverride <skill>` | Undo `override`: unlink the installed overlay, unmark `extended` in `skills.json`, delete `extended/<skill>/` (vendor skill stays installed) |
| `update <skills\|--all>` | Update vendor skills: Tech Leads Club via its `update`, Matt Pocock by re-running its install (the `skills` CLI's own `update` cannot see global installs) |

## Flags

| Flag | Applies to | Effect |
| ---- | ---------- | ------ |
| `--all` | `update` | Update every vendor skill |
| `--dry-run` | all | Print the actions, change nothing |
| `--force` | `statusline` | Overwrite the existing status line script |
| `--local` | `add` | Install into `.claude/skills/` instead of the global skills dir |
| `--source <s>` | `add` | Set the source for a new skill: `local` · `tech-leads-club` · `matt-pocock` |

## Maintaining the CLI

- Modify `scripts/bin/fs-harness.mjs` only when the scope of actions it performs actually changes — not for style, cleanup, or speculative improvements.
- `doctor` is the harness's general health check, not a single-purpose command: it validates the cross-reference rules, the instruction and skill symlinks and installs, vendor links, and hooks. When a new class of invariant needs checking (a new symlink, a new install rule, another cross-reference contract), add it as another `doctor` check rather than a separate one-off script.
- Update this file in the same change whenever a command, flag, or gotcha changes.

## Gotchas

- `config/vendors.json` is machine-specific and gitignored: `{"vendors": [".claude", {"path": ".codex", "instructions": "AGENTS.md"}]}`. An entry is a folder under the home directory, or an absolute / `~/` path, or an object with `path` and `instructions` (the file name that agent reads; default `CLAUDE.md`), plus optional `localSkills: true` and `preamble`; `.claude` is the install location and is never linked into. Third-party skills (Tech Leads Club, Matt Pocock) are linked into `<folder>/skills/<name>`, and this repo's own skills too when the entry sets `localSkills`; a real directory already there is left untouched. Edit the file, then run `fs-harness link`.
- A vendor entry with `preamble` (a file path, relative to the repo root) gets its instruction file
  generated into `.generated/`: the preamble followed by `AGENTS.global.md`. It does not track edits —
  run `fs-harness link` after changing either source (`doctor` reports it as out of date), and never
  edit the installed file, which the next `link` overwrites. `SOUL.hermes.md` is Hermes' preamble.
- Don't hand-edit `config/skills.json` — `add`/`delete`/`override`/`unoverride` keep it in sync automatically.
- A vendor skill is read-only — customize it via `override` instead of editing it directly, and
  re-run `override <skill>` after `update <skill>` to re-attach the overlay to the new version.
- An overlay's `references/` folder installs as `references.extended/` when the parent skill already
  ships `references/` (otherwise as `references/`). The overlay's `SKILL.md` must state its own
  rule for loading it.
- Editing hooks: change `config/hooks.json` first, then run `fs-harness hooks` — never hand-edit
  the installed settings file's `hooks` directly.
- Editing the status line: change `scripts/bin/misc/statusline.sh` first, then
  `fs-harness statusline --force` — never edit the installed copy directly.
