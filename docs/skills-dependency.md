# Skills Dependency Map

Which skill relies on which other skill, and how. Derived by reading each local skill's `SKILL.md` (and its `references/`) in `skills/` and `extended/`, plus `config/skills.json` for source/scope — not from memory. Vendor skills that live only in the global `~/.claude/skills/` install (no local overlay) are included as nodes when a local skill depends on them, but their own internal logic isn't grep-verifiable from this repo.

Keep this file in sync: whenever a skill starts or stops invoking, reading the output of, or otherwise relying on another skill, update the edge here in the same change.

## Legend

| Relationship | Meaning |
|---|---|
| **adopts as mode** | Layers the other skill's stance/behavior over its own run; not a discrete invoked step |
| **hands off to** | Tells the user (or the agent) to run the other skill next and where its output goes; does not call it itself |
| **invokes** | Calls the other skill via the `Skill` tool, or via an `Agent`-dispatched subagent told to run it, during its own run |
| **reads output of** | Consumes files/artifacts the other skill produces, without invoking it |
| **writes into** | Appends content into the other skill's own files (e.g. reference files), without invoking it |

## Diagram

```mermaid
graph LR
    grill-me -->|invokes| grilling
```

## Per-Skill Dependencies

Alphabetical by skill name. "Depends on" and "Depended on by" list only edges verified above; a blank cell means none found.

| Skill | Source | Depends On | Depended On By |
|---|---|---|---|
| **codenavi** | tech-leads-club | — | — |
| **disk-evaluate** | local | — | — |
| **docs-writer** | tech-leads-club | — | — |
| **grill-me** | matt-pocock | `grilling` (invokes)* | — |
| **grilling** | matt-pocock | — | `grill-me` (invokes)* |
| **harness-eval** | tech-leads-club | — | — |
| **increment-flow** | local | — (names no other skill; loads whatever installed skill declares itself an increment-flow extension, at its lifecycle events) | — |
| **jira-assistant** | tech-leads-club | — | — |
| **mermaid-studio** | tech-leads-club (extended) | — | — |
| **skill-architect** | tech-leads-club (extended) | — | — |
| **subagent-creator** | tech-leads-club | — | — |
| **technical-design-doc-creator** | tech-leads-club | — | — |
| **the-judge** | tech-leads-club | — | — |
| **the-jury** | tech-leads-club | — | — |
| **tlc-discover** | tech-leads-club | — | — |
| **tlc-spec-lean** | tech-leads-club | — | — |

\* `grill-me` → `grilling` is documented in `README.md`'s skills table ("delegates to `grilling`"); both are installed globally by the `matt-pocock` source and have no local overlay in this repo, so it isn't grep-verifiable here.

## Notes

- **Standalone skills** (no in-repo dependency edges either direction): `codenavi`, `disk-evaluate`, `docs-writer`, `harness-eval`, `increment-flow`, `jira-assistant`, `mermaid-studio`, `skill-architect`, `subagent-creator`, `technical-design-doc-creator`, `the-judge`, `the-jury`, `tlc-discover`, `tlc-spec-lean`.
