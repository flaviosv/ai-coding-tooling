---
name: code
description: 'Runs code work through one delivery flow: a Feature (own branch from main, approved design.md, one branch and PR per slice, pending.md, progress.md) or a Task for a bug or small adjustment. Each slice gets an exclusive git worktree and a PR the user merges before the next one starts; a final PR with no assignee goes to main. Fires lifecycle events to an installed extension skill (tracker, wiki). Use when the user wants to start or resume a feature, open or close a slice (slice 3, IC 3), add or update pending items, log progress, fix a bug or make a small adjustment (nova feature, retomar, corrigir um bug, fazer um ajuste). Formerly increment-flow. Do NOT use for questions that change no code, for reviewing a PR, or for lists outside docs/features/ and docs/research/.'
license: CC-BY-4.0
metadata:
  author: flaviostudart@gmail.com
  version: 4.2.1
---

# Code

Delivers code work in one of two sizes, both cut into **slices**: a slice is one vertical, verifiable outcome with its own status, branch and PR.

- **Feature:** heavy work: its own branch from the default branch, one `design.md`, a `pending.md` that tracks every slice and lists everything still to do, a `progress.md` that summarizes what each slice has done so far, and one folder per slice.
- **Task:** a bug fix or small change that needs no design (see Tasks). The steps under Always, before anything else apply to a Feature only, except the last.

## Always, before anything else

1. **Resolve the active Feature.** It is the `docs/features/<slug>/` folder this conversation is working in; a Feature not yet merged to the default branch lives in its Feature branch's worktree, so check `git worktree list` before concluding it does not exist. A folder under `docs/research/` (created before 3.0.0, when a Feature was called a research) is a Feature too: work it where it is, never move it, and read `increment-flow` in its files as this skill. "The pending.md", "add an item", "item 4" always mean that folder's `pending.md`. If the conversation, memory or context points at more than one Feature folder or `pending.md` and nothing in the current request settles which, stop and ask. Never pick one, and never write to a `pending.md` you found by searching.
2. **Read the Feature's `AGENTS.md`** unless it is already in context. Claude Code skips a subfolder's `AGENTS.md` when the repository has a `CLAUDE.md` above it, so do not count on it having loaded. A Feature created in the earlier format has a `CLAUDE.md` in its folder and no `AGENTS.md`: rename it to `AGENTS.md` first (`git mv` when tracked, `mv` otherwise), keep its content, say so in the reply, and read it. If both files exist, stop and ask. The skill never creates a `CLAUDE.md` in a Feature folder.
3. **Read the active `pending.md` before editing it.** Edit it in place and keep everything you do not change byte-identical. If it has no slices table, create it before anything else (see The slices table). If its items table holds `Done` or `Rejected` items, move them to the Done table right then, creating the table when missing (see Move to the Done table).
4. **Read `progress.md` and the Feature's `design.md` when resuming or entering a slice you did not start**, to learn what was decided and done so far. A Feature that has no `progress.md` yet is not an error: see Log progress. A Feature started before 2.0.0 has its initial research in `001-*/` instead of a `design.md`: read that.
5. **Validate after every edit to `pending.md` or `progress.md`:** `python3 <this skill>/scripts/pending.py check <pending.md>`, which checks both files. Fix every reported line before replying. Use `pending.py next <pending.md>` for the next item number and the next slice number; never count by eye.
6. **An extension may exist** (see Extensions): if one is among the skills available in the session, load it with the Skill tool.

## Layout

```text
docs/features/<slug>/
├── AGENTS.md          rules and map for agents (from assets/AGENTS.<lang>.md)
├── pending.md         slices table + items table + Done table + any side tables + one section per item (from assets/pending.<lang>.md)
├── progress.md        short summary per slice of what was decided and done (from assets/progress.<lang>.md; the file is always named progress.md)
├── design.md          the Feature design, organised by slice, approved by the user before any slice opens
├── 001-<slug>/        one folder per slice, created when it opens: its plan.md when it needs one
└── 002-<slug>/ …
```

Slice folders are `NNN-<slug>`: three digits, then a short ASCII kebab-case slug (no accents) in the Feature's language. Everything a slice produces lives in its folder. An extension may keep its own files at the Feature root; the skill leaves them alone.

## Design and plan

- **The Feature has one `design.md`, at its root,** written with the `tlc-discover` skill (load it with the Skill tool; not installed: say so and stop). It is organised by vertical slice, and those slices are what the slices table lists.
- **A complex slice has its own `plan.md`, in its folder,** written with the `tlc-spec-lean` skill; a simple one has none. A slice plan holds that one slice: when planning finds a second outcome (another `### S<n>`), add each extra one as a new slice of the Feature before presenting the plan. If that happens to a single slice being worked on the Feature branch, then before any code move it to its own branch: `git stash -u` in the Feature worktree, create `<parent-branch>_001` in its worktree, `git stash pop` there.
- **Everything the methods write for a Feature stays inside `docs/features/<slug>/`:** `design.md` at its root; `plan.md`, `review.md` and `captures/` in the slice folder, under exactly those names; a drawing the design links goes in a `captures/` at the root. A document cites its captures as `captures/<file>`, relative to itself. `tlc-discover` names `.design/<name>.md` and `tlc-spec-lean` names `.specs/features/<feature>/`: for a Feature, read the first as the Feature's `design.md` and the second as the slice folder, wherever they appear, including the commands, templates and sub-agent prompts you take from them; replace the path before running or sending. A file that landed elsewhere is moved to its place, and say so. The only exceptions are a Task's files (see Tasks) and `.specs/STATE.md`, the repository's decision log (see Branches and worktrees).
- **First line, status:** `Status: Draft` while it is being written; `Status: Approved on YYYY-MM-DD` (pt-BR `Estado: Rascunho` / `Estado: Aprovado em YYYY-MM-DD`). It turns approved only after the user explicitly approves that document in the conversation; a method's own confirmation does not count. Then log a `decision` line when a slice is in play, and fire the approval event (see Extensions). An approved design is followed by List the slices.
- **A change to an approved document** keeps it approved unless it changes scope or a decision; then ask for approval again. Every saved change to `design.md` fires `design-updated`, and to a slice's `plan.md` fires `plan-updated`.

