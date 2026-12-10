# STATE

## Decisions

### AD-001
- **Decision**: `pending.md` has one table with every item, open or closed; `#` is the section number and is never renumbered or reused.
- **Reason**: The validated reference (`sys-ai-sdlc` research `monorepo-plugin/pending.md`) grew four tables only because it was reorganized after many increments; with one table the move-to-done and renumber steps disappear, and "item N" stays stable everywhere it is cited.
- **Trade-off**: A long research mixes closed and open rows in one table; the "Where was I" procedure filters by status instead.
- **Date**: 2026-10-14
- **Status**: active

### AD-002
- **Decision**: Cell content is strict (Status only a status, Depends on only item numbers, Increment only a 3-digit number, Details ≤ 200 characters, Item equal to the section title) and enforced by `scripts/pending.py check`, not by prose.
- **Reason**: In the reference file the cells accumulated commits, dates, links and blockers in prose ("merge em main"), which made the table unreadable; the user asked for strictly limited columns. A script removes table consistency from model judgment.
- **Trade-off**: External blockers (a merge, a person) can't appear in Depends on; they live in the item's section.
- **Date**: 2026-10-14
- **Status**: active

### AD-003
- **Decision**: en-US statuses translate the pt-BR ones literally, including `Rejeitado` → `Rejected` (meaning "out of current scope, another time"), and `Desenvolvimento` → `Implementing`.
- **Reason**: User's choice over `Deferred`, keeping the validated pt-BR meanings one-to-one.
- **Trade-off**: In English, `Rejected` reads close to `Declined`; the status table in `pending.md` carries the distinction.
- **Date**: 2026-10-14
- **Status**: active

### AD-004
- **Decision**: Removing an item is allowed only for an item registered by mistake; anything else closes as `Declined`.
- **Reason**: Numbers are cited across sections and increment documents; deleting a cited item breaks those references, and `next` could reuse the highest number.
- **Trade-off**: Mistaken-but-cited items stay visible as `Declined`.
- **Date**: 2026-10-14
- **Status**: active

### AD-005
- **Decision**: The research folder gets only `AGENTS.md`, no `CLAUDE.md`; the skill reads the research's `AGENTS.md` itself as its first steps.
- **Reason**: User's call: Claude Code reads `AGENTS.md` natively (v2.1.277+). Measured in the docs on 2026-10-14: with the default `claude-md-or-agents-md`, Claude skips every `AGENTS.md` when a `CLAUDE.md` exists in the working directory or above, which is the case in repositories that have a root `CLAUDE.md`. Reading it from the skill covers that case.
- **Trade-off**: Without the skill loaded, the research's `AGENTS.md` only auto-loads in repositories without a `CLAUDE.md`, or with Project instructions set to `claude-md-and-agents-md`.
- **Date**: 2026-10-14
- **Status**: active

### AD-006
- **Decision**: The skill and its templates name `tlc-discover`, `tlc-plan` and `tlc-implement` only as events (start, completion) that move an item's status; they never say where those skills write or how they run.
- **Reason**: User's rule: how those skills behave is theirs to define. The earlier artifact-path mapping (`research.md`, `tasks.md`, `checks.md`) is gone; an increment folder holds whatever the increment produces.
- **Trade-off**: Statuses and the initial research are described by phase, not by file, so `pending.py` can't check that a phase's document exists.
- **Date**: 2026-10-14
- **Status**: superseded by AD-034

### AD-007
- **Decision**: An existing `pending.md` fixes the research's language; a new research is en-US unless signals say pt-BR (instruction files in force, repository docs, other research folders, the user's language). Dates are `YYYY-MM-DD` in both languages.
- **Reason**: User's corrections: pt-BR is detected, not only requested; an existing file is never translated; one date format.
- **Trade-off**: none identified.
- **Date**: 2026-10-14
- **Status**: active

### AD-008
- **Decision**: `IC <x>` is the user's shorthand for increment `<x>` (folder `NNN-<slug>/`, Increment column `NNN`), in both languages and any spelling (`IC 3`, `IC03`, `IC-003`); it never means item `<x>`. The skill and the `AGENTS.md` templates both state it.
- **Reason**: User's convention for referring to increments; item numbers and increment numbers overlap, so the alias must be pinned to increments explicitly.
- **Trade-off**: The alias is read-only: documents and the table still write `increment NNN`, not `IC`.
- **Date**: 2026-10-14
- **Status**: active

