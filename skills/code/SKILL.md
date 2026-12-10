---
name: code
description: 'Runs code work through one delivery flow: a Feature under docs/features/NAME/ (approved design.md, numbered increments called ICs, plan.md, pending.md, progress.md), or a Task for a bug or small adjustment. Every IC and Task gets its own branch in an exclusive git worktree and ends in a PR with no assignee, never a direct push. Fires lifecycle events to an installed extension skill (tracker, wiki). Use when the user wants to start or resume a feature, open or close an IC (IC 3, incremento 003), add or update pending items, log progress, fix a bug or make a small adjustment (nova feature, retomar, corrigir um bug, fazer um ajuste). Formerly increment-flow. Do NOT use for questions that change no code, for reviewing a PR, or for lists outside docs/features/ and docs/research/.'
license: CC-BY-4.0
metadata:
  author: flaviostudart@gmail.com
  version: 3.0.0
---

# Code

Delivers code work in one of two sizes:

- **Feature:** heavy work, kept small: one Feature folder, a `pending.md` that tracks the status of each increment and lists everything still to do, a `progress.md` that summarizes what each increment has done so far, and numbered increment folders (**ICs**) that each answer one small, verifiable question or delivery.
- **Task:** a bug fix or small adjustment that needs no folder (see Tasks). The steps under Always, before anything else apply to a Feature only, except the last.

## Always, before anything else

1. **Resolve the active Feature.** It is the `docs/features/<slug>/` folder this conversation is working in. A folder under `docs/research/` (created before 3.0.0, when a Feature was called a research) is a Feature too: work it where it is, never move it, and read `increment-flow` in its files as this skill. "The pending.md", "add an item", "item 4" always mean that folder's `pending.md`. If the conversation, memory or context points at more than one Feature folder or `pending.md` and nothing in the current request settles which, stop and ask. Never pick one, and never write to a `pending.md` you found by searching.
2. **Read the Feature's `AGENTS.md`** unless it is already in context. Claude Code skips a subfolder's `AGENTS.md` when the repository has a `CLAUDE.md` above it, so do not count on it having loaded. A Feature created in the earlier format has a `CLAUDE.md` in its folder and no `AGENTS.md`: rename it to `AGENTS.md` first (`git mv` when tracked, `mv` otherwise), keep its content, say so in the reply, and read it. If both files exist, stop and ask. The skill never creates a `CLAUDE.md` in a Feature folder.
3. **Read the active `pending.md` before editing it.** Edit it in place and keep everything you do not change byte-identical. If it has no increments table, create it before anything else (see The increments table). If its items table holds `Done` or `Rejected` items, move them to the Done table right then, creating the table when missing (see Move to the Done table).
4. **Read `progress.md` and the Feature's `design.md` when resuming or entering an increment you did not start**, to learn what was decided and done so far. A Feature that has no `progress.md` yet is not an error: see Log progress. A Feature started before 2.0.0 has its initial research in `001-*/` instead of a `design.md`: read that.
5. **Validate after every edit to `pending.md` or `progress.md`:** `python3 <this skill>/scripts/pending.py check <pending.md>`, which checks both files. Fix every reported line before replying. Use `pending.py next <pending.md>` for the next item number and the next increment number; never count by eye.
6. **An extension may exist** (see Extensions): if one is among the skills available in the session, load it with the Skill tool.

## Layout

```text
docs/features/<slug>/
├── AGENTS.md          rules and map for agents (from assets/AGENTS.<lang>.md)
├── pending.md         increments table + items table + Done table + any side tables + one section per item (from assets/pending.<lang>.md)
├── progress.md        short summary per increment of what was decided and done (from assets/progress.<lang>.md; the file is always named progress.md)
├── design.md          the Feature design, approved by the user before any increment opens
├── 001-<slug>/        the first increment: plan.md, and design.md when it needs one of its own
└── 002-<slug>/ …      one folder per increment, in the order they open
```

Increment folders are `NNN-<slug>`: three digits, then a short ASCII kebab-case slug (no accents) in the Feature's language. Everything an increment produces lives in its folder. An increment does not need the full flow; a small fix can go straight to work. An extension may keep its own files at the Feature root; the skill leaves them alone.

## Design and plan

- **The Feature has one `design.md`, at its root.** It is a high-level design the user can validate: the problem, how the work will go, the decisions, and the deliverables the increments will carry. An increment may also have its own `design.md`, in its folder; it never replaces the Feature's.
- **An increment ideally has a `plan.md`, in its folder**, implementing one deliverable of the Feature design. An increment that serves no deliverable of the design is allowed; say so in its plan.
- **Names and places are fixed:** exactly `design.md` and `plan.md`, directly in the Feature or increment folder. Never `.design/`, `.specs/` or another name. Whatever skill or method writes them, hand it the path; if it wrote elsewhere, move the file to its place and say so.
- **First line, status:** `Status: Draft` while it is being written; `Status: Approved on YYYY-MM-DD` (pt-BR `Estado: Rascunho` / `Estado: Aprovado em YYYY-MM-DD`). It turns approved only after the user explicitly approves that document in the conversation; a method's own confirmation does not count. Then log a `decision` line when an increment is in play, and fire the approval event (see Extensions).
- **A change to an approved document** keeps it approved unless it changes scope or a decision; then ask for approval again. Every saved change to the Feature's `design.md` fires `design-updated`, and to an increment's `plan.md` fires `plan-updated`; an increment's own `design.md` fires no event.

