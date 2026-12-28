---
name: bug-tracking
description: Bugtracker skill for tracking and managing bugs in the project. Use this skill whenever the user finds a bug, reports an issue, mentions something isn't working, or asks to track a problem. Always create bug files in the /bugs directory and mark them as fixed when the user confirms the bug is resolved.
---

## Bug Directory

All bugs are stored in the **`bugs/` directory relative to the repository (or worktree) root** — never use hardcoded absolute user paths like `/Users/...`, so bugs work in any checkout or `.worktrees/` worktree.

## Bug Status Vocabulary

Bugs use two status values (exact casing, in the body header block — unlike specs which use lowercase YAML frontmatter):

- `Open` — Reported and not yet confirmed resolved
- `Fixed` — Fixed and **confirmed by the user**

## Creating a Bug

When the user reports a bug, create a new Markdown file in `bugs/` with this structure:

```markdown
# Bug: [Brief Title]

**Status:** Open
**Created:** YYYY-MM-DD
**Fixed:**
**Severity:** Critical | High | Medium | Low

## Description

[Clear description of what's broken or incorrect]

## Steps to Reproduce

1. [Step 1]
2. [Step 2]
3. [Step 3]

## Expected Behavior

[What should happen]

## Actual Behavior

[What actually happens]

## Notes

[Any additional context, workarounds, or relevant code references]
```

**Filename format:** `bug-<number>-<short-title>.md`

- Use the next sequential number for `<number>` (3-digit zero-padded when under 1000, e.g. `001`, `005`).
- Lowercase, hyphenated short title (max 50 chars).
- Example: `bug-005-hp-stepper-double-tap.md`

To find the next number, check existing files in `bugs/` and use the highest number + 1. Also check git history (`git log --name-only -- bugs/`) if `bugs/` looks sparse after cleanup so historical bug IDs are never accidentally reused for unrelated bugs. Leave `**Fixed:**` blank on creation.

## Marking a Bug as Fixed

Only mark a bug `Fixed` when the user confirms the bug is resolved (do not mark Fixed just because code was edited):

1. Open the bug file in `bugs/`.
2. Change `**Status:**` from `Open` to `Fixed`.
3. Set `**Fixed:** YYYY-MM-DD` to today's date.
4. Save the file.

## Listing Bugs

To show the user existing bugs:

1. List all `*.md` files in `bugs/` (repository-relative path).
2. Read each bug file and extract: filename, title, status (`Open` or `Fixed`), severity.
3. Present as a simple table:

```
| # | Title | Status | Severity |
|---|-------|--------|----------|
| 004 | npm audit vulnerabilities | Open | High |
| 005 | HP stepper double tap | Fixed | Medium |
```

## Bug Severity Guidelines

- **Critical**: Data loss/corruption, crash on core flow, or severe security issue affecting users
- **High**: Major feature broken with no workaround, or high-impact defect requiring user decision
- **Medium**: Feature partially works, or issue has a reasonable workaround
- **Low**: Minor visual, copy, or cosmetic issue; core flows unaffected