### AD-009
- **Decision**: Adding an item starts with a duplicate check against every item, open or closed (row and section), by goal and scope rather than wording. A duplicate gets no new row or section: its new details go into the existing item's section as a dated paragraph. A closed match is reopened only with the user's say; a partial match splits; an unclear match is asked.
- **Reason**: User's rule: an item already present is never added again, only enriched with the request's new details.
- **Trade-off**: Detection stays in model judgment; `pending.py check` does not flag duplicate titles, because a duplicate is a matter of meaning and an exact-title check would catch only the cases the judgment already catches.
- **Date**: 2026-10-14
- **Status**: active

### AD-010
- **Decision**: When adding an item, the agent may fill Depends on with an existing item the user did not name, but only when confident the new item cannot be done or verified until that item is `Done`; topical relation is not enough, and every inferred link is named in the reply.
- **Reason**: User's rule: a new item can be linked to another one when the link is certainly true.
- **Trade-off**: A wrong inferred dependency would hide the item from "Where was I"'s ready list; the confidence bar and naming the link in the reply keep that visible and cheap to undo.
- **Date**: 2026-10-14
- **Status**: active

### AD-011
- **Decision**: One `progress.md` per research (not per increment), with a `## Increment NNN — <slug>` section per increment and one-line dated entries typed `decision`, `done`, `change`, `customization` or `addition` (text ≤ 200 characters). Two templates (`assets/progress.<lang>.md`) with localized heading and types, but the created file is always plain `progress.md`. It is validated by `pending.py check` beside `pending.md`, written on meaningful events and reviewed when an increment closes. A research already running without the file gets it created at that point, with an origin line saying earlier events are not recorded; history is never reconstructed.
- **Reason**: User's call: a general research-level summary an agent can locate to understand what was done so far, like `pending.md`. Grouping by increment keeps an increment's entries findable as the file grows; extending `check` keeps one validation command and removes format drift from model judgment.
- **Trade-off**: The file grows over the whole research, so agents read the relevant increment section rather than all of it. Researches started before this change have a partial `progress.md` by design.
- **Date**: 2026-10-16
- **Status**: active

### AD-012
- **Decision**: `pending.md` carries an auxiliary increments table (`Increment Number | Title | Status`; `Open`, `In Progress`, `Done`) right above the items table. `In Progress` means anything has been done in the increment (a discovery, a plan, any work), not only that an item is being implemented. `pending.py check` requires the table, one row per increment folder, and consistency with the items (`Open` has no item past `Open`; `Done` has every item closed). A `pending.md` without the table is evaluated and given one before any other edit, statuses inferred from the items, `progress.md` and folder contents and named in the reply.
- **Reason**: User's call: see each increment's progress at a glance, and have older researches pick the table up. Making `check` fail on a missing table means the evaluation happens on the first edit of an old file, instead of depending on the agent remembering a prose rule.
- **Trade-off**: Every existing `pending.md` fails `check` until it gets the table. The increment status is kept by hand and only cross-checked against item statuses, so an `In Progress` that should be `Done` (or the reverse, with all items closed) is not caught.
- **Date**: 2026-10-23
- **Status**: active

### AD-013
- **Decision**: An increment closes (`Done`) only when its work is committed. Closing starts with `git status --short`; anything the increment changed or produced and is still uncommitted keeps it `In Progress`. A research kept out of git is exempt for its own folder only.
- **Reason**: User's rule: `Done` has to mean the work is recoverable from history, not only present in a working tree.
- **Trade-off**: Prose rule in the procedure, not a script check: `pending.py` can't tell which uncommitted files belong to the increment, and the research is often git-excluded.
- **Date**: 2026-10-23
- **Status**: active

### AD-014
- **Decision**: `Done` items live in a separate Done table (`## Done Items`, same columns as the items table) right below the items table; the items table holds none. Closing an item as `Done` includes moving its row there, unchanged and keeping its `#`; finding `Done` rows in the items table triggers the same move, creating the table when missing. `Declined` and `Rejected` stay in the items table. `pending.py check` fails on a `Done` row in the items table, on a non-`Done` row in the Done table, and on a number in both tables; a missing Done table is an error only while there is a `Done` item to put in it.
- **Reason**: User's call: the main table should show only what is still ahead, with finished work kept apart, and a definition of done that includes the move.
- **Trade-off**: Supersedes AD-001's single table: a closed item now changes tables, and cross-table rules (unique numbers, dependencies, section matching) are checked over both. Same columns keep the move a pure cut and paste, at the cost of a Status column that is always `Done`.
- **Date**: 2026-10-26
- **Status**: active