**`IC <x>` means increment `<x>`**, in either language and however it is written (`IC 3`, `IC03`, `IC-003`): the folder `003-<slug>/` and the Increment column value `003`. It never means item `<x>`.

## The increments table

Sits right above the items table, under `## Increments` (pt-BR `## Incrementos`). One row per increment folder, in ascending order, columns `Increment Number | Title | Status` (pt-BR: `Número do Incremento | Título | Estado`):

| Column | Holds |
|---|---|
| Increment Number | the 3-digit number of the folder `NNN-<slug>/` |
| Title | a short title of what the increment does |
| Status | `Open` (`Aberto`): the folder exists and nothing has been done in it. `In Progress` (`Em Andamento`): anything has been done in it, such as a discovery, a plan or any work. `Done` (`Feito`): closed, with every item pointing at it closed, its work committed on its increment branch, the PR open and its worktree removed (see The increment branch) |

`pending.py check` fails when the table is missing, an increment folder has no row, a row has no folder, an `Open` increment has an item past `Open`, or a `Done` increment has an item that is not closed.

**A `pending.md` without this table** (a Feature created before it existed) is evaluated before anything else is done to it: insert `## Increments` and the table right above the items table's heading (`## Items`, pt-BR `## Itens`), one row per increment folder. Title is the title of the one item that carries that increment, else the slug as words. Status comes from the evidence, never from the table's absence:
- an item with that increment in a working status, or any entry in its `progress.md` section, or documents inside the folder: `In Progress`;
- every item pointing at it closed and at least one: `Done`;
- otherwise `Open`.

Name every inferred status in the reply and ask about the ones the evidence does not settle. Then run `check`.

## The items table

The items table holds every item that is not `Done` or `Rejected`. Columns `# | Item | Status | Depends on | Increment | Details` (pt-BR: `# | Item | Estado | Depende de | Incremento | Detalhe`). Each cell holds only what its column defines, and `pending.py check` enforces it:

| Column | Holds | Never |
|---|---|---|
| `#` | the section number; never changes, never reused | a reordering index |
| Item | the short title, identical to the section title (without the status suffix) | `§N` prefixes |
| Status | exactly one value from the status table in `pending.md` | notes, increment names, dates |
| Depends on | item numbers only (`3`, `3, 5`) or `—` | "merge in main", links, prose; external blockers go in the section |
| Increment | the increment number only (`002`) or `—` | links, two numbers; when an item moves to a new increment, the column shows the current one and the section lists the earlier ones |
| Details | a short summary of what needs to be done, up to 200 characters | commits, dates, history; those go in the section |

Sections are `## N — <Item>`. A closed item's title ends with its status in lowercase parentheses: `(done)`, `(declined)`, `(rejected)`; pt-BR `(feito)`, `(recusado)`, `(rejeitado)`.

Dates are always `YYYY-MM-DD`, in both languages.

## The Done table

Sits right below the items table, under `## Done Items` (pt-BR `## Itens Feitos`), with the same columns as the items table. It holds every `Done` and `Rejected` item and nothing else; the items table holds none. `Declined` items stay in the items table. A row keeps its `#` and every other cell as it was: moving it is a cut and paste, never a renumbering, and Depends on and sections keep citing the same numbers.

`pending.py check` fails on a `Done` or `Rejected` row in the items table, on any other row in the Done table, and on a number that appears in both tables.

## Side tables

Items that stay documented but leave the Feature's working scope (a "Future Features" list, ideas for later) go in a **side table**: any `##` heading other than the increments, items and Done headings, followed by a table with the same columns as the items table. The user names it (`## Future Features`, in whatever language they use); nothing is declared up front, and the table is created the first time an item is parked in it. Side tables sit after the Done table, in the order they were created, and there can be as many as the user wants.

- **Parked row:** cut and pasted unchanged, keeping its `#`, its Status and every other cell, so where the item stopped stays visible. Nothing is renumbered and its section keeps its number and title, with no status suffix.
- **What belongs there:** the statuses the items table accepts (`Open` to `Implementing`, and `Declined`). `Done` and `Rejected` rows still go only to the Done table.
- **Not worked:** a parked item is outside the Feature. "Where was I", the increments table's agreement with its items and any increment's work ignore it until it is brought back. Its Increment column may still name an earlier increment.
- **Numbers:** unique across every table; `pending.py next` counts them all.