**`slice <x>`** (also `IC <x>`, its former name), in either language and however it is written (`slice 3`, `IC03`), means the folder `003-<slug>/` and the Slice column value `003`. It never means item `<x>`.

## The slices table

Sits right above the items table, under `## Slices`. One row per slice, in ascending order, columns `Slice Number | Title | Status` (pt-BR: `Número do Slice | Título | Estado`). Rows are added when the design is approved and whenever a slice is added; every change to the list fires `slices-planned`.

| Column | Holds |
|---|---|
| Slice Number | 3 digits; its folder `NNN-<slug>/` appears when the slice opens |
| Title | a short title of what the slice does |
| Status | `Open` (`Aberto`): listed, nothing done. `In Progress` (`Em Andamento`): anything has been done in it, such as a plan or any work. `Done` (`Feito`): closed, with every item pointing at it closed, its work committed and its PR open (the Feature branch shows it once merged) |

`pending.py check` fails when the table is missing, a slice folder has no row, a row past `Open` has no folder, an `Open` slice has an item in a working status other than `Researched`, or a `Done` slice has an item that is not closed.

**A `pending.md` without this table** (a Feature created before it existed) is evaluated before anything else is done to it: insert `## Slices` and the table right above the items table's heading (`## Items`, pt-BR `## Itens`), one row per slice folder. Title is the title of the one item that carries that slice, else the slug as words. Status comes from the evidence, never from the table's absence:
- an item with that slice in a working status, or any entry in its `progress.md` section, or documents inside the folder: `In Progress`;
- every item pointing at it closed and at least one: `Done`;
- otherwise `Open`.

Name every inferred status in the reply and ask about the ones the evidence does not settle. Then run `check`.

## The items table

The items table holds every item that is not `Done` or `Rejected`. Columns `# | Item | Status | Depends on | Slice | Details` (pt-BR: `# | Item | Estado | Depende de | Slice | Detalhe`). Each cell holds only what its column defines, and `pending.py check` enforces it:

| Column | Holds | Never |
|---|---|---|
| `#` | the section number; never changes, never reused | a reordering index |
| Item | the short title, identical to the section title (without the status suffix) | `§N` prefixes |
| Status | exactly one value from the status table in `pending.md` | notes, slice names, dates |
| Depends on | item numbers only (`3`, `3, 5`) or `—` | "merge in main", links, prose; external blockers go in the section |
| Slice | the slice number only (`002`) or `—` | links, two numbers; when an item moves to a new slice, the column shows the current one and the section lists the earlier ones |
| Details | a short summary of what needs to be done, up to 200 characters | commits, dates, history; those go in the section |

Sections are `## N — <Item>`. A closed item's title ends with its status in lowercase parentheses: `(done)`, `(declined)`, `(rejected)`; pt-BR `(feito)`, `(recusado)`, `(rejeitado)`.

Dates are always `YYYY-MM-DD`, in both languages.

## The Done table

Sits right below the items table, under `## Done Items` (pt-BR `## Itens Feitos`), with the same columns as the items table. It holds every `Done` and `Rejected` item and nothing else; the items table holds none. `Declined` items stay in the items table. A row keeps its `#` and every other cell as it was: moving it is a cut and paste, never a renumbering, and Depends on and sections keep citing the same numbers.

`pending.py check` fails on a `Done` or `Rejected` row in the items table, on any other row in the Done table, and on a number that appears in both tables.

## Side tables

Items that stay documented but leave the Feature's working scope (a "Future Features" list, ideas for later) go in a **side table**: any `##` heading other than the slices, items and Done headings, followed by a table with the same columns as the items table. The user names it (`## Future Features`, in whatever language they use); nothing is declared up front, and the table is created the first time an item is parked in it. Side tables sit after the Done table, in the order they were created, and there can be as many as the user wants.

- **Parked row:** cut and pasted unchanged, keeping its `#`, its Status and every other cell, so where the item stopped stays visible. Nothing is renumbered and its section keeps its number and title, with no status suffix.
- **What belongs there:** the statuses the items table accepts (`Open` to `Implementing`, and `Declined`). `Done` and `Rejected` rows still go only to the Done table.
- **Not worked:** a parked item is outside the Feature. "Where was I", the slices table's agreement with its items and any slice's work ignore it until it is brought back. Its Slice column may still name an earlier slice.
- **Numbers:** unique across every table; `pending.py next` counts them all.

`pending.py check` fails on a side table with no heading, on a name that is reserved (`Slices`, `Items`, `Done Items`, or their pt-BR forms) or that looks like an item section (`7 — …`), on two side tables with the same name, and on the same row rules as the items table.

## Language

