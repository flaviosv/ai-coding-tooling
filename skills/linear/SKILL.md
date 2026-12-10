---
name: linear
description: 'Linear extension for the code skill (a `code` extension): a Feature becomes a Linear issue, each IC a sub-issue, a Task an issue, design.md and plan.md become documents, and issues move through In Progress, In Review and Done. Applies only in a repository whose instructions have a `Linear:` line, or when the request names Linear or a Linear issue id. Use when code work runs there, or the user says "work on ABC-123", "pick up this Linear issue", "link this repo to Linear" (pegar a issue, ligar o repo ao Linear). Do NOT use for Linear queries, triage or planning unrelated to a code Feature, IC or Task.'
license: CC-BY-4.0
metadata:
  author: flaviostudart@gmail.com
  version: 1.0.0
---

# Linear

The Linear side of the `code` skill, which drives the work: when it is not loaded, load it with the Skill tool before anything else. `code` fires lifecycle events; at each one, do what the section with that name says, with the Linear connector's tools, then hand back. An event with no section here needs nothing. Never edit `code`'s files and never change how it works.

## Setup

The repository's instruction file (`AGENTS.md`, else `CLAUDE.md`) names where its issues go, on one line: `Linear: <team> / <project>`. When the request calls for Linear and the line is missing, list the teams and projects, ask once which pair, and add the line. No Linear tools in the session: say so and treat the step as failed.

## Mapping

| `code` | Linear |
|---|---|
| Feature | one issue in the repository's project |
| IC | a sub-issue of the Feature issue, titled `IC NNN — <title>` |
| Task | one issue |
| Feature `design.md` | a document on the Feature issue, titled `Design — <Feature>` |
| IC `plan.md` | a document on the sub-issue, titled `Plan — IC NNN` |
| `pending.md` items, `progress.md` | not mirrored |

**State kept:** one file, `linear.md`, at the Feature folder root, holding `Feature issue: ABC-123`. Everything else is looked up: sub-issues by parent, documents on their issue, a Task's issue by the id in its branch name. An increment worktree that lacks the file uses the original checkout's copy.

## Rules for every write

- **Reuse before creating:** the issue the user referenced, else one found in the project with the same subject, else a new one. Never create a second issue for the same work; unsure whether it is the same, ask.
- **Keep what a person wrote.** Never overwrite an existing issue's title or description; add a document or a comment instead.
- **Statuses by name**, from the team's list: `Todo`, `In Progress`, `In Review`, `Done`. No `In Review`: leave the issue `In Progress` and say once that the team lacks it.
- **The Feature issue id never appears in an IC's branch, PR title or PR body:** Linear would link the PR to the Feature and move it on merge.
- Write in the Feature's language (a Task: the user's).
- Name each issue you create or move, with its link, in the reply.

## Events

### feature-created

Take the issue the user referenced, else find or create one: title = the Feature name, description = the question it answers, label `Feature`, status `Todo`. Write `linear.md`.

A Feature with no `linear.md` (started before Linear) gets this step at its next event, before that event's own.

### design-updated

Create the `Design — <Feature>` document on the Feature issue, or replace its content, with the whole `design.md`. The file is the source: edits made to the document in Linear are overwritten, comments on it stay.

### ic-open

1. Take the sub-issue `IC NNN — …` of the Feature issue. One already `In Review` or `Done` means the number is taken: stop and say that increment's PR is not in the Feature branch yet. Else take the issue the user referenced, never the Feature issue itself, setting its parent to the Feature issue (it already has another parent: ask); else create the sub-issue with the Feature issue as parent, in the same team and project, its description the increment's goal and the items it works.
2. Set it `In Progress`, and the Feature issue too if it is not already.
3. Supply the increment branch name: the sub-issue's `gitBranchName`, which carries its id and links the PR. Never invent one.

### plan-updated

Create the `Plan — IC NNN` document on the sub-issue, or replace its content, with the whole `plan.md`.

### task-start

An issue that is a Feature issue, or a sub-issue of one, is that Feature's work and not a Task: say so and follow the Feature.

1. Take or create the issue (see Rules): label `Bug` for a bug, `Improvement` otherwise; description = the request.
2. Set it `In Progress`.
3. Supply the Task branch name: the issue's `gitBranchName`.

### pr-opened

The issue is the one whose id the branch carries: the sub-issue for an IC, the issue for a Task.

1. Add `Fixes ABC-123` to the PR body when it is not there (`gh pr edit <id> --body-file …`, or `az repos pr update --id <id> --description …`), keeping the rest of the body.
2. Check the issue's attachments for the PR; absent (no Git integration for that host), add it as a link.
3. Set the issue `In Review`.

### ic-close

The increment is closed in `code` once its PR is open; the issue is not. **Never set `Done` while a PR is open:** it stays `In Review` until the merge (see Merged work). With no PR: nothing to deliver, or delivered straight to a branch by the repository's rules, set `Done`; a host without PRs, set `In Review` and comment with the branch name.

### task-close

Same as `ic-close`.

### feature-close

Run Merged work first. Every sub-issue `Done` or `Canceled`: set the Feature issue `Done`. Otherwise set it `In Review`, and list the sub-issues still open with their PRs.

## Merged work

Linear's Git integration sets `Done` on merge when it is connected. Do not depend on it: whenever this skill is loaded for a Feature or Task, including a "where was I", check the PR of each of its open issues that has one (`gh pr view <url> --json state`, or `az repos pr show --id <id>`). Merged: set `Done`. Closed without a merge: say so and ask. A Feature issue `In Review` whose sub-issues are all `Done` or `Canceled` is set `Done`.

## Examples

**Feature.** User: "new feature: retry failed payments", in a repo with `Linear: ENG / Billing`. `feature-created` finds no match and creates `ENG-40` in Billing, writes `linear.md`. Each save of `design.md` updates the `Design — …` document on `ENG-40`. Opening IC 001 creates sub-issue `ENG-41`, sets it and `ENG-40` `In Progress` and returns its branch name. The PR gets `Fixes ENG-41` and the issue goes to `In Review`; the merge makes it `Done`.

**Task from an issue.** User: "work on ENG-52". `task-start` reads it, leaves its text alone, sets `In Progress` and returns its branch name. After the PR: `In Review`.

## Troubleshooting

- **The Feature issue turned `Done` while ICs remain:** the team closes a parent when its sub-issues are done. The next `ic-open` sets it back to `In Progress`; tell the user the setting is in the team's workflow settings.
- **An issue went back to `In Progress` after the PR opened:** the team's "PR opened" automation points there. Set `In Review` again and tell the user to point the automation at `In Review`.
- **A merged PR left its issue in `In Review`:** the Git integration is not connected or has no rule for that target branch. Merged work sets it `Done`.
- **A write fails** (login, permission, network): report it and retry at the next event. A branch name that cannot be supplied stops `code`; never fall back to another name.