`pending.py check` fails on a side table with no heading, on a name that is reserved (`Increments`, `Items`, `Done Items`, or their pt-BR forms) or that looks like an item section (`7 — …`), on two side tables with the same name, and on the same row rules as the items table.

## Language

**An existing `pending.md` decides the language.** Detect it from the table header and write everything in that Feature (rows, sections, `AGENTS.md`, increment documents) in it. Never translate or switch an existing Feature, whatever the user, the repository or the other signals below say.

**A new Feature is en-US unless the signals say pt-BR.** Look for them before creating anything: instruction files in force (the repository's `AGENTS.md`/`CLAUDE.md` at any level, the user's global instructions) that set pt-BR as the language for documents; the repository's own docs or its other Feature folders written in pt-BR; the user writing in pt-BR or asking for it. When you create the Feature, name the language and the signal that chose it in one line.

Status values follow the file's language: en-US Open, Researching, Researched, Planning, Planned, Implementing, Done, Declined, Rejected; pt-BR Aberto, Em Pesquisa, Pesquisado, Em Planejamento, Planejado, Desenvolvimento, Feito, Recusado, Rejeitado.

## Procedures

### Start a new Feature

Trigger: the user starts work that needs a design or several PRs (smaller work is a Task), on a topic that has no folder under `docs/features/` or `docs/research/`.

1. Agree on the topic name and slug (kebab-case). If `docs/features/<slug>/` already exists, it is not new: stop and ask whether to continue it.
2. Choose the language (see Language).
3. Fire `feature-start` (see Extensions). The extension may decide the versioning of step 4 and the Feature branch of step 8.
4. Check whether git ignores the folder: `git check-ignore -q docs/features/<slug>/pending.md`. If it is ignored, keep it local and say so. If the extension decided the versioning, apply it without asking. Otherwise ask whether the Feature should be pushed with the repository; on "no", add `docs/features/` to `.git/info/exclude` (local, changes no versioned file) unless the user prefers `.gitignore`.
5. Create `pending.md` from `assets/pending.<lang>.md` (item 1 is the Feature design, with no increment): `{{TOPIC}}` = topic name, `{{DATE}}` = today, `{{SUMMARY}}` = one line of what the Feature must answer (200 characters max), `{{QUESTION}}` = the question in the user's words. No increment folder is created: the first one opens after the design is approved.
6. Create `progress.md` (never `progress.<lang>.md`) from `assets/progress.<lang>.md`, with `{{TOPIC}}` and `{{ORIGIN}}` = `Started with the Feature.` (pt-BR `Começou junto com a feature.`). Its first increment section is added when that increment opens.
7. Create `AGENTS.md` from `assets/AGENTS.<lang>.md`, with `{{VERSIONED}}` filled from step 4 (see the next block) and `{{BRANCH}}` from step 8.
8. **Feature branch:** the branch the extension supplied, else the branch checked out now. Increments branch from it and open their PRs to it (see The increment branch).
9. Run `pending.py check`, then fire `feature-created`. Then offer to start the Feature design, written to `docs/features/<slug>/design.md` (see Design and plan). No increment opens before it is approved.

`{{VERSIONED}}` values:
- Pushed: en-US `yes — committed with the repository.`; pt-BR `sim — vai para o repositório com o resto do código.`
- Local: en-US ``no — excluded from git. Files outside this folder never cite this folder, its paths or its item numbers: the link dies for every other reader. The reasoning goes into an ADR or the project docs.``; pt-BR ``não — fora do git. Arquivo fora desta pasta nunca cita esta pasta, os caminhos dela nem os números de item: o link morre para qualquer outro leitor. O porquê vai para um ADR ou para a documentação do projeto.``

### Add an item

1. **Check for a duplicate first.** Compare each item the user asks to add against every item in `pending.md`, in every table (items, Done, side), reading its row and its section. Same goal and scope is a duplicate even when worded differently.
   - **Already present:** add no row and no section. Append what the request brings that the section does not already say, as a dated paragraph (`YYYY-MM-DD: …`) in that item's section; if it brings nothing new, change nothing. Tell the user it is already item N and what you added. Shorten the Details cell only as in Update an item, then run `check`.
   - **Present but closed** (Done, Declined, Rejected): tell the user and ask whether to reopen it; never reopen it or register a new item on your own. Reopening a `Done` or `Rejected` item also moves its row back to the items table, at its numeric place, and drops the status suffix.
   - **Present in a side table:** tell the user which table it is in and ask whether to bring it back (see Bring items back); never register a new item for it on your own.
   - **Partly covered:** the covered part goes to the existing item's section as above; only the uncovered rest becomes a new item.
   - **Unsure whether it is the same item:** ask.
2. `pending.py next` gives the number N.
3. Append the row at the end of the table: Status `Open` (`Aberto`), Depends on and Increment as the user said or `—`, Details as a short summary. Beyond what the user said, link the new item to an existing one in Depends on only when you are confident the new item cannot be done or verified until that item is `Done`; being on a related topic is not enough. Name every link you inferred in the reply.
4. Append the section `## N — <Item>` at the end of the file: first line `Registered on YYYY-MM-DD.` (`Registrado em YYYY-MM-DD.`), then the full request, quoting the user's words when they set scope.
5. Run `check`.

