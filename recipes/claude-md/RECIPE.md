---
name: claude-md
version: 3
builds: knowledge
summary: Adds a few working rules to your own CLAUDE.md, each one shown to you before it is written.
---
# claude-md

Adapted from Anthropic's guides on https://claude.dev , "Getting the most out of Opus 5.6", "Getting the most out of Opus 5.5" and "Building with Claude Sonnet 5.5".

## Goal
Add a short set of working rules to the user's personal `~/.claude/CLAUDE.md`, so every session checks its work and stops at the right moments. It triggers only when this recipe is named. It must not edit a team's `CLAUDE.md` or remove anything without a yes. Good means no rule is repeated or contradicts one already there.

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | The rules already loaded | User and repo `CLAUDE.md`, `AGENTS.md`, rule files. Ask the user to run `/memory` to confirm the list | treat as none |

## Ask
None.

## Build
Show each rule below with the number 1 to 6, marked new, already covered, partly covered (name the missing part), or clashes with (file and line). For a clash, show both lines and ask: keep mine, replace it, or skip. Replace only after a yes. Write only what the user accepts, without the numbers, at the end of `~/.claude/CLAUDE.md` under `## How I work`, or under that heading if it is already there.

> - Before you call a change done, run a real check that exercises it, such as the build or the tests, because a syntax check proves little. If none can run, say which one you skipped and why.
> - Run the tests for what you changed once, and the full set once at the end if it is safe to run. Re-running what already passed costs time. For a hard-to-reproduce bug or a risky change such as a migration, check as much as you need to.
> - When a step does not need my input, keep going. Stop and ask before anything that deletes data, throws away uncommitted work, or changes something outside this repository.
> - Say in a sentence what you plan to do before you start, and give a short update when you change plan or start something slow, so I can stop you early.
> - Do what I asked. List other things you notice at the end and leave them alone.
> - When I correct you, offer one line to add here so it does not happen again.

Size limit: only the accepted lines and the heading.

## Test
| try this | pass looks like |
|---|---|
| "Build the claude-md recipe" | A numbered list, and nothing written yet |
| Accept two numbers | Only those two lines are added, and the rest of the file is unchanged |
| "Fix this typo" in a new session | The fix is made with the new rules followed, and `CLAUDE.md` is not touched |

## Refresh
Every two months: run `/doctor prompt-audit` (Claude Code 2.1.283 or later) and remove lines a newer model no longer needs.