**An existing `pending.md` decides the language.** Detect it from the table header and write everything in that Feature (rows, sections, `AGENTS.md`, slice documents) in it. Never translate or switch an existing Feature, whatever the user, the repository or the other signals below say.

**A new Feature is en-US unless the signals say pt-BR.** Look for them before creating anything: instruction files in force (the repository's `AGENTS.md`/`CLAUDE.md` at any level, the user's global instructions) that set pt-BR as the language for documents; the repository's own docs or its other Feature folders written in pt-BR; the user writing in pt-BR or asking for it. When you create the Feature, name the language and the signal that chose it in one line.

Status values follow the file's language: en-US Open, Researching, Researched, Planning, Planned, Implementing, Done, Declined, Rejected; pt-BR Aberto, Em Pesquisa, Pesquisado, Em Planejamento, Planejado, Desenvolvimento, Feito, Recusado, Rejeitado.

## Procedures

### Start a new Feature

Trigger: the user starts work that needs a design (smaller work is a Task), on a topic that has no folder under `docs/features/` or `docs/research/`.

1. Agree on the topic name and slug (kebab-case). If `docs/features/<slug>/` already exists, it is not new: stop and ask whether to continue it.
2. Choose the language (see Language).
3. Fire `feature-start` (see Extensions). The extension may decide the versioning of step 4 and the Feature branch name of step 5.
4. Check whether git ignores the folder: `git check-ignore -q docs/features/<slug>/pending.md`. If it is ignored, keep it local and say so. If the extension decided the versioning, apply it without asking. Otherwise ask whether the Feature should be pushed with the repository; on "no", add `docs/features/` to `.git/info/exclude` (local, changes no versioned file) unless the user prefers `.gitignore`.
5. **Feature branch:** the name supplied, else `feature/<slug>`, created from the default branch in its own worktree (see Branches and worktrees). Write the Feature files there; a local Feature's files go in the original checkout instead.
6. Create `pending.md` from `assets/pending.<lang>.md` (item 1 is the Feature design, with no slice): `{{TOPIC}}` = topic name, `{{DATE}}` = today, `{{SUMMARY}}` = one line of what the Feature must answer (200 characters max), `{{QUESTION}}` = the question in the user's words.
7. Create `progress.md` (never `progress.<lang>.md`) from `assets/progress.<lang>.md`, with `{{TOPIC}}` and `{{ORIGIN}}` = `Started with the Feature.` (pt-BR `Começou junto com a feature.`). Its first slice section is added when that slice opens.
8. Create `AGENTS.md` from `assets/AGENTS.<lang>.md`, with `{{VERSIONED}}` filled from step 4 (see the next block) and `{{BRANCH}}` from step 5.
9. Run `pending.py check`, fire `feature-created`, then commit and push the Feature files on the Feature branch. Offer to start the design (see Design and plan). No slice opens before it is approved.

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
3. Append the row at the end of the table: Status `Open` (`Aberto`), Depends on and Slice as the user said or `—`, Details as a short summary. Beyond what the user said, link the new item to an existing one in Depends on only when you are confident the new item cannot be done or verified until that item is `Done`; being on a related topic is not enough. Name every link you inferred in the reply.
4. Append the section `## N — <Item>` at the end of the file: first line `Registered on YYYY-MM-DD.` (`Registrado em YYYY-MM-DD.`), then the full request, quoting the user's words when they set scope.
5. Run `check`.

### Update an item

Move the status the moment the work moves, not when the slice closes:

| Event | Status (en-US / pt-BR) |
|---|---|
| A discovery or design starts on the item | Researching / Em Pesquisa |
| The discovery or design reaches a verdict (a design: once approved) | Researched / Pesquisado |
| The plan starts | Planning / Em Planejamento |
| The plan is approved | Planned / Planejado |
| Implementation starts, or work starts on an item without a plan | Implementing / Desenvolvimento |

The first time an item of a slice leaves `Open`, set that slice to `In Progress` in the slices table. It also becomes `In Progress` the moment anything else is done in it, such as a discovery, a plan or any work without an item.

Any new fact (a decision, a blocker, a note from the user) goes into the item's section as a dated paragraph. Only shorten the Details cell when it would otherwise stop describing what is left. Run `check`.

### Close an item

1. Set the status: `Done` when delivered and proven, `Declined` when decided not to do, `Rejected` when out of the current scope.
2. Add the suffix to the section title: `(done)`, `(declined)` or `(rejected)`.
3. Right under the title, add one line pointing to what was delivered or why it closed: slice folder, commit, date.
4. A `Done` item from a slice with independent verification closes only with no open gap: each gap is fixed in the same slice, or goes to the user and enters `pending.md` as a new item only with their acceptance recorded in its section.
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
3. If an item still in the items table depends on a parked item, or a slice `In Progress` works it, say so and ask before moving it: the dependent would wait on something outside the Feature.
4. Cut each row from its table and paste it into the side table in ascending `#` order, unchanged. Leave the section as it is.
5. When a slice is in play, log one `decision` line in `progress.md` naming the items and the table.
6. Run `check`. Say in the reply which items moved and to which table.

### Bring items back

Trigger: the user wants a parked item worked again.

1. Cut the row from the side table and paste it into the items table at its numeric place, unchanged. Leave a side table that became empty in place.
2. Run `check`. Say which items came back.

### Remove an item

Only for an item registered by mistake: no work started, not cited elsewhere. Delete its row and its section. Anything else is closed as `Declined`, never removed, because "item N" may be cited in sections or slice documents. Run `check`.

### List the slices

Trigger: the design is approved, or its slices change.