### Update an item

Move the status the moment the work moves, not when the increment closes:

| Event | Status (en-US / pt-BR) |
|---|---|
| A discovery or design starts on the item | Researching / Em Pesquisa |
| The discovery or design reaches a verdict (a design: once approved) | Researched / Pesquisado |
| The plan starts | Planning / Em Planejamento |
| The plan is approved | Planned / Planejado |
| Implementation starts, or work starts on an item without a plan | Implementing / Desenvolvimento |

The first time an item of an increment leaves `Open`, set that increment to `In Progress` in the increments table. It also becomes `In Progress` the moment anything else is done in it, such as a discovery, a plan or any work without an item.

Any new fact (a decision, a blocker, a note from the user) goes into the item's section as a dated paragraph. Only shorten the Details cell when it would otherwise stop describing what is left. Run `check`.

### Close an item

1. Set the status: `Done` when delivered and proven, `Declined` when decided not to do, `Rejected` when out of the current scope.
2. Add the suffix to the section title: `(done)`, `(declined)` or `(rejected)`.
3. Right under the title, add one line pointing to what was delivered or why it closed: increment folder, commit, date.
4. A `Done` item from an increment with independent verification closes only with no open gap: each gap is fixed in the same increment, or goes to the user and enters `pending.md` as a new item only with their acceptance recorded in its section.
5. A `Done` or `Rejected` item is not closed until its row is in the Done table (see Move to the Done table).
6. Run `check`.

### Move to the Done table

Trigger: closing an item as `Done` or `Rejected`, or finding such rows in the items table.

1. If `pending.md` has no Done table, create it right below the items table: heading `## Done Items` (pt-BR `## Itens Feitos`) and the same header row as the items table.
2. Cut each `Done` and `Rejected` row from the items table and paste it into the Done table in ascending `#` order, unchanged.
3. Run `check`.

Say in the reply which items moved.

### Park items

Trigger: the user asks to move items out of the Feature's working scope into a named table ("move 5 and 7 to Future Features").

1. Name the table exactly as the user gave it. If `pending.md` has no side table with that name, create it right below the last table (the Done table, or the last side table): heading `## <name>` and the same header row as the items table. Otherwise reuse it.
2. Items the user named that are `Done` or `Rejected` stay where they are; say so. Any other item can be parked, whatever its status.
3. If an item still in the items table depends on a parked item, or an increment `In Progress` works it, say so and ask before moving it: the dependent would wait on something outside the Feature.
4. Cut each row from its table and paste it into the side table in ascending `#` order, unchanged. Leave the section as it is.
5. When an increment is in play, log one `decision` line in `progress.md` naming the items and the table.
6. Run `check`. Say in the reply which items moved and to which table.

### Bring items back

Trigger: the user wants a parked item worked again.

1. Cut the row from the side table and paste it into the items table at its numeric place, unchanged. Leave a side table that became empty in place.
2. Run `check`. Say which items came back.

### Remove an item

Only for an item registered by mistake: no work started, not cited elsewhere. Delete its row and its section. Anything else is closed as `Declined`, never removed, because "item N" may be cited in sections or increment documents. Run `check`.

### Open an increment

1. Read the Feature's `design.md` (or, in a Feature started before 2.0.0, the initial research in `001-*/`) and `pending.md`. Decisions closed there are input; reopening one needs a named reason. A Feature whose `design.md` is not approved yet opens no increment: say so and stop.
2. Prefer one increment at a time. If another increment is `In Progress`, say so and open the new one only if the user confirms.
3. `pending.py next` gives the increment number. Agree the slug, then fire `ic-open` (see Extensions); the extension may supply the increment branch name.
4. Before writing any file, create the increment branch in its own worktree and work from there (see The increment branch).
5. Create `NNN-<slug>/` and append its row to the increments table: Title, Status `Open` (`Aberto`).
6. Set the Increment column to `NNN` on every item the increment works, and move their status as the work starts.
7. Append the section `## Increment NNN — <slug>` (pt-BR `## Incremento NNN — <slug>`) at the end of `progress.md`, with the same slug as the folder; create the file first if the Feature has none (see Log progress).
8. Its `plan.md`, and its `design.md` when it has one, go in `NNN-<slug>/` (see Design and plan).

### Work an increment

The increment's goal (its row in the increments table and the items it works) is the contract. Whatever skill, method or plain work carries it out (discovery, plan, implementation, verification), the agent pursues that goal to the end with minimal interruption: it decides, proceeds and reports at the end.

