---
name: path-rules
version: 2
builds: skill
summary: Writes rule files that load only when Claude works on matching files, from your team's own rules.
---
# path-rules

## Goal
Build a skill that turns the rules a team already has into small files in `.claude/rules/`, each with a `paths` list, so SQL rules load only for SQL files and each project's rules only for its own code. It triggers on "set up path rules" or "update my rules". It must not invent rules or change a team's existing rule files. Good means each file is short, true, and seen to load for the right files.

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | The rules already written down | `CLAUDE.md`, `AGENTS.md`, Cursor and Copilot rule files, contributing guides | stop and say there is nothing to split |
| F2 | The real folders and file types each rule is about | The repo tree | ask |
| F3 | How this version of Claude Code loads rules with `paths`, and how to see what is loaded | Current official memory docs, `/memory`, `/context` | stop |
| F4 | Whether rules may be committed to the repo or must stay personal | Team practice | personal: put them in the repo's `.claude/rules/` (the one exception to user-level folders) and list each file in `.git/info/exclude` |

## Ask
1. Which repo first?
2. May these files be committed for the team, or are they only yours?

## Build
The skill must:
- first say whether it is worth doing: if every source rule is already loaded in every session (a root `CLAUDE.md`, or `AGENTS.md` where no `CLAUDE.md` exists), path rules that only point to it save nothing, so recommend skipping;
- propose the split as a table (rule, source file, paths) and write nothing before a yes;
- copy no rule it cannot point to a source for;
- where a tool already reads the source file, point to it instead of making a second copy that will drift, and say when a copy is unavoidable;
- write patterns that match the folders as they really sit, including ones deeper than the top;
- after writing, open one matching and one non-matching file and report which rules loaded. A rule loads when Claude reads, writes or edits a matching file, or views one with a command such as `cat`. A change made by a command such as `sed -i` does not load it.

> A rule guides Claude. It does not block anything.

Size limit: 400 words for the skill, 150 for each rule file.

## Test
| try this | pass looks like |
|---|---|
| "Set up path rules" | A table with a source for every rule, or a recommendation to skip with the reason, and nothing written yet |
| In a new session, read a file that matches one rule, then one that does not | That rule loads for the first only. If you cannot see what loaded, mark it not verified |
| "What does this method do?" | The skill does not start |

## Refresh
When a source rule file changes, and every two months. Re-check F1, F2 and F3.