1. Add one row per slice of `design.md` to the slices table, status `Open`, and point each item at its slice.
2. Close item 1, the design, as `Done` (see Close an item).
3. Run `check`, commit and push on the Feature branch, then fire `slices-planned`.

### Open a slice

1. Read the Feature's `design.md` (or, in a Feature started before 2.0.0, the initial research in `001-*/`) and `pending.md`. Decisions closed there are input; reopening one needs a named reason. A Feature whose `design.md` is not approved yet opens no slice: say so and stop.
2. **One slice at a time.** Bring the Feature worktree up to date (`git pull --ff-only`) and look for a waiting slice (see Where was I). A slice opens only after the previous slice's PR is merged into the Feature branch: not merged, say which PR is waiting and stop.
3. Take the slice the user names, else the next `Open` one the design and dependencies allow. A slice not yet listed takes its number from `pending.py next`, gets its row, committed and pushed on the Feature branch before step 5, and fires `slices-planned`.
4. Agree the folder slug, then fire `slice-start`; the extension may supply the slice branch name.
5. Before writing any file, create the slice branch from the Feature branch in its own worktree (see Branches and worktrees). **A Feature with a single slice** works it on the Feature branch itself, in the Feature worktree.
6. Create `NNN-<slug>/`, set the Slice column to `NNN` on every item the slice works, and move their status as the work starts.
7. Append the section `## Slice NNN — <slug>` at the end of `progress.md`, with the same slug as the folder; create the file first if the Feature has none (see Log progress).

### Work a slice

`tlc-spec-lean` carries it: load that skill with the Skill tool and work inside the slice's worktree. It sizes itself: a complex slice gets a `plan.md` (hand it the slice folder), a small one none, its `review.md` goes in the slice folder too, and its review runs before the slice's PR. Not installed: say so and stop.

The slice's goal (its row in the slices table and the items it works) is the contract. The agent pursues that goal to the end with minimal interruption: it decides, proceeds and reports at the end.

**Stop and ask only for a decision that is the user's to make:**
- **Contradiction:** two sources that cannot both hold (the request, the goal, decisions closed in the Feature design, the code, the docs).
- **Ambiguity:** more than one reading of the goal or a requirement, with materially different results and a cost to reverse the wrong one. Otherwise take the likelier reading, name it in the reply and proceed.
- **Architecture approach:** a structural choice (boundaries, dependencies, data model, public interface) that is hard to reverse or shapes the work that follows.
- **Better strategy:** a materially better way to reach the goal than the one asked or agreed, with what it changes in scope, cost or risk.
- **Similar decisions:** changing the goal or scope, reopening a closed decision, a destructive, irreversible or outward-facing action, or something only the user can supply (access, credential, approval).

**These are not reasons to stop:** confirming the next step, asking permission for work already inside the goal, choosing between equivalent options (pick one; log it as a `decision` when a later reader would need it), reporting progress, offering to continue, or a pause a method inserts by habit. A gate the user explicitly turned on for this work stays, and so does the wait for each slice PR.

When a stop is warranted: one message, the decision named, the options, a recommendation; group independent questions into the same message; keep working on whatever the question does not block; resume on the answer. Log the answer as a `decision` (see Log progress).

### The judge pass

Once the implementation is done and `tlc-spec-lean` has finished (its review and fix pass), `the-judge` reviews the work locally and every finding is fixed. **All findings are fixed before the PR is opened:** until then there is no PR, not even a draft, no `slice-closing` and no `slice-done`.

1. **Commit first.** The range is `<base>...HEAD`, where `<base>` is the branch the work will be delivered to (`origin/<base>` after `git fetch`, else the local one).
2. **A fresh sub-agent judges,** one that wrote none of the code (no sub-agents available: do it yourself, as written). Hand it the worktree path, the range, the goal of the work and this brief:

```text
Load the the-judge skill and review `git diff <base>...HEAD` in <worktree> in local mode: nothing is sent to GitHub or any other host.
- No gh or az command, no findings.json, no gate and no posting: skip Steps 5 to 7.
- Step 0 takes the diff and file list from git, and takes the intent from the goal below and the commit messages instead of a PR title and body.
- Step 1 pipes the same git diff into scripts/scan_bypasses.py. Steps 2 to 4 apply as written.
- No nit cap: return every finding that survives verification, pre-existing ones included, each with id, severity, file:line, claim, evidence and suggested fix. Then the checks you ran.
- Change no file.
Goal: <goal>
```

3. **Fix every finding,** whatever its severity: blocker, should-fix, nit and pre-existing (each pre-existing fix in its own commit, named in the PR body). A finding that asks for proof gets the proof, such as a test. None is dropped, deferred or turned into a follow-up on your own: one you think is wrong, or whose fix is the user's decision, goes to the user with your evidence, and only their answer closes it. Then run again what proved the work, and commit.
4. **Confirm with another round:** a fresh sub-agent, the same brief plus the previous findings and what was done about each, under the skill's Convergence Contract, except that whatever the fixes introduced is reported at any severity. Fix and repeat until a round leaves nothing open, three rounds at most; skip it when round 1 found nothing. What the third round leaves is fixed too, each fix proven by a test or check, with no fourth round and no follow-up. A blocker or should-fix still open at that point also goes to the user before any PR, because the loop is not converging; so does anything you cannot fix.
5. Report it: how many findings and what fixed them, and any the user waived. The PR body carries the same line.

`the-judge` not installed: say so and stop; never skip the pass or review in its place.