### AD-015
- **Decision**: `Rejected` items move to the Done table together with `Done` ones; only `Declined` stays in the items table. `pending.py check` flags a `Rejected` row in the items table and any status outside `Done`/`Rejected` in the Done table.
- **Reason**: User's call: an item left for another time is not work ahead, so it leaves the main table too.
- **Trade-off**: The `## Done Items` heading now also holds `Rejected` rows, and `Declined` is the one closed status that stays in the items table; the status column tells them apart.
- **Date**: 2026-10-26
- **Status**: active

### AD-016
- **Decision**: On Azure DevOps repos only (`wit.py ado` checks the git remotes; any other host skips every ADO step silently), each increment can be linked to an ADO Task under a User Story. The user is asked once when the increment opens (or when it first goes `In Progress` if it has no `wit.md`); the answer lives in `NNN-<slug>/wit.md` (`none` when there is no User Story, so it is never asked again). The Task follows the increment: `Open` → `New`, `In Progress` → `Active`, `Done` (after the commit check) → `Resolved`; `Closed` is the user's. Title and description are always pt-BR. A Feature request starts a chat (Feature, User Stories, planned Tasks) and nothing is created in ADO before the user approves the tree. The mechanical steps are `scripts/wit.py` (`az boards` via argument arrays); the conversations stay in the SKILL.md.
- **Reason**: User's call: ADO traceability without forcing it on GitHub repos or on increments that have no User Story. A script keeps the create/relate/state sequence out of model judgment; `none` in `wit.md` is the "asked" marker, so absence means not asked.
- **Trade-off**: `wit.md` is English-only and unchecked by `pending.py check`. State names are fixed to New/Active/Resolved, which is the user's process, not every ADO process (a rejected state is reported, not substituted). `wit.py` was tested against a fake `az`, not a live organization; the JSON shape it reads (`fields`, `_links.html.href`) is unverified against a real tenant.
- **Date**: 2026-10-29
- **Status**: superseded by AD-033

### AD-017
- **Decision**: Text written to Azure DevOps (titles and descriptions of Features, User Stories, Tasks) describes only the card, in pt-BR: no `IC`, increment numbers or slugs, item numbers, research names, `.md` files or paths. The Task title is the work's own title (no `IC NNN —` prefix). `wit.py` refuses text matching `IC <n>`, `increment(o) NNN`, a `.md` file or `docs/research`.
- **Reason**: User's rule: ADO must not know the increment strategy; anyone reads a card and understands it without leaving ADO.
- **Trade-off**: The guard is a regex over obvious markers; subtler leaks (a slug, an item number written as prose) are left to the SKILL.md rule. The card has no pointer back to its increment; the link lives only in `wit.md`.
- **Date**: 2026-10-29
- **Status**: superseded by AD-033

### AD-018
- **Decision**: Every Task `wit.py create` makes gets Activity `30 - Desenvolvimento` and Original Estimate `8`, hardcoded in `wit.py`. Features and User Stories get no such fields.
- **Reason**: User's defaults for the Tasks.
- **Trade-off**: Not configurable per call. Activity must match the process's picklist exactly; if ADO rejects it, `az`'s error is reported and no Task is created. Remaining Work is left unset.
- **Date**: 2026-10-29
- **Status**: superseded by AD-033

### AD-019
- **Decision**: Descriptions of the ADO cards (Feature, User Story, Task) are complete, not summaries: goal and why, context, scope in and out, how, and acceptance criteria, for a reader with no other context. This replaces the earlier "2–5 sentences" limit.
- **Reason**: User's rule: the card must stand on its own in ADO.
- **Trade-off**: Longer text to write and review per card; no length or completeness check in `wit.py`, only the no-references guard from AD-017.
- **Date**: 2026-10-29
- **Status**: superseded by AD-020

### AD-020
- **Decision**: ADO card titles are understandable on their own (no abbreviations or flow jargon), and descriptions are complete in four labelled parts: `O que será feito:`, `Por quê:`, `Objetivos:`, `Como validar:`. `wit.py` refuses a description missing any label. Supersedes the free-form complete description of AD-019.
- **Reason**: User's rule: the description must explain what is going to be done, why, the goals and the validation method.
- **Trade-off**: The labels are fixed pt-BR strings and apply to Features and User Stories too; the script checks the labels exist, not that their content is good.
- **Date**: 2026-10-29
- **Status**: superseded by AD-033

