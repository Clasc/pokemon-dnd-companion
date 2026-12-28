---
name: spec-manager
description: Skill for tracking and managing specs (specifications) in the project. Use this skill when working with specs - creating new specs, updating their status, or continuing work on open specs. Specs track feature implementations and design decisions.
---

## Specs Directory

All specs are stored in the **`specs/` directory relative to the repository (or worktree) root** — never use absolute user-specific paths like `/Users/...`, so specs work identically in the main checkout and in `.worktrees/` checkouts.

## Spec Status Vocabulary

Specs have exactly three possible frontmatter status values (**always lowercase**):

- `open` — Not yet started, ready for implementation
- `in_progress` — Currently being implemented
- `done` — Implementation complete, quality gates pass, and user manual behavior confirmed

Never write `Open`, `In Progress`, or `Done` in the frontmatter `status:` field.

## Creating a Spec

When requested to create a spec:

1. Create a new Markdown file in `specs/`
2. Use the naming convention: `plan-<short-name>.md` (lowercase, hyphenated short name)
3. Include valid YAML frontmatter with `title`, `version`, `date_created`, `owner`, `status: open`, and `tags`:

```markdown
---
title: [Descriptive Title]
version: 1.0
date_created: YYYY-MM-DD
owner: Pokemon DnD Companion
status: open
tags: [feature, pokemon]
---

# [Title]

## Problem Statement

[What problem this spec solves]

## Goals & Non-Goals

[Scope boundaries — what is explicitly out of scope]

## Requirements

- [Requirement 1]
- [Requirement 2]

## Implementation Details

[Technical approach, data model, store and UI changes, migration notes]

## Success Criteria / Acceptance Criteria

- [ ] Criterion 1
- [ ] Criterion 2
```

## Updating Spec Status

### Mark as In Progress

When starting work on a spec (or starting work on a spec the user calls "open"):

1. Open the spec file in `specs/` (relative path).
2. Set frontmatter `status: in_progress`.
3. Add `started: YYYY-MM-DD` in frontmatter if not already present.

### Mark as Done

When implementation is complete, quality gates pass (`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`), and behavior has been verified:

1. Open the spec file.
2. Set frontmatter `status: done`.
3. Set `completed: YYYY-MM-DD` (today's date) in frontmatter.

### Reopening a Done Spec

If a `done` spec needs more work:

1. Set `status: in_progress` (or `status: open` if it goes back into the backlog).
2. Remove the `completed:` frontmatter line so dates never disagree with status.

## Listing Specs

To show the user existing specs:

1. List all `*.md` files in `specs/`.
2. Read each spec's frontmatter to get `title`, `status` (lowercase), and `tags`.
3. Present as a table (status shown in lowercase to match frontmatter):

```
| Spec | Status | Tags |
|------|--------|------|
| Field Guide Rebuild | done | rebuild, field-guide |
| Inventory Search Filter | open | feature, inventory |
| Species Autocomplete Fix | in_progress | feature, pokeapi |
```

## Workflow Guidelines

- When the user asks to "create a spec", use this skill.
- Never implement feature work without a spec in `specs/`.
- Always use repository-relative paths (`specs/plan-...md`) so parallel agents in git worktrees edit their own checkout's files.
- When user asks to commit, include status changes for the relevant spec in the commit.
- Before implementing, verify current status in frontmatter and update it to `in_progress` when starting.
- After implementation is verified and committed (or on completion per the active workflow), update status to `done` with `completed: YYYY-MM-DD`.
- Multiple agents can work on different specs simultaneously since each spec is independent — only edit the spec file(s) you own.
- Always verify spec acceptance criteria are actually met before marking `done`.