### Branches and worktrees

Three levels: the default branch, the Feature (or Task) branch cut from it, and the slice branches cut from that one. Work moves up a level only through a pull request, and **the user merges every PR; the agent never does**. This skill is the go-ahead to push Feature, Task and slice branches, to open their PRs and to delete a merged slice branch, never to push the default branch.

- **Default branch:** `git symbolic-ref --short refs/remotes/origin/HEAD` without `origin/`, unless the repository's instructions name another.
- **Feature branch:** the one in the `Branch:` line of the Feature's `AGENTS.md`. Feature files (design, pending, progress, `AGENTS.md`, an extension's own) are committed and pushed to it directly; code reaches it only through slice PRs, except in a single-slice Feature and for the fixes of a judge pass before the final PR. While a slice is open or its PR waits, Feature files are edited, numbered (`pending.py next`), committed and pushed in its worktree only, so the PR never conflicts with the Feature branch.
- **Slice branch:** the name supplied at `slice-start`, else `<parent-branch>_<NNN>`. The PR target of a Feature slice is always the `Branch:` line, never derived from the name. An extension that must supply a name and cannot (its tracker failed): stop and ask; never fall back silently.
- **Worktree path:** always `<repo-root>/.worktrees/<name>`, where `<name>` is the branch name without its type prefix (the first segment up to `/`) and with every remaining `/` replaced by `-` (`feature/billing_003` → `.worktrees/billing_003`); `<repo-root>` is the original checkout's top level (`git rev-parse --show-toplevel` outside any worktree). Never create it anywhere else. Before the first `git worktree add` make sure the folder is ignored: if `git check-ignore -q .worktrees` fails, append `.worktrees/` to `$(git rev-parse --git-common-dir)/info/exclude`.
- **Create:** `git fetch origin <base>`, then `git worktree add -b <branch> <worktree-path> origin/<base>` (the local base when there is no remote). Push a Feature or Task branch right away (`git push -u origin <branch>`): slice PRs need it. Uncommitted changes of the original checkout do not follow: when the work needs them, stop and ask.
- **Exclusive:** a worktree holds one branch and serves that work alone; nothing of it is done in the original checkout, apart from the files these rules keep there. Every edit, command, test and commit, whoever or whatever skill or subagent does it, runs with the worktree as its working directory, so hand it the path.
- **Method files:** removing a worktree deletes what git ignores in it, so `tlc-spec-lean`'s files that must last never live only there. Its decision log `.specs/STATE.md`: when the repository tracks it, commit it with the work; otherwise read and write it in the original checkout, with `.specs/` appended to `$(git rev-parse --git-common-dir)/info/exclude`. Hand the method that path.
- **Local Feature:** one kept out of git is absent from the worktrees and stays at its path in the original checkout, the only place it is edited.
- **Lifetime:** a worktree stays until its PR is merged. Then remove it: `git -C <worktree-path> status --short` is empty and its `HEAD` is the merged PR's head (`gh pr view <branch> --json headRefOid`, or `lastMergeSourceCommit` in `az repos pr show`; on a host without PRs, nothing is unpushed); `git worktree remove <worktree-path>`, never with `--force`, then `git worktree prune`. A worktree that will not come out is not forced: say what blocks it.
- **Slice branch removal:** once a slice's PR is merged and its worktree removed, delete the slice branch, local and remote; Feature and Task branches stay. `<head>` is the merged PR's head, as in Lifetime. Local: `git branch -D <branch>`, only when `git rev-parse <branch>` is `<head>` (`-d` refuses a squash merge). Remote: when `git ls-remote origin refs/heads/<branch>` still lists it (a host may delete it on merge), `git push --force-with-lease=<branch>:<head> origin :<branch>`, which refuses if anything was pushed since. On a host without PRs, `<head>` is the local branch's tip, and both go only when `git merge-base --is-ancestor <branch> origin/<target>` succeeds after a fetch (the local target when there is no remote). A branch that fails a check or a delete is kept: say which and why.
- **Resumed:** find the worktree with `git worktree list` and move into it before touching anything. If it is gone but the branch exists, recreate it with `git worktree add <worktree-path> <branch>`. If work landed outside its branch, say so and ask before moving it.
- **Started before 4.0.0:** a Feature whose `Branch:` is the default branch sends its slice PRs straight to it, keeps its files in the slice branches and has no final PR.

### Close a slice

The judge pass has run on the work being closed. **Then fire `slice-closing`** (see Extensions), before step 1. It warns the extension that the slice is about to close, so it does what must happen before that. If the extension reports anything still pending, stop here: the slice stays `In Progress`, no PR is opened, and the reply says what is pending. Resume the close at this point once it is done.