### AD-021
- **Decision**: Ao concluir um incremento, sincronizar a Task para `Closed`; o fluxo passa a `New` / `Active` / `Closed`. Substitui apenas o mapeamento de conclusão e a reserva de `Closed` da AD-016.
- **Reason**: O ADO rejeitou `Resolved` para Task no SYS-COE; o processo oferece `Closed` na categoria Completed, e o usuário instruiu: "Update the skill then to use Closed".
- **Trade-off**: Se outro processo rejeitar o estado, relatar e perguntar; não escolher outro automaticamente.
- **Date**: 2026-10-29
- **Status**: superseded by AD-033

### AD-022
- **Decision**: Em repositórios ADO, criar a Task na abertura do incremento, com título e descrição opcional; reutilizar a User Story conhecida, ou criar sem pai quando ela não estiver definida. Completar a descrição da mesma Task após o primeiro design ou plano, o que vier antes, e confirmar por leitura posterior. Substitui a pergunta obrigatória de vínculo da AD-016 e abre uma exceção temporária à descrição completa da AD-020 para a Task inicial.
- **Reason**: Pedido do usuário: a Task deve existir quando o IC é aberto; título basta no início e a descrição pode vir após design ou plano.
- **Trade-off**: O valor de Activity foi corrigido para `30-Desenvolvimento`, confirmado na Task #186428 após o ADO rejeitar a versão com espaços. A Task pode permanecer brevemente sem descrição ou pai; a conclusão do primeiro documento exige completar a descrição, e falha de acesso deve ser registrada sem inventar criação.
- **Date**: 2026-10-29
- **Status**: superseded by AD-033

### AD-023
- **Decision**: When something changes what the increment's ADO Task says (scope, reason or justification, goals, validation method, approach, or what the title promises), the Task is updated in the same turn the change is recorded: the whole description is rewritten in the four labelled parts (never an appended diff) via `wit.py update`, with optional `--title`. Status moves, progress notes and commits do not trigger it; no `wit.md` or `none` skips silently.
- **Reason**: User's rule: scope, reason, justification, validation method and any other changes must reach the Task in ADO, if there is one.
- **Trade-off**: Detecting "changes what the card says" is model judgment; `wit.py` verifies the read-back, not that an update happened. A rewrite replaces any edit made by hand in ADO.
- **Date**: 2026-10-29
- **Status**: superseded by AD-033

### AD-024
- **Decision**: Work inside an increment, done by any skill, method or none, pursues the increment's goal with minimal interruption. The agent stops to ask only for a contradiction, an ambiguity that changes the result and is costly to reverse, an architecture approach, a materially better strategy, or a similar decision that is the user's (scope change, reopening a closed decision, irreversible or outward-facing action, something only the user can supply). Confirmations, progress reports, equivalent options and habitual method pauses are not reasons to stop; a gate the user explicitly turned on stays. Stated in SKILL.md (Work an increment) and in both `AGENTS.md` templates; the skill names no other skill in the rule.
- **Reason**: User's rule: the goal is pursued without babysitting; interruptions exist only to resolve decisions that belong to the user.
- **Trade-off**: Prose rule, enforced by model judgment: deciding what counts as "materially" ambiguous or better is the agent's call, and researches created before this change only get the rule through the skill, not their `AGENTS.md`.
- **Date**: 2026-11-04
- **Status**: active

### AD-025
- **Decision**: Each increment works on its own branch `<research-branch>_ic<NNN>`, cut from the branch checked out at open; nothing is pushed to the research branch. Closing pushes that branch and opens one PR to the research branch on GitHub (`gh pr create`) or Azure DevOps (`az repos pr create`), with no assignee and no reviewer. The increment is `Done` once committed and the PR is open, not once merged. Stated only in SKILL.md, not in the `AGENTS.md` templates.
- **Reason**: User's rule: no direct push to the research branch; deliver through a `_ic<number>` branch and an unassigned PR. The user also asked for it as skill instruction, not as research `AGENTS.md` instruction.
- **Trade-off**: Reads "`_ic<ic number>`" as a suffix on the research branch name with the 3-digit number (assumption). Hosts may add policy-required reviewers on their own, which the skill cannot suppress. An increment with no commits ahead drops its branch and opens no PR. Researches created earlier get the rule through the skill only.
- **Date**: 2026-11-05
- **Status**: active

