# STATE

## Decisions

### AD-001
- **Decision**: `linear` is a `code` extension, never named by `code`: a Feature is a Linear issue, an IC its sub-issue, a Task an issue; `design.md` and `plan.md` are documents on those issues; `pending.md` items and `progress.md` are not mirrored.
- **Reason**: User's choice of Feature as issue and ICs as sub-issues, with the design document on the Feature issue, and no coupling of the flow to Linear. In their workspace a project is an app, so a Feature cannot be a project.
- **Trade-off**: Edits made to the documents in Linear are overwritten by the repository files. Pending items are not visible in Linear.
- **Date**: 2026-12-10
- **Status**: superseded by AD-004

### AD-002
- **Decision**: An issue goes to `In Review` when its PR opens and to `Done` only on merge: by Linear's Git integration, or by checking the PR's state whenever the skill loads. `ic-close` and `task-close` never set `Done` while a PR is open.
- **Reason**: `code` closes an increment when the PR is open, which is not delivered in Linear's sense; the user chose an `In Review` status. The connector has no tool to create a status, so the team must have it.
- **Trade-off**: Without the integration, `Done` waits for the next time the skill is used.
- **Date**: 2026-12-10
- **Status**: superseded by AD-004

### AD-003
- **Decision**: The skill applies only where the repository's instructions have a `Linear: <team> / <project>` line or the request names Linear or an issue id. The only state kept is the Feature issue id in the Feature's `linear.md`; the rest is looked up.
- **Reason**: The skill installs globally, so it must stay out of repositories tracked elsewhere; a branch name already carries the issue id, so a second record would drift.
- **Trade-off**: One line to add per repository, and a lookup at each event.
- **Date**: 2026-12-10
- **Status**: active

### AD-004
- **Decision**: Every slice is a sub-issue, for Features and Tasks, even when there is one. A sub-issue goes `In Review` when its slice waits for evaluation and `Done` when merged; the parent goes `In Review` only with the PR to the default branch and `Done` only on its merge. Branches carry the parent id (`feature/ABC-123_slug`, `fix/…` for a bug; slices add `_NNN`). Replaces the IC mapping of AD-001 and the statuses of AD-002; documents and unmirrored files stay as in AD-001.
- **Reason**: The user's rules for slices, statuses and branch names.
- **Trade-off**: Slice branches carry the parent id, so a connected Git integration may move the parent on a slice merge; the skill sets it back and points at the team setting.
- **Date**: 2026-12-10
- **Status**: active
