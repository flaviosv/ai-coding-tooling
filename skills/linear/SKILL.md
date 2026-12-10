---
name: linear
description: 'Linear extension for the code skill (a `code` extension): a Feature becomes a Linear issue, a Task an issue, every slice of either a sub-issue, design.md and plan.md become documents, and issues move through In Progress, In Review and Done. Applies only in a repository whose instructions have a `Linear:` line, or when the request names Linear or a Linear issue id. Use when code work runs there, or the user says "work on ABC-123", "pick up this Linear issue", "link this repo to Linear" (pegar a issue, ligar o repo ao Linear). Do NOT use for Linear queries, triage or planning unrelated to a code Feature, slice or Task.'
license: CC-BY-4.0
metadata:
  author: flaviostudart@gmail.com
  version: 2.0.0
---

# Linear

The Linear side of the `code` skill, which drives the work: when it is not loaded, load it with the Skill tool before anything else. `code` fires lifecycle events; at each one, do what the section with that name says, with the Linear connector's tools, then hand back. An event with no section here needs nothing. Never edit `code`'s files and never change how it works.

## Setup

The repository's instruction file (`AGENTS.md`, else `CLAUDE.md`) names where its issues go, on one line: `Linear: <team> / <project>`. When the request calls for Linear and the line is missing, list the teams and projects, ask once which pair, and add the line. No Linear tools in the session: say so and treat the step as failed.

## Mapping

| `code` | Linear |
|---|---|
| Feature | one issue in the repository's project (the parent) |
| Task | one issue (the parent) |
| Slice, of a Feature or a Task | a sub-issue of the parent, titled `Slice NNN — <title>`, even when there is only one |
| Feature `design.md` | a document on the parent, titled `Design — <Feature>` |
| Slice `plan.md` | a document on the sub-issue, titled `Plan — Slice NNN` |
| Task `plan.md` | a document on the parent, titled `Plan — <Task>` |
| `pending.md` items, `progress.md` | not mirrored |

**Branch names**, which carry the parent's id: a Feature `feature/ABC-123_<slug>`; a Task the same, or `fix/ABC-123_<slug>` for a bug. `code` derives each slice branch from it (`…_001`), so supply none for a slice.

**State kept:** one file, `linear.md`, at the Feature folder root, holding `Feature issue: ABC-123`. Everything else is looked up: sub-issues by parent, documents on their issue, a Task's issue by the id in its branch name. A worktree that lacks the file uses the original checkout's copy.

## Rules for every write

- **Reuse before creating:** the issue the user referenced, else one found in the project with the same subject, else a new one. A sub-issue is the one with that slice number under the parent (`IC NNN — …` is its former title). Never create a second issue for the same work; unsure whether it is the same, ask.
- **Keep what a person wrote.** Never overwrite an existing issue's title or description; add a document or a comment instead.
- **Statuses by name**, from the team's list: `Todo`, `In Progress`, `In Review`, `Done`, `Canceled`. No `In Review`: leave the issue `In Progress` and say once that the team lacks it.
- **The parent follows its own PR only:** `In Review` when the PR to the default branch opens, `Done` when it is merged. A slice never moves it past `In Progress`, even with every sub-issue `Done`.
- Write in the Feature's language (a Task: the user's).
- Name each issue you create or move, with its link, in the reply.

## Events

### feature-start

Take the issue the user referenced, else find or create one: title = the Feature name, description = the question it answers, label `Feature`, status `Todo`. Supply the Feature branch name `feature/ABC-123_<slug>`.

### feature-created

Write `linear.md`. A Feature with no `linear.md` (started before Linear) takes or creates its issue and writes the file at its next event, before that event's own; its branch keeps its name.

### task-start

An issue that is a Feature issue, or a sub-issue of one, is that Feature's work and not a Task: say so and follow the Feature.

1. Take or create the issue (see Rules): label `Bug` for a bug, `Improvement` otherwise; description = the request.
2. Set it `In Progress`.
3. Supply the Task branch name.

### design-updated