### AD-026
- **Decision**: Each increment branch lives in its own exclusive git worktree at `<repo-parent>/<repo-name>.worktrees/<branch with / as ->`, created with `git worktree add -b` when the increment opens. All of the increment's work runs there, and removing it (`git worktree remove`, never `--force`, after a clean status and a pushed branch) is the mandatory last step of closing; the increment is not closed while the worktree exists. The local and remote branches stay for the PR. Refines AD-025, which used `git switch -c` in the original checkout.
- **Reason**: User's rule: the new increment branches are followed in an exclusive worktree, and the worktree is closed and removed when the IC is done.
- **Trade-off**: Uncommitted changes of the original checkout no longer follow the increment, and a research kept out of git is absent from the worktree, so it is edited only in the original checkout. Reads "closed and removed" as the worktree, not the branch (assumption). The sibling path sits outside the session's working directory, which can prompt for permission.
- **Date**: 2026-11-07
- **Status**: superseded by AD-031 (worktree path only)

### AD-027
- **Decision**: `pending.md` accepts any number of side tables besides the items and Done tables, named by the user with a `##` heading (e.g. `## Future Features`) and sharing the items table's columns. `pending.py` finds tables by heading, not position: the first items-header table is the items table, the one under the Done heading is the Done table, every other one is a side table. Parked rows move unchanged, keeping `#` and Status, with no section suffix; side tables are ignored by "Where was I" and by the increment-versus-items consistency check, but their numbers stay unique across all tables. Procedures Park items and Bring items back were added; the duplicate check scans every table.
- **Reason**: User's request: after many increments, move items to a table like "Future Features" that is outside the research but kept documented, with any number of such tables, undeclared, with the same columns and parameters.
- **Trade-off**: Preserving Status instead of adding a `Deferred` status keeps where the item stopped and adds no value in either language, but a side table's meaning lives in its heading, not in a column. `Rejected` (closed history in the Done table) and a side table (live backlog) now overlap in spirit. A Done table under a non-standard heading is read as a side table. Dependents of a parked item are caught by the procedure's prompt, not by `check`.
- **Date**: 2026-11-09
- **Status**: active

### AD-028
- **Decision**: A research folder that still has the earlier-format `CLAUDE.md` and no `AGENTS.md` gets it renamed to `AGENTS.md` (content kept) in the always-before-anything-else step, before the skill reads it; both files present means stop and ask. The skill never creates a `CLAUDE.md` in a research folder. Complements AD-005, which already stopped templates from producing one.
- **Reason**: User's request: the flow must produce `AGENTS.md`, not `CLAUDE.md`, and rename the file when the previous format exists.
- **Trade-off**: Renaming does not rewrite self-references inside the file's text, and the rename is an uncommitted change on whichever checkout the skill is in when it notices it.
- **Date**: 2026-11-10
- **Status**: active

### AD-029
- **Decision**: Closing an increment first brings the research branch into the increment branch: `git fetch` then `git merge origin/<research-branch>` (conventional-commit message, never a rebase), conflicts resolved in the increment branch, the increment's proof and `pending.py check` re-run, and only then the push and the PR. A conflict only the user can settle follows Work an increment: stop and ask, no PR, increment stays `In Progress`. Refines AD-025's close step.
- **Reason**: User's request: before opening the PR, get the base branch's changes, merge and resolve conflicts in the IC branch, so the PR opens mergeable.
- **Trade-off**: Reads "base branch" as the research branch, the PR target (assumption). Resolution quality rests on model judgment, and the base can still move between the merge and the user merging the PR.
- **Date**: 2026-11-11
- **Status**: active

### AD-030
- **Decision**: An increment's PR may be opened as a draft while the work is in progress, but closing converts it to active (`gh pr ready`, `az repos pr update --draft false`) or opens it non-draft, and confirms `isDraft` is false before the increment can be `Done`. A PR still in draft leaves the increment `In Progress`. Refines AD-025's close step.
- **Reason**: User's request: the PR can be created in draft mode, but when all the implementation is done it must be active.
- **Trade-off**: The skill itself still opens the PR only at close; draft is a permitted earlier state, not a new opening step (assumption). The `isDraft` check relies on model execution, not a script.
- **Date**: 2026-11-11
- **Status**: active