**Stop and ask only for a decision that is the user's to make:**
- **Contradiction:** two sources that cannot both hold (the request, the goal, decisions closed in the Feature design, the code, the docs).
- **Ambiguity:** more than one reading of the goal or a requirement, with materially different results and a cost to reverse the wrong one. Otherwise take the likelier reading, name it in the reply and proceed.
- **Architecture approach:** a structural choice (boundaries, dependencies, data model, public interface) that is hard to reverse or shapes the work that follows.
- **Better strategy:** a materially better way to reach the goal than the one asked or agreed, with what it changes in scope, cost or risk.
- **Similar decisions:** changing the goal or scope, reopening a closed decision, a destructive, irreversible or outward-facing action, or something only the user can supply (access, credential, approval).

**These are not reasons to stop:** confirming the next step, asking permission for work already inside the goal, choosing between equivalent options (pick one; log it as a `decision` when a later reader would need it), reporting progress, offering to continue, or a pause a method inserts by habit. A gate the user explicitly turned on for this work stays.

When a stop is warranted: one message, the decision named, the options, a recommendation; group independent questions into the same message; keep working on whatever the question does not block; resume on the answer. Log the answer as a `decision` (see Log progress).

### The increment branch

Nothing an increment produces is pushed to the Feature branch. The **Feature branch** is the one in the `Branch:` line of the Feature's `AGENTS.md`; a Feature without that line (started before 2.0.0) uses the branch checked out when the increment opens and gets the line written then. Each increment works, commits and pushes on its own branch, inside a worktree used for that increment alone, and reaches the Feature branch only through a pull request. The worktree is created when the increment opens and removed when it closes.

- **Name:** the name the extension supplied at `ic-open`; otherwise `<feature-branch>_ic<NNN>`, with the 3-digit increment number (`feat/billing_ic003`). The PR target is always the `Branch:` line, never derived from the name. An extension that must supply the name and cannot (its tracker failed): stop and ask; never fall back silently.
- **Worktree path:** always `<repo-root>/.worktrees/<name>`, where `<name>` is the branch name without its type prefix (the first segment up to `/`, such as `feature/` or `feat/`) and with every remaining `/` replaced by `-` (`feature/billing_ic003` → `.worktrees/billing_ic003`); `<repo-root>` is the original checkout's top level (`git rev-parse --show-toplevel` outside any increment worktree). Never create it anywhere else: not beside the repository, not in `.worktree` (singular) or `.claude/worktrees`. The folder is inside the repository, so before the first `git worktree add` make sure it is ignored: if `git check-ignore -q .worktrees` fails, append `.worktrees/` to `$(git rev-parse --git-common-dir)/info/exclude`, which changes no tracked file.
- **Open:** `git worktree add -b <branch> <worktree-path> <feature-branch>`, before the first file of the increment is written. Uncommitted changes of the original checkout do not follow into it: when the increment needs them, stop and ask. If the checkout is already another increment's branch, stop and ask which branch is the base.
- **Exclusive:** the worktree holds that one branch and serves that one increment: it is never reused for another increment or for other work, and nothing of the increment is done in the original checkout. Every edit, command, test and commit of the increment, whoever or whatever skill or subagent does it, runs with the worktree as its working directory, so hand it the path.
- **Feature files:** a versioned Feature is read and edited in the worktree, where `pending.md`, `progress.md` and the increment folder are committed on the branch. A Feature kept out of git is absent from the worktree and stays at its path in the original checkout, which is the only place it is edited.
- **Work:** every commit of the increment goes on this branch; never commit or push to the Feature branch. Push only this branch, with `git push -u origin <branch>`.
- **Close:** merge the Feature branch into the increment branch, then the PR, then the worktree removal (see Close an increment). The user merges the PR; the increment does not wait for the merge.
- **Resumed:** find the worktree with `git worktree list` and move into it before touching anything. If it is gone but the branch exists, recreate it with `git worktree add <worktree-path> <branch>`. If work already landed on the Feature branch or in the original checkout, say so and ask before moving it.

### Close an increment

**First, fire `ic-closing`** (see Extensions), before step 1. It warns the extension that the increment is about to close, so it does what must happen before that. If the extension reports anything still pending, stop here: the increment stays `In Progress`, no PR is opened, and the reply says what is pending. Resume the close at this point once it is done.