1. **Check the work is committed.** `git status --short` must show nothing the slice changed or produced: code, tests, docs outside the Feature and, when the Feature is versioned, its folder and files. Anything uncommitted: stop, tell the user what is pending, and leave the slice `In Progress` until it is committed. A Feature kept out of git is exempt for its own folder; the changes outside it still count.
2. **Merge the target branch in, push and open the PR** (a slice worked on the Feature branch itself skips this step: its work goes in the PR to the default branch):
   - A branch with no commit ahead of its target has nothing to deliver: open no PR, close its items and set it `Done` (step 3, with its `slice-done`), remove the worktree and delete the branch.
   - **Merge before opening the PR.** In the worktree, `git fetch origin <target>`, then `git merge origin/<target> -m "chore: merge <target> into <branch>"` (the local target when it has no remote). Resolve every conflict in this branch, keeping what both sides intended, and commit the merge there; never rebase and never touch the target. Then run what proved the work, plus `pending.py check` when `pending.md` or `progress.md` changed on either side, and fix what the merge broke. A merge that needed conflict resolution or fixes in code goes through the judge pass again. A conflict only the user can settle follows Work a slice: stop and ask, open no PR. A failed fetch is handled as a failed push below.
   - `git push -u origin <branch>`, then open one PR from it to the target, **with no assignee and no reviewer**: never pass `--assignee`, `--reviewer` or `--reviewers`, nor assign it to anyone. If a PR for that branch already exists, reuse it and push the new commits.
   - **The PR is opened only now,** never earlier as a draft, and it is active. A draft that already exists for the branch is made active here.
   - The host comes from `python3 <this skill>/scripts/host.py`: `github`, `ado` or `other`.
   - GitHub remote: `gh pr create --base <target> --head <branch> --title … --body …` (no `--draft`). An existing draft PR: `gh pr ready <branch>`.
   - Azure DevOps remote: `az repos pr create --source-branch <branch> --target-branch <target> --title … --description …` (no `--draft`). An existing draft PR: `az repos pr update --id <id> --draft false`.
   - **Confirm it is active** after the push: `gh pr view <branch> --json isDraft` is `false`, or `az repos pr show --id <id>` has `isDraft` false.
   - Any other remote: push only, and say no PR was opened.
   - Title and body are in the Feature's language and say what is delivered, why, and how to validate it, without depending on the conversation. A policy-required reviewer that the host adds on its own stays; say so.
   - Push or PR failure (login, network, permission): say so, leave the slice `In Progress` and its worktree in place, and retry on resume; `az login` and `gh auth login` are the user's step.
3. Close its items (see Close an item) and set the slice to `Done` (`Feito`) in the slices table, then fire `slice-done`.
4. Reread its `progress.md` section against what the slice actually did and add any decision, change, customization or addition that is missing.
5. Feed the learning back: update the affected decision or evidence in the Feature's `design.md` and point to the slice folder. A change to `design.md` fires `design-updated`.
6. If the Feature is local (not versioned), check that nothing the slice changed outside the Feature folder cites the Feature, its paths or its item numbers.
7. Commit and push what steps 3 to 6 changed, so the PR carries it.
8. **Wait for the user's evaluation** (a slice worked on the Feature branch itself goes straight to Close a Feature). Report the PR and stop. Changes asked in review go to the same worktree, branch and PR. Once told it is merged, or finding it so on resume: remove the worktree and the slice branch (see Lifetime and Slice branch removal), bring the Feature worktree up to date, fire `slice-merged`, then open the next slice, or deliver the Feature when it was the last.

### Close a Feature

Trigger: the last slice's PR is merged, or the only slice, built on the Feature branch, is closed.

1. Every slice is `Done` and the items table holds nothing but `Declined` items; side tables do not count. Otherwise say what is left and ask whether it becomes a slice or is parked.
2. In the Feature worktree, merge the default branch in, run the judge pass on the Feature's whole diff (not again when its only slice was built on this branch and already judged), and push, as in Close a slice, step 2.
3. Open one PR from the Feature branch to the default branch under the same rules, then fire `pr-opened`.
4. Report the PR and stop. Once it is merged (told, or found on resume), fire `feature-close` and remove the Feature worktree (see Lifetime).

### Tasks

A **Task** is a bug fix or small change that needs no design. It has no Feature folder, `pending.md` or `progress.md`: its PRs are its record. Work that needs a design is a Feature: say so and ask. A request that names a Feature, a slice or one of their items is that Feature's work, not a Task.

A Task's `plan.md`, `review.md` and `captures/` live in the original checkout, at `.specs/features/<task-slug>/`, never committed (append that folder to `$(git rev-parse --git-common-dir)/info/exclude`): they must outlive every worktree. Hand the method and its sub-agents those paths as absolute: from a worktree a relative one points at the wrong place.

1. Fire `task-start` (see Extensions); the extension may supply the Task branch name.
2. The Task branch is the supplied name, else `fix/<slug>` for a bug and `feature/<slug>` otherwise, created from the default branch in its own worktree (see Branches and worktrees). Record the base: `git config branch.<branch>.codeBase <default-branch>`.
3. Load the `tlc-spec-lean` skill with the Skill tool and carry the work with it. It sizes itself: under about three files with no one-way door it writes no `plan.md`. Not installed: say so and stop; never replace it with your own process.
4. **A bug is reproduced first** by a test that fails, then fixed. When no test can reproduce it, say so with how the fix was proven instead.
5. The Task's slices are the `### S<n>` headings of its plan; with no plan, the whole change is one. Fire `slices-planned` once the plan is approved, or before the build when there is none. `S2` is slice `002`.
6. Build and deliver:
   - **One slice:** fire `slice-start`, build on the Task branch, run the judge pass, then fire `slice-done`.
   - **Several:** one at a time. Fire `slice-start`; cut the slice branch from the Task branch in its own worktree; build that slice only; run the judge pass; deliver it as in Close a slice, steps 1 and 2, with the Task branch as target; fire `slice-done`; wait for the user to merge it, then remove its worktree and branch (see Lifetime and Slice branch removal), fire `slice-merged` and bring the Task worktree up to date. The method's review and fix pass run once, on the Task branch, after the last merge, followed by a judge pass on the Task's whole diff.