### AD-031
- **Decision**: The increment worktree path is always `<repo-root>/.worktree/<branch with / as ->`, never beside the repository or under another folder. Because it now sits inside the repo, the skill ensures `.worktree/` is ignored by appending it to `.git/info/exclude` when `git check-ignore -q .worktree` fails. Supersedes the path in AD-026; the rest of AD-026 stands.
- **Reason**: User's request: the worktree must be created within the project's `.worktree` folder.
- **Trade-off**: Takes `.worktree` (singular) literally. The exclude lives in the shared git dir, not in a tracked `.gitignore`, so it is per-clone and invisible to teammates; tools that scan the repo (search, test runners, linters) can now descend into `.worktree/` unless they honor git ignores. The sibling-path permission-prompt issue noted in AD-026 goes away.
- **Date**: 2026-11-12
- **Status**: superseded by AD-032

### AD-032
- **Decision**: The increment worktree path is `<repo-root>/.worktrees/<name>` (plural), where `<name>` is the branch without its type prefix (`feature/`, `feat/`, …) and with the remaining `/` as `-`; the ignore check uses `.worktrees`. Supersedes the folder name in AD-031; the rest of AD-031 stands.
- **Reason**: User's correction: worktrees live in `.worktrees`, the folder the repositories already use, and the folder name drops the branch type prefix (`feature-…`); the singular `.worktree` from AD-031 was a literal reading.
- **Trade-off**: Worktrees created under `.worktree/` before this change stay there until moved with `git worktree move`.
- **Date**: 2026-11-16
- **Status**: active

