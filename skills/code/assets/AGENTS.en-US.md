# AGENTS.md — Feature: {{TOPIC}}

This folder holds one Feature, worked in small numbered slices. Load the `code` skill before changing `pending.md` or any slice folder: it holds the procedures, and its `scripts/pending.py check` must pass after every edit to `pending.md`.

## Map

| Path | What it is | Read it when |
|---|---|---|
| `design.md` | The Feature design: problem, decisions and deliverables for the whole topic, approved by the user | Before opening any slice |
| `NNN-<slug>/` | One slice and everything it produces; a complex slice has its own `plan.md` | Working on that slice |
| `pending.md` | Status of every slice, and every item of this Feature with its status and the slice that works it | Before choosing what to do next |
| `progress.md` | Summary of what each slice has decided, done and changed so far | Resuming work, or before touching a slice you did not start |

## Rules

- **Decisions already closed in `design.md` are input, not agenda.** Reopening one needs a named reason.
- **Keep `pending.md` current.** Update an item's status the moment it moves, not when the slice closes.
- **Pursue the slice's goal with minimal interruption, whatever skill or method does the work.** Stop and ask only for a contradiction, an ambiguity that changes the result, an architecture approach, a materially better strategy, or a similar decision that is the user's to make (scope change, reopening a closed decision, irreversible action, something only the user can supply). Otherwise decide, proceed and report at the end.
- **A slice never closes with an open gap.** Each gap from the independent verification becomes a fix in the same slice, or goes to the user and enters `pending.md` only with their acceptance recorded.
- **`Done` and `Rejected` items live in the Done table, not the items table.** Closing one moves its row there, unchanged.
- **Out-of-scope items you want to keep live in side tables**, a `##` heading with the same columns below the Done table (for example `## Future Features`). Parking moves a row there unchanged; side-table items are not worked until brought back.
- **A slice is `Done` only when its work is committed and its PR is open.** Uncommitted changes keep it `In Progress`.
- **One slice at a time, each in its own branch from the Feature branch.** The user merges every PR; the next slice starts only after the previous one is merged.
- **On closing a slice, feed the learning back** into `design.md` (the decision, deliverable or evidence it changed), pointing to the slice folder.
- **Keep `progress.md` current.** When a slice decides, finishes, changes, customizes or adds something worth knowing later, append one line to that slice's section. A summary, not a transcript.
- **`slice <x>` is the folder `<x>`** (`slice 3`, `IC 3` → `003-<slug>/`), never item `<x>`.
- **A design or plan counts as approved only after the user says so explicitly**; its first line then reads `Status: Approved on YYYY-MM-DD`.
- **Versioned:** {{VERSIONED}}
- **Branch:** {{BRANCH}}