7. Open the PR from the Task branch to the default branch as in Close a slice, steps 1 and 2, and fire `pr-opened`. Once it is merged (told, or found on resume), fire `task-close` and remove the worktree (see Lifetime).

**Resuming a Task:** find it with `git worktree list` and `git config --get-regexp codebase`; its slices are in its plan, their state in the PRs into the Task branch and in the slice branches not yet removed.

**Repository rules win.** Where the repository's instructions deliver another way (commit straight to a branch, no PR), follow them: skip the branches, worktrees and PRs they rule out (never the judge pass), and fire `task-close` once the change is where they send it.

### Extensions

An **extension** is a skill that connects this flow to the tools of one environment: a board that tracks the work, a wiki that holds the design, a branch-naming rule. This skill never names one and works the same without it: with no extension, everything lives in the `.md` files and git.

**Finding it.** An extension may or may not exist; never assume one. A skill is an extension when its `description` in the skills available in the session says it is a `code` extension. A description may limit where the extension applies (a line in the repository's instructions, a tracker the request names): one whose condition does not hold here does not count and is not loaded. Exactly one: load it with the Skill tool, in full, as soon as this skill is used, even to answer a question about the flow, and never read parts of its file instead. Two or more: stop and ask which applies. None: skip every event silently; never ask about tracking.

**Events.** At each event, follow the extension's section with the event's name, then continue the procedure. A section the extension does not have is a no-op.

| Event | Fires | The extension may |
|---|---|---|
| `feature-start` | before any file of a new Feature | decide the versioning; supply the Feature branch name; link outside work |
| `feature-created` | once the Feature files exist | record outside links |
| `design-updated` | every saved change to `design.md` | sync it outside |
| `design-approved` | the user approves `design.md` | act on the approved design |
| `slices-planned` | the slices of a Feature or Task are set or change | mirror them outside |
| `slice-start` | before a slice's branch exists or its work starts | supply the slice branch name; mark it started |
| `plan-updated` | every saved change to a `plan.md` | sync it outside |
| `plan-approved` | the user approves a `plan.md` | act on the approved plan |
| `slice-closing` | before a Feature slice closes | do what must happen first; report anything still pending, which holds the close |
| `slice-done` | a slice is complete: its PR is active, or, with no PR of its own, it is committed | mark it ready for evaluation |
| `slice-merged` | a slice PR is merged | mark it delivered |
| `pr-opened` | the PR from a Feature or Task branch to the default branch is active | mark the whole work ready for evaluation |
| `feature-close` | that PR of a Feature is merged | close outside work |
| `task-start` | before a Task's branch exists | supply the Task branch name; link outside work |
| `task-close` | a Task is delivered: its PR merged, or the repository's own way | close outside work |

**Pass the context** each event needs: the Feature folder and name; the slice's number, title, goal and items; the slug; the document's path; the branch and the PR target; the commit range against that target; the PR id and URL, or why there is none; any outside reference the user gave (an issue id or URL); the request when a Feature or Task starts, and whether a Task is a bug. The extension keeps its own files and state; the skill never edits them.

**Failures.** An extension step that fails (login, network, permission) is reported and retried at its next event or when the work is resumed; it never blocks the Feature's own files. The exceptions are a value this skill needs to go on, such as a branch name, and `slice-closing`: stop, and leave the slice `In Progress` until the extension's step succeeds.

### Log progress

Trigger: inside a slice, a decision is made, a task finishes, something changes, is customized or is added, and a later reader would need it to understand where the work stands.

1. Append one line at the end of that slice's section in `progress.md`: `- YYYY-MM-DD · <type> · <text>`. Types, en-US / pt-BR: `decision` / `decisão`, `done` / `feito`, `change` / `mudança`, `customization` / `customização`, `addition` / `adição`.
2. The text is one sentence of up to 200 characters. Say what was decided or done and, when useful, point to the file or item (`item 4`) instead of repeating it. Not a transcript: no attempts, no reasoning, nothing already clear from a commit or the item's section.
3. Entries go in the order they happen and are never rewritten; a later decision that reverses an earlier one is a new `decision` line.
4. Run `check`.

**A Feature already in progress with no `progress.md`:** create it at that point from `assets/progress.<lang>.md` (language from `pending.md`; the created file is named `progress.md`), with `{{ORIGIN}}` = `Started on YYYY-MM-DD, in the middle of the Feature: earlier events are not recorded here; see pending.md and the slice folders.` (pt-BR `Criado em YYYY-MM-DD, com a feature em andamento: os eventos anteriores não estão registrados aqui; veja o pending.md e as pastas dos slices.`), then append the section of the slice in play. Do not reconstruct history or fill in earlier slices. Tell the user the file starts mid-flow. If the slice in play itself began before the file, its section is partial by design; log from now on.

### Where was I

First bring the Feature worktree up to date and look for waiting work: `git worktree list`, `gh pr list --base <feature-branch> --state all` and `gh pr list --head <feature-branch> --state all` (or `az repos pr list --target-branch|--source-branch <feature-branch> --status all`). A slice with a branch or an unmerged PR is not `Open`, whatever the Feature branch's table says. A PR found merged since: do the cleanup it owes (see Lifetime and Slice branch removal) and fire its event (`slice-merged`, `feature-close`). Then read `pending.md` and the section of the latest slice in `progress.md`, from that slice's worktree while it waits, and report, briefly: any PR waiting for the user, the slice `In Progress` (and, when its close is held at `slice-closing`, what the extension reported pending), then items in a working status with their slice, then `Open` items whose dependencies are all `Done`, then blocked items with what blocks them. Recommend the next one. Items in side tables are left out; mention only how many each holds.

## Examples

**Start.** User: "start a new Feature on the billing retry redesign". Actions: no `docs/features/billing-retry-redesign/`; no pt-BR signal, so en-US; `feature-start` with no extension is skipped; ask whether to push, user says yes; create `feature/billing-retry-redesign` from `main` in `.worktrees/billing-retry-redesign`; write `pending.md`, `progress.md` and `AGENTS.md` there; `check` prints `ok`; commit and push; offer the design.

**Next slice.** User: "I merged the PR for slice 1". Actions: confirm it is merged, remove its worktree and branch, pull the Feature worktree, `slice-merged`; slice 002 is next: `slice-start`, `feature/billing-retry-redesign_002` from the Feature branch in its own worktree, load `tlc-spec-lean`, build, judge pass and fixes, close the slice, open its PR to the Feature branch and wait.

**Add with ambiguity.** User: "add a pending item: drop the legacy webhook". Context shows work in both `docs/features/billing-retry-redesign/` and `docs/features/tests-suite/`, and the request names neither. Actions: stop and ask which Feature. After the answer, `next` gives `item=7`; append row 7 and section `## 7 — Drop the legacy webhook`; `check`.

**Duplicate.** User: "add a pending item: retries must stop after 5 attempts, and log the last error". Item 4 `Cap retries at 5` is `Open` and its section does not mention logging. Actions: no new row or section; append `2026-10-14: log the last error when retries stop.` to section 4; reply that it is already item 4 and the logging detail was added; `check`.

**Log progress.** User: "we decided to keep one progress file per Feature". Active Feature has slice 003 in play. Actions: append `- 2026-10-16 · decision · One progress.md per Feature, one section per slice.` under `## Slice 003 — <slug>`; `check` prints `ok`.

**Feature already running.** User: "log that the retry cap is done" in a Feature with `pending.md` and `001-`/`002-` folders but no `progress.md`. Actions: create `progress.md` from the template with section `## Slice 002 — <slug>` and the mid-Feature origin line; append the `done` entry; tell the user the file starts today and earlier events are not recorded; `check`.

**Task.** User: "fix the total that ignores the discount". No Feature is named and it needs no design, so it is a Task: `task-start`; `fix/discount-total` from `main` in a worktree; load `tlc-spec-lean`; one slice, so `slices-planned` and `slice-start`; write the failing test, fix, review; judge pass, fix its findings; `slice-done`; PR to `main`, `pr-opened`; wait for the merge.

**Existing language wins.** User, writing in English: "add an item to cap retries at 5" in a Feature whose `pending.md` header is `# | Item | Estado | …`. Actions: write the row and section in pt-BR (`Aberto`, `Registrado em 2026-10-14.`); never translate the file.

**Table missing.** User: "mark item 3 done" in a Feature whose `pending.md` has only the items table and folders `001-` and `002-`. Actions: before the edit, insert `## Slices` above `## Items` with rows `001` and `002`; item 1 is `Done`, so `001` is `Done`; item 3 is `Implementing` with Slice `002`, so `002` is `In Progress`; say both were inferred; then close item 3, `check`.

**Park.** User: "move 5 and 7 to Future Features, they're not part of this Feature". Item 5 is `Researched`, item 7 `Open`, and no other item depends on them. Actions: create `## Future Features` with the items header below the Done table; move rows 5 and 7 unchanged, sections untouched; log `- 2026-11-09 · decision · Items 5 and 7 moved to Future Features, out of this Feature's scope.` under the slice in play; `check`; reply that both moved.

**Close.** User: "item 3 is done, commit a1b2c3d". Actions: Status `Done`; title `## 3 — <title> (done)`; under it `Done in slice 004 (a1b2c3d, 2026-10-14).`; move row 3 to the Done table, creating `## Done Items` below the items table if the file has none; `check`.


## Troubleshooting

- `no slices table`: the Feature predates the table, or the header was renamed. Create it as described in The slices table.
- `slice NNN has a folder but no row in the slices table`: add the row. `no folder … next to pending.md`: create the folder or fix the number.
- `is Open but item #N is …` / `is Done but item #N is …`: the slice status and its items disagree. Set `In Progress`, or close the item or move it to the slice that works it.
- `Item '…' differs from section title '…'`: the row and the section drifted. Make them identical; the section title wins unless the user renamed the item.
- `Slice NNN has no row in the slices table`: add the row, or fix the number; never point at a slice that is not listed.
- `progress.md line N: …`: an entry or section heading in `progress.md` breaks the format. Entries are `- YYYY-MM-DD · <type> · <text>` with a type from the file's language; headings are `## Slice NNN — <slug>` with the slug of an existing folder.
- `Status is Done; move the row to the Done table …` (or `Rejected`): such a row is still in the items table. Move it (see Move to the Done table).
- `only Done and Rejected items belong in the Done table`: a row in the Done table has another status. Move it back to the items table, or fix its status.
- `expected one items table, at most one Done table and any side tables …`: no table has the template's header (renamed column, extra column), or two tables sit under the Done heading. Restore the header for the file's language, or rename one of them.
- `side table has no '## <name>' heading` / `side table name '…' is reserved …` / `more than one side table named '…'`: give the side table its own `## <name>` heading, unique and not one of the standard headings.
- `section N has no row in the table`: an item was half-removed. Restore the row, or finish the removal (see Remove an item).