Create the `Design — <Feature>` document on the parent, or replace its content, with the whole `design.md`. The file is the source: edits made to the document in Linear are overwritten, comments on it stay.

### slices-planned

Make the parent's sub-issues match the slice list: create each missing one in the same team and project, status `Todo`, description = the slice's goal and its items or acceptance criteria; set the sub-issue of a dropped slice `Canceled`. A referenced issue that is not the parent and matches one slice becomes that sub-issue (it already has another parent: ask).

### slice-start

Set the sub-issue `In Progress`, and the parent too if it is not already. No sub-issue yet: create it as in `slices-planned`.

### plan-updated

Create the plan document where Mapping says, or replace its content, with the whole `plan.md`.

### slice-done

The slice waits for the user's evaluation.

1. With a PR of its own, add `Fixes <sub-issue id>` and `Part of <parent id>` to its body (see PR bodies) and link it. `Part of` does not close: the slice branch carries the parent id, and the parent must not move on that merge.
2. Set the sub-issue `In Review`. Nothing to deliver (no commit ahead): set it `Done`. A host without PRs: `In Review` and a comment with the branch name.
3. Keep the parent `In Progress`.

### slice-merged

Set the sub-issue `Done`. Keep the parent `In Progress`.

### pr-opened

The PR from the Feature or Task branch to the default branch.

1. Add `Fixes <parent id>` to its body, and `Fixes <sub-issue id>` for a slice that had no PR of its own; link it.
2. Set the parent `In Review`.

### feature-close

The final PR is merged: set the parent `Done`, and any sub-issue still `In Review` whose work it carried. A sub-issue left in `Todo` or `In Progress`: leave the parent as it is and list them.

### task-close

Same as `feature-close`; also when the repository's rules delivered the work with no PR.

## PR bodies

Add the line only when it is not there, keeping the rest of the body: `gh pr edit <id> --body-file …`, or `az repos pr update --id <id> --description …`. Then check the issue's attachments for the PR; absent (no Git integration for that host), add it as a link.

## Merged work

Linear's Git integration sets `Done` on merge when it is connected. Do not depend on it: whenever this skill is loaded for a Feature or Task, including a "where was I", check the PR of each of its issues `In Review` (`gh pr view <url> --json state`, or `az repos pr show --id <id>`). Merged: set it `Done`. Closed without a merge: say so and ask.

## Examples

**Feature.** User: "new feature: retry failed payments", in a repo with `Linear: ENG / Billing`. `feature-start` creates `ENG-40` and returns `feature/ENG-40_retry-failed-payments`. The design is saved to a document on `ENG-40` and approved with three slices: `slices-planned` creates `ENG-41` to `ENG-43`. Slice 001: `ENG-41` goes `In Progress`, then `In Review` with its PR to the Feature branch, then `Done` on merge. After slice 003 is merged, the PR to `main` moves `ENG-40` to `In Review`; its merge makes it `Done`.

**Task with one slice.** User: "work on ENG-52" (a bug). `ENG-52` goes `In Progress` with branch `fix/ENG-52_<slug>`, `slices-planned` creates one sub-issue, and the single PR to `main` carries `Fixes` for both; both go `In Review`, then `Done`.

## Troubleshooting

- **The parent moved on a slice PR** (`In Review` or `Done` while slices remain): the slice branch carries the parent id, so the team's Git automation acted on it. Set the parent `In Progress` again and tell the user to limit that automation to the default branch, in the team's workflow settings.
- **The parent turned `Done` when its sub-issues did:** the team closes a parent automatically. Set it back and tell the user where the setting is.
- **An issue went back to `In Progress` after the PR opened:** the team's "PR opened" automation points there. Set `In Review` again and tell the user to point it at `In Review`.
- **A merged PR left its issue in `In Review`:** the Git integration is not connected or has no rule for that target branch. Merged work sets it `Done`.
- **A write fails** (login, permission, network): report it and retry at the next event. A branch name that cannot be supplied stops `code`; never fall back to another name.