### AD-033
- **Decision**: Azure DevOps work-item tracking leaves the skill: `wit.py`, `test_wit.py`, `wit.md`, the card text rules, Feature creation and the Task-per-increment sync are removed. In their place, an **Extensions** section defines lifecycle events (`research-start`, `design-updated`, `design-approved`, `ic-open`, `plan-updated`, `plan-approved`, `pr-opened`, `ic-close`); a skill whose `description` declares it an increment-flow extension is loaded and its section for each event is followed. No extension: everything stays in the `.md` files, with no question. Opening the PR by host stays, with the host detection moved to `scripts/host.py`. Supersedes AD-016, AD-017, AD-018, AD-020, AD-021, AD-022 and AD-023.
- **Reason**: User's request: increment-flow becomes an agnostic umbrella, and each environment's tracking (SysManager's ADO board and Outline wiki first) lives in a separate, local extension skill, so another project can plug in a different flow.
- **Trade-off**: Repositories on Azure DevOps that relied on the Task per increment lose it unless they install an extension. Discovery by description is a convention, not a registry: two installed extensions force a question, and a misworded description is silently not found. Existing `wit.md` files are left as they are, no longer read.
- **Date**: 2026-11-27
- **Status**: active

### AD-034
- **Decision**: A research has one `design.md` at its root, approved by the user before any increment opens; a new research gets no `001-initial-research/` folder, and its first increment `001` already delivers. Each increment ideally has a `plan.md` in its folder, and may have its own `design.md`. The names and places are fixed whatever method writes them, and the first line carries `Status: Draft` / `Status: Approved on YYYY-MM-DD` (pt-BR `Estado: Rascunho` / `Estado: Aprovado em YYYY-MM-DD`), turned approved only by the user's explicit approval. The skill and templates no longer name `tlc-discover`, `tlc-plan` or `tlc-implement`; item statuses move on discovery, design, plan and implementation events from any method. Supersedes AD-006. Researches started before 2.0.0 keep `001-*/` as their initial research.
- **Reason**: User's request: work at a high-level research design the user can validate, with increments carrying its deliverables, and keep the flow independent of any one planning skill.
- **Trade-off**: `pending.py` is unchanged: it does not check that `design.md` exists or is approved, nor that an increment has a `plan.md`; those rules live in the prose. Methods that write elsewhere (`.design/`, `.specs/`) need their output moved by hand.
- **Date**: 2026-11-27
- **Status**: active, except for Tasks (see AD-040)

### AD-035
- **Decision**: The research branch is recorded in the research's `AGENTS.md` (`Branch:`), set at start from the extension or the branch checked out; the PR target is read from it and never derived from the increment branch name. The increment branch is the name the extension supplies at `ic-open`, else `<research-branch>_ic<NNN>`. Refines AD-025.
- **Reason**: An extension may impose its own branch names (SysManager: `feat/<feature id>-<research>` and `feat/<user story id>-<slug>_feat-<feature id>`), which break deriving the research branch by stripping `_ic<NNN>`.
- **Trade-off**: One more line in `AGENTS.md` to keep true; a research started before 2.0.0 gets it written at its next increment's open, from the branch checked out then.
- **Date**: 2026-11-27
- **Status**: active

### AD-036
- **Decision**: An extension is only a possibility the skill declares: when one appears among the skills available in the session (its `description` says increment-flow extension), it is loaded with the Skill tool, in full, as soon as increment-flow is used, even for a question about the flow; reading parts of its file instead is not loading it. Refines the discovery rule of AD-033.
- **Reason**: In a real session the agent found the extension in the skill list but only read its `research-start` section with `awk`, because 2.0.0 said "find … before the first event" and "load it" without saying how; the user wants the skill to assume nothing and simply load what the session offers.
- **Trade-off**: The extension's full text enters context on every increment-flow use in a repo that has one, even for a quick question.
- **Date**: 2026-11-27
- **Status**: active

### AD-037
- **Decision**: A new lifecycle event, `ic-closing`, fires as the first step of closing an increment, before the commit check, the PR and `ic-close`. It only warns the extension that the increment is about to close; what that triggers (SysManager: updating the internal documentation in Outline) is the extension's. When the extension reports something still pending, the close stops there and the increment stays `In Progress`. The context passed to events now includes the commit range against the research branch.
- **Reason**: User's request: before an increment closes, work such as keeping the wiki documentation current must be required, and the core must stay agnostic about what that work is.
- **Trade-off**: An extension can now hold a close indefinitely; the skill trusts it to report pending only for work the user can finish. Without an extension the event is a no-op, as every other.
- **Date**: 2026-12-01
- **Status**: active

### AD-038
- **Decision**: The skill is renamed from `increment-flow` to `code` (3.0.0). The unit under `docs/` is called a Feature instead of a research, new ones live in `docs/features/<slug>/`, and its increments keep the name IC. A folder under `docs/research/` is still a Feature, worked where it is. The event `research-start` is now `feature-start`.
- **Reason**: User's request: one skill named `code` for new features, small adjustments and bugs, with Feature and IC as the terms a tracker can mirror.
- **Trade-off**: An extension that declares itself an increment-flow extension, or has a `research-start` section, is silently no longer found or run until its owner updates it. No migration of existing folders. `code` is a generic name, so triggering rests on the description.
- **Date**: 2026-12-10
- **Status**: active

### AD-039
- **Decision**: Events `feature-created`, `feature-close`, `task-start` and `task-close` were added, with a Close a Feature procedure; `pr-opened` also fires for Tasks, and the context passed includes any outside reference the user gave. An extension's description may limit where it applies, and one whose condition does not hold does not count.
- **Reason**: A tracker needs the moment a Feature's files exist (`feature-start` fires before any file) and the moment it ends, which the flow did not have. The applicability rule lets a global tracker extension coexist with a repository's own extension without a question on every use.
- **Trade-off**: A Feature closes only when the user says so. Applicability is judged by the model from the description, not by a registry.
- **Date**: 2026-12-10
- **Status**: active

### AD-040
- **Decision**: A **Task** (bug or small adjustment that fits one PR) has no Feature folder: own branch and worktree, work carried by the `tlc-spec-lean` skill, a reproducing test first for bugs, a PR to the branch checked out (recorded in `git config branch.<branch>.codeBase`), no stored documents. Repository delivery rules, such as committing straight to a branch, win. Supersedes AD-034's independence from named planning skills for Tasks only; Features stay method-agnostic.
- **Reason**: User's request: small work needs a good harness without the Feature ceremony. `tlc-spec-lean` sizes itself (under about three files with no one-way door: no plan, still an independent review), and the user approved naming it.
- **Trade-off**: Tasks stop when that skill is not installed. Every small change pays for its sub-agent review. Where a Task ends and a Feature begins is model judgment.
- **Date**: 2026-12-10
- **Status**: active

### AD-041
- **Decision**: One unit of delivery, the **slice**, replaces "increment"/"IC" in the skill and templates. `pending.py` writes the new headers and still accepts the old ones; `IC <x>` still resolves. Slices are listed in the table when the design is approved (`Open`, folder created when opened). Supersedes the IC naming kept in AD-038.
- **Reason**: The user pointed out IC and slice were the same thing and asked to rename every reference.
- **Trade-off**: Existing Features keep mixed old and new words until their files are next edited.
- **Date**: 2026-12-10
- **Status**: active

### AD-042
- **Decision**: A Feature has one `design.md`, written with `tlc-discover` and organised by slice; only a complex slice has a `plan.md` (one slice per plan). `tlc-spec-lean` carries each slice. A Task's slices are its plan's `### S<n>`, or the whole change when there is no plan. A slice no longer has its own `design.md`.
- **Reason**: The user's answer: one design doc per Feature, then a plan per complex slice, implemented separately.
- **Trade-off**: The skill now depends on `tlc-discover` as well as `tlc-spec-lean`. tlc's review runs per slice in a Feature, and once on the Task branch in a Task.
- **Date**: 2026-12-10
- **Status**: active

### AD-043
- **Decision**: A worktree stays until its PR is merged, so review changes and Feature file edits made while it waits stay on that branch; a Task's plan and review, and an untracked `.specs/STATE.md`, live in the original checkout. Three branch levels: default, Feature/Task, slice (`<parent>_NNN`). Slice PRs target the parent branch, the user merges every PR, and the next slice is cut only after that merge, never stacked. One final PR goes to the default branch. A single-slice work has only that PR. Feature files are committed to the Feature branch. Supersedes the increment branch and base rules of earlier entries.
- **Reason**: The user's flow: slice PRs into the feature branch, waiting for their evaluation, then one PR to main.
- **Trade-off**: Work stops at each slice until the PR is merged. Feature files are not on the default branch until the final PR. This also removes the two earlier gaps (uncommitted Feature files, reused slice numbers).
- **Date**: 2026-12-10
- **Status**: active

### AD-044
- **Decision**: Events follow the slice: `slices-planned`, `slice-start`, `slice-closing`, `slice-done`, `slice-merged` replace `ic-open`, `ic-closing`, `ic-close`; `pr-opened` means only the PR to the default branch; `feature-close` and `task-close` fire on its merge.
- **Reason**: An extension must tell a slice waiting for evaluation from the whole work waiting for it.
- **Trade-off**: Merge detection relies on the user saying so or on the check at resume.
- **Date**: 2026-12-10
- **Status**: active

### AD-045
- **Decision**: After the implementation and `tlc-spec-lean`'s own review, a judge pass runs `the-judge` in a fresh sub-agent over the local diff, posting nothing; every finding is fixed (nits and pre-existing included) and confirmed by a further round before any PR exists, drafts included; only the user can waive one. Nits left by the third round are fixed and proven without a fourth; a blocker or should-fix left there goes to the user. It precedes every delivery: each slice, a Task, and the final PR. Supersedes the draft-PR allowance of earlier entries.
- **Reason**: The user asked to run `the-judge` without sending anything to GitHub and to fix all findings before the PR is opened. The caller's brief gives the local mode, so the vendor skill is not changed.
- **Trade-off**: At least two more sub-agent runs per delivery whenever there are findings, and a second pass over work already judged on the final PR. Pre-existing fixes widen a slice's diff. A new version of `the-judge` that renumbers its steps would need the brief updated.
- **Date**: 2026-12-10
- **Status**: active

### AD-046
- **Decision**: Once a slice's PR is merged, its branch is deleted along with its worktree, local and remote; Feature and Task branches stay. Local needs `-D` behind a check that the tip is the merged head; remote is deleted with `--force-with-lease` on that head. A branch that fails a check is kept and reported.
- **Reason**: The user asked to delete both; only the worktree was removed, so slice branches piled up. `-d` refuses a squash merge, and the lease keeps commits pushed after the merge.
- **Trade-off**: A merged slice leaves no branch to inspect; its PR is the record. On a host without PRs a squash-merged branch is kept, since the merge cannot be proven.
- **Date**: 2026-12-10
- **Status**: active

### AD-047
- **Decision**: For a Feature, every method file stays in `docs/features/<slug>/`: `design.md` at the root, `plan.md`, `review.md` and `captures/` in the slice folder. The methods' default paths are translated wherever they appear, sub-agent prompts included. Task files and `.specs/STATE.md` stay outside. A document cites captures relative to itself, a design's drawings go in a root `captures/`, and Task paths are handed over absolute (the last three from a fresh sub-agent's dry run).
- **Reason**: The user restated that all Feature docs live there. The old rule named only `design.md` and `plan.md`, while `tlc-spec-lean` hardcodes `.specs/features/<feature>/` in its reviewer prompts and for captures, which would also be lost with a worktree.
- **Trade-off**: A prose override of two vendor skills: a new default path in them has to be added here.
- **Date**: 2026-12-10
- **Status**: active