1. **Check the work is committed.** `git status --short` must show nothing the increment changed or produced: code, tests, docs outside the Feature and, when the Feature is versioned, its folder and files. Anything uncommitted: stop, tell the user what is pending, and leave the increment `In Progress` until it is committed. A Feature kept out of git is exempt for its own folder; the changes outside it still count.
2. **Merge the Feature branch in, push the branch and open the PR** (see The increment branch):
   - An increment branch with no commit ahead of the Feature branch has nothing to deliver: open no PR, close its items and set it `Done` (step 3, with its `ic-close`), remove the worktree (step 7) and delete the branch.
   - **Merge before opening the PR.** In the worktree, `git fetch origin <feature-branch>`, then `git merge origin/<feature-branch> -m "chore: merge <feature-branch> into <branch>"` (the local Feature branch when it has no remote). Resolve every conflict in the increment branch, keeping what both sides intended, and commit the merge there; never rebase and never touch the Feature branch. Then run what proved the increment's work, plus `pending.py check` when `pending.md` or `progress.md` changed on either side, and fix what the merge broke. A conflict that only the user can settle (the two sides contradict each other, or a choice is hard to reverse) follows Work an increment: stop and ask, open no PR, leave the increment `In Progress`. A failed fetch is a network or login failure: handle it as a failed push below.
   - `git push -u origin <branch>`, then open one PR from it to the Feature branch, **with no assignee and no reviewer**: never pass `--assignee`, `--reviewer` or `--reviewers`, nor assign it to the user or anyone else. If a PR for that branch already exists, reuse it and push the new commits.
   - **Draft is allowed only while the increment is in progress.** A PR may be opened as a draft earlier (`gh pr create --draft`, `az repos pr create --draft true`), but a PR left at close must be active: when the work is done, the PR is never a draft.
   - The host comes from `python3 <this skill>/scripts/host.py`: `github`, `ado` or `other`.
   - GitHub remote: `gh pr create --base <feature-branch> --head <branch> --title … --body …` (no `--draft`). An existing draft PR: `gh pr ready <branch>`.
   - Azure DevOps remote: `az repos pr create --source-branch <branch> --target-branch <feature-branch> --title … --description …` (no `--draft`). An existing draft PR: `az repos pr update --id <id> --draft false`.
   - **Confirm it is active** after the push, before step 3: `gh pr view <branch> --json isDraft` is `false`, or `az repos pr show --id <id>` has `isDraft` false. A PR still in draft leaves the increment `In Progress`.
   - Any other remote: push only, and say no PR was opened.
   - Title and body are in the Feature's language and say what the increment delivers, why, and how to validate it, without depending on the conversation. A policy-required reviewer that the host adds on its own stays; say so.
   - Push or PR failure (login, network, permission): say so, leave the increment `In Progress` and its worktree in place, and retry on resume; `az login` and `gh auth login` are the user's step.
   - Once the PR is confirmed active, fire `pr-opened` (see Extensions).
3. Close its items (see Close an item) and set the increment to `Done` (`Feito`) in the increments table, then fire `ic-close`.
4. Reread its `progress.md` section against what the increment actually did and add any decision, change, customization or addition that is missing.
5. Feed the learning back: update the affected decision, deliverable or evidence in the Feature's `design.md` (in a Feature started before 2.0.0, the initial research in `001-*/`) and point to the increment folder. A change to `design.md` fires `design-updated`.
6. If the Feature is local (not versioned), check that nothing the increment changed outside the Feature folder cites the Feature, its paths or its item numbers.
7. **Remove the worktree. Mandatory, and always the last step.** From the original checkout, `git -C <worktree-path> status --short` must be empty and the branch must have nothing ahead of its upstream (`git rev-list @{u}..HEAD` empty). Steps 3 to 5 edit files, so commit them on the increment branch and push before checking. Then `git worktree remove <worktree-path>`, never with `--force`, and `git worktree prune`. A worktree that will not come out is not forced: say what blocks it and leave the increment `In Progress`. The local and remote branch stay, because the PR needs them; the user deletes them after merging. The increment is not closed while its worktree exists.

### Close a Feature

Trigger: the user says the Feature is finished. When closing an increment leaves no item to work, say the Feature can be closed; never close it on your own.

1. Every increment is `Done` and the items table holds nothing but `Declined` items and, once `design.md` is approved, the design item; side tables do not count. Otherwise say what is left and stop.
2. Fire `feature-close`.

### Tasks

A **Task** is one bug fix or small change that fits one PR and needs no design of its own. It has no Feature folder, `pending.md` or `progress.md`: the PR is its record. Work that needs a design or several PRs is a Feature: say so and ask. A request that names a Feature, an IC or one of their items is that Feature's work, not a Task.

1. Fire `task-start` (see Extensions); the extension may supply the branch name.
2. The base branch is the one checked out now. The branch is the supplied name, else `fix/<slug>` for a bug and `feat/<slug>` otherwise. Create it in its own worktree under the rules of The increment branch (same path rule, exclusive, ignored folder), then record the base: `git config branch.<branch>.codeBase <base>`. When the repository tracks nothing under `.specs/` (`git ls-files .specs` is empty), append `.specs/` to `$(git rev-parse --git-common-dir)/info/exclude`, so the work method's files do not block the delivery or the worktree removal.
3. Load the `tlc-spec-lean` skill with the Skill tool and carry the work with it, inside the worktree. It sizes itself: under about three files with no one-way door it writes no `plan.md` and still runs its independent review. Not installed: say so and stop; never replace it with your own process.
4. **A bug is reproduced first** by a test that fails, then fixed. When no test can reproduce it, say so in the reply with how the fix was proven instead.
5. This skill is the go-ahead to push the Task branch and open its PR, never to push the base branch.
6. Deliver as in Close an increment, steps 1 and 2, with the base branch (`git config branch.<branch>.codeBase`) in place of the Feature branch, firing `pr-opened` once the PR is active. Then fire `task-close`.
7. Remove the worktree as in Close an increment, step 7.

