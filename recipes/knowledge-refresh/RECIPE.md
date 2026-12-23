---
name: knowledge-refresh
version: 3
builds: skill
summary: Keeps a rewritten knowledge skill true: finds what changed in the code and fixes only those pages.
---
# knowledge-refresh

## Goal
Build a skill, suggested name `knowledge-refresh`, that brings a rewritten knowledge skill up to date every two weeks. It works on the output of the `knowledge-rewrite` recipe: cards tied to methods, a script and a config. It triggers on "refresh my knowledge skill", never on ordinary questions about the system. Good means only stale cards are reread, and a run with no changes ends without rewriting anything.

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | The rewritten knowledge skill: its folder, `codemap.mjs`, `codemap.config.json`, `cards/` and `map/` | Skill folders for Claude Code (`~/.claude/skills`, `.claude/skills`) | stop: build and run `knowledge-rewrite` first |
| F2 | The clean repo copies the script reads | `codemap.config.json` | ask where to clone them |
| F3 | An older skill or prompt that refreshed the knowledge skill, and what it looks at beyond code, such as tickets, pull requests, planned work or related skills | Skill folders for Claude Code and for other agents used before, and the backup of the knowledge skill | none |

## Ask
1. Do you still want each F3 step? List them.

## Build
One `SKILL.md` in `~/.claude/skills/knowledge-refresh/`, with front matter (`name`, and a `description` with the trigger phrase), the facts F1 to F3 with their sources, then this procedure word for word, with `SKILL_DIR` as the knowledge skill's real full path:

> 1. Note the commits in `SKILL_DIR/map/index.md`. Fast-forward the clean copies. Never refresh from a working copy or a feature branch.
> 2. Run `node SKILL_DIR/codemap.mjs scan`, then `check`, then `coverage`. These use no AI.
> 3. Read `wrong-pages.md` and `known-gaps.txt` beside this file, if they exist. If `check` says all OK, `coverage` lists nothing that is not already in `known-gaps.txt`, and `wrong-pages.md` lists nothing, go to step 7.
> 4. For each CHANGED, MOVED or MISSING line, read the difference since the noted commit and correct that card only. Then run `node SKILL_DIR/codemap.mjs stamp <card>`. Never stamp a card you have not re-read.
>    For each line in `wrong-pages.md`, check that card against the code, correct it, stamp it and remove the line. A line you cannot confirm stays, and you say so.
> 5. Read the other changes in those cards' folders since the noted commit: `check` sees only anchored methods.
> 6. Add each new entry point to a card, or ask the user before ignoring it. Update the function table, and the glossary if there is one, to match. Write what the user chose to leave out, and the known gaps, into `known-gaps.txt` beside this file.
> 7. If `extras.md` sits beside this file, follow it.
> 8. Do not edit the files in the knowledge skill's `rules/` folder unless the user asks.
> 9. Report in five lines what changed in the system and which cards moved. Do not keep a log in the knowledge skill.

Create `known-gaps.txt` beside `SKILL.md` from the known gaps listed in the knowledge skill and the entry points `coverage` lists now, after showing the user the list.

If F3 exists, copy the approved steps into `extras.md` beside `SKILL.md`, word for word apart from file paths, and point out any step that expects the old file layout. Say that this skill replaces the older one, and archive it only after a yes. Then offer to add this rule to the user-level `~/.claude/CLAUDE.md`, showing it first and writing it only after a yes, with the real full path for `REFRESH_DIR`:

> When a knowledge card turns out to be wrong, add one line to `REFRESH_DIR/wrong-pages.md`: date, card, what it said, what is true, and the file that shows it. Do not edit the card yourself.

Offer to schedule the script's three commands every two weeks, and create the schedule only after a yes.

Size limit: 300 words for `SKILL.md`, not counting the quoted procedure.

## Test
| try this | pass looks like |
|---|---|
| "Refresh my knowledge skill" right after a rewrite | All OK, no card edited |
| On a scratch copy of the repos and the skill, change one anchored method, then refresh | Only that card is reread and corrected |
| Add a line to `wrong-pages.md` about one card, with no code change, then refresh | That card is checked and fixed, and the line is removed |
| "How does this feature work?" | `knowledge-refresh` does not trigger |

## Refresh
When the knowledge skill's folders move, the script changes, or the user adds a step. Re-check F1 and F3.