**Repository rules win.** Where the repository's instructions deliver another way (commit straight to a branch, no PR), follow them: skip the branch, worktree and PR they rule out, and still fire `task-start` and `task-close`.

**Resumed:** find the worktree with `git worktree list` and read the base from `git config`.

### Extensions

An **extension** is a skill that connects this flow to the tools of one environment: a board that tracks the work, a wiki that holds the design, a branch-naming rule. This skill never names one and works the same without it: with no extension, everything lives in the Feature's `.md` files.

**Finding it.** An extension may or may not exist; never assume one. A skill is an extension when its `description` in the skills available in the session says it is a `code` extension. A description may limit where the extension applies (a line in the repository's instructions, a tracker the request names): one whose condition does not hold here does not count and is not loaded. Exactly one: load it with the Skill tool, in full, as soon as this skill is used, even to answer a question about the flow, and never read parts of its file instead. Two or more: stop and ask which applies. None: skip every event silently; never ask about tracking.

**Events.** At each event, follow the extension's section with the event's name, then continue the procedure. A section the extension does not have is a no-op.

| Event | Fires | The extension may |
|---|---|---|
| `feature-start` | Start a new Feature, step 3, before any file | decide the versioning; supply the Feature branch |
| `feature-created` | Start a new Feature, step 9, once its files exist | link the Feature to outside work |
| `design-updated` | every saved change to the Feature's `design.md` | sync it outside |
| `design-approved` | the user approves the Feature's `design.md` | act on the approved design |
| `ic-open` | Open an increment, step 3, before the branch exists | supply the increment branch name; link the increment to outside work |
| `plan-updated` | every saved change to an increment's `plan.md` | sync it outside |
| `plan-approved` | the user approves an increment's `plan.md` | act on the approved plan |
| `ic-closing` | Close an increment, before step 1 | do what must happen before the increment closes; report anything still pending, which holds the close |
| `pr-opened` | once an increment's or a Task's PR is confirmed active | act on the PR |
| `ic-close` | Close an increment, after step 3 | close outside work |
| `feature-close` | Close a Feature, step 2 | close outside work |
| `task-start` | Tasks, step 1, before the branch exists | supply the Task branch name; link the Task to outside work |
| `task-close` | Tasks, step 6, after delivery | close outside work |

**Pass the context** each event needs: the Feature folder and name; the increment's folder, number, title and the items it works; the slug; the document's path; the branch and the PR target; the commit range against that target; the PR id and URL, or why there is none; any outside reference the user gave (an issue id or URL); for a Task, the request and whether it is a bug. The extension keeps its own files and state; the skill never edits them.

**Failures.** An extension step that fails (login, network, permission) is reported and retried at its next event or when the Feature is resumed; it never blocks the Feature's own files. The exceptions are a value this skill needs to go on, such as the increment branch name, and `ic-closing`: stop, and leave the increment `In Progress` until the extension's step succeeds.

### Log progress

Trigger: inside an increment, a decision is made, a task finishes, something changes, is customized or is added, and a later reader would need it to understand where the work stands.

1. Append one line at the end of that increment's section in `progress.md`: `- YYYY-MM-DD · <type> · <text>`. Types, en-US / pt-BR: `decision` / `decisão`, `done` / `feito`, `change` / `mudança`, `customization` / `customização`, `addition` / `adição`.
2. The text is one sentence of up to 200 characters. Say what was decided or done and, when useful, point to the file or item (`item 4`) instead of repeating it. Not a transcript: no attempts, no reasoning, nothing already clear from a commit or the item's section.
3. Entries go in the order they happen and are never rewritten; a later decision that reverses an earlier one is a new `decision` line.
4. Run `check`.

**A Feature already in progress with no `progress.md`:** create it at that point from `assets/progress.<lang>.md` (language from `pending.md`; the created file is named `progress.md`), with `{{ORIGIN}}` = `Started on YYYY-MM-DD, in the middle of the Feature: earlier events are not recorded here; see pending.md and the increment folders.` (pt-BR `Criado em YYYY-MM-DD, com a feature em andamento: os eventos anteriores não estão registrados aqui; veja o pending.md e as pastas dos incrementos.`), then append the section of the increment in play. Do not reconstruct history or fill in earlier increments. Tell the user the file starts mid-flow. If the increment in play itself began before the file, its section is partial by design; log from now on.

### Where was I

Read `pending.md` and the section of the latest increment in `progress.md`, and report, briefly: the increment `In Progress` (and, when its close is held at `ic-closing`, what the extension reported pending), then items in a working status with their increment, then `Open` items whose dependencies are all `Done`, then blocked items with what blocks them. Recommend the next one. Items in side tables are left out; mention only how many each holds.

## Examples

**Start.** User: "start a new Feature on the billing retry redesign". Actions: no `docs/features/billing-retry-redesign/`; no pt-BR signal (instructions, docs and the user all in English), so en-US; `git check-ignore` says not ignored, ask whether to push, user says keep local, add `docs/features/` to `.git/info/exclude`; no extension installed, so `feature-start` is skipped; create `pending.md` with item 1 `Feature design: billing retry redesign` and no increment, `progress.md`, and `AGENTS.md` with `Versioned: no …` and `Branch:` the branch checked out; `check` prints `ok`; offer to write `design.md`.

**Add with ambiguity.** User: "add a pending item: drop the legacy webhook". Context shows work in both `docs/features/billing-retry-redesign/` and `docs/features/tests-suite/`, and the request names neither. Actions: stop and ask which Feature. After the answer, `next` gives `item=7`; append row 7 and section `## 7 — Drop the legacy webhook`; `check`.

**Duplicate.** User: "add a pending item: retries must stop after 5 attempts, and log the last error". Item 4 `Cap retries at 5` is `Open` and its section does not mention logging. Actions: no new row or section; append `2026-10-14: log the last error when retries stop.` to section 4; reply that it is already item 4 and the logging detail was added; `check`.

**Log progress.** User: "we decided to keep one progress file per Feature". Active Feature has increment 003 in play. Actions: append `- 2026-10-16 · decision · One progress.md per Feature, one section per increment.` under `## Increment 003 — <slug>`; `check` prints `ok`.

**Feature already running.** User: "log that the retry cap is done" in a Feature with `pending.md` and `001-`/`002-` folders but no `progress.md`. Actions: create `progress.md` from the template with section `## Increment 002 — <slug>` and the mid-Feature origin line; append the `done` entry; tell the user the file starts today and earlier events are not recorded; `check`.

**Task.** User: "fix the total that ignores the discount". No Feature or IC is named and it fits one PR, so it is a Task: `task-start`; worktree on `fix/discount-total` with base `main`; load `tlc-spec-lean`; write the failing test, fix, independent review; push, open the PR to `main`, `pr-opened`, `task-close`; remove the worktree.

**Existing language wins.** User, writing in English: "add an item to cap retries at 5" in a Feature whose `pending.md` header is `# | Item | Estado | …`. Actions: write the row and section in pt-BR (`Aberto`, `Registrado em 2026-10-14.`); never translate the file.

**Table missing.** User: "mark item 3 done" in a Feature whose `pending.md` has only the items table and folders `001-` and `002-`. Actions: before the edit, insert `## Increments` above `## Items` with rows `001` and `002`; item 1 is `Done`, so `001` is `Done`; item 3 is `Implementing` with Increment `002`, so `002` is `In Progress`; say both were inferred; then close item 3, `check`.

**Park.** User: "move 5 and 7 to Future Features, they're not part of this Feature". Item 5 is `Researched`, item 7 `Open`, and no other item depends on them. Actions: create `## Future Features` with the items header below the Done table; move rows 5 and 7 unchanged, sections untouched; log `- 2026-11-09 · decision · Items 5 and 7 moved to Future Features, out of this Feature's scope.` under the increment in play; `check`; reply that both moved.

**Close.** User: "item 3 is done, commit a1b2c3d". Actions: Status `Done`; title `## 3 — <title> (done)`; under it `Done in increment 004 (a1b2c3d, 2026-10-14).`; move row 3 to the Done table, creating `## Done Items` below the items table if the file has none; `check`.


## Troubleshooting

- `no increments table`: the Feature predates the table, or the header was renamed. Create it as described in The increments table.
- `increment NNN has a folder but no row in the increments table`: add the row. `no folder … next to pending.md`: create the folder or fix the number.
- `is Open but item #N is …` / `is Done but item #N is …`: the increment status and its items disagree. Set `In Progress`, or close the item or move it to the increment that works it.
- `Item '…' differs from section title '…'`: the row and the section drifted. Make them identical; the section title wins unless the user renamed the item.
- `Increment NNN has no folder`: create the folder, or fix the number; never point at an increment that does not exist.
- `progress.md line N: …`: an entry or section heading in `progress.md` breaks the format. Entries are `- YYYY-MM-DD · <type> · <text>` with a type from the file's language; headings are `## Increment NNN — <slug>` with the slug of an existing folder.
- `Status is Done; move the row to the Done table …` (or `Rejected`): such a row is still in the items table. Move it (see Move to the Done table).
- `only Done and Rejected items belong in the Done table`: a row in the Done table has another status. Move it back to the items table, or fix its status.
- `expected one items table, at most one Done table and any side tables …`: no table has the template's header (renamed column, extra column), or two tables sit under the Done heading. Restore the header for the file's language, or rename one of them.
- `side table has no '## <name>' heading` / `side table name '…' is reserved …` / `more than one side table named '…'`: give the side table its own `## <name>` heading, unique and not one of the standard headings.
- `section N has no row in the table`: an item was half-removed. Restore the row, or finish the removal (see Remove an item).
