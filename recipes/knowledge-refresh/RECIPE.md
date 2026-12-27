---
name: knowledge-refresh
version: 4
builds: skill
summary: Lists merged pull requests, regenerates the code by script, and fixes only the knowledge pages they touched.
---
# knowledge-refresh

## Goal
Build a skill, suggested name `knowledge-refresh`, that brings a rewritten knowledge skill up to date every two weeks. It works on the output of the `knowledge-rewrite` recipe: cards tied to methods, a script and a config. It triggers on "refresh my knowledge skill", never on ordinary questions about the system. One script command does everything that needs no judgment: it updates the clean copies, lists merged pull requests with the cards each one touches, and regenerates code, chains and tables. Good means only stale cards are reread, and a run with no changes ends without rewriting anything.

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

> 1. Run `node SKILL_DIR/codemap.mjs update`. It uses no AI: it fast-forwards the marked clean copies (never a working copy or a feature branch), rebuilds `map/`, `map/deep/`, `chains/` and `code/`, writes `changes.md`, and runs `check` and `coverage`. If a repo says SYNC FAILED or SYNC SKIPPED, say which and why, and do not move the baseline in step 9.
> 2. Read `changes.md`: every merged pull request since the last finished refresh, the cards it touches and the changed files no card mentions.
> 3. Read `wrong-pages.md` and `known-gaps.txt` beside this file, if they exist. If `check` says all OK, `changes.md` touches no card and adds no entry point or behaviour, `coverage` lists nothing new and `wrong-pages.md` lists nothing, go to step 7.
> 4. For each card that `changes.md` or `check` names, read only that card, its `code/` file and the pull requests' diffs for it, and correct the prose. Then run `stamp <card>` and `embed`. Never stamp a card you have not re-read. Handle each `wrong-pages.md` line the same way and remove it; keep a line you cannot confirm and say so.
> 5. From the files no card mentions, pick those that change behaviour (a new field, rule, status, table, message or setting) and add them to the right card. This is how changes outside anchored methods get caught.
> 6. Add each new entry point to a card, or ask the user before ignoring it. Update the function table and glossary to match. Write what the user chose to leave out into `known-gaps.txt`.
> 7. If `extras.md` sits beside this file, follow it.
> 8. Do not edit the files in the knowledge skill's `rules/` folder unless the user asks.
> 9. Run `node SKILL_DIR/codemap.mjs prs done` only when every card above is fixed, so an unfinished run lists the same pull requests again. Report in five lines: pull requests read, what changed in the system, cards updated, anything left.

Create `known-gaps.txt` beside `SKILL.md` from the known gaps listed in the knowledge skill and the entry points `coverage` lists now, after showing the user the list.

If F3 exists, copy the approved steps into `extras.md` beside `SKILL.md`, word for word apart from file paths, and point out any step that expects the old file layout. Say that this skill replaces the older one, and archive it only after a yes. Then offer to add this rule to the user-level `~/.claude/CLAUDE.md`, showing it first and writing it only after a yes, with the real full path for `REFRESH_DIR`:

> When a knowledge card turns out to be wrong, add one line to `REFRESH_DIR/wrong-pages.md`: date, card, what it said, what is true, and the file that shows it. Do not edit the card yourself.

Offer to schedule `codemap.mjs update` every two weeks (on Windows, a scheduled task), and create the schedule only after a yes.

Size limit: 300 words for `SKILL.md`, not counting the quoted procedure.

## Test
| try this | pass looks like |
|---|---|
| "Refresh my knowledge skill" right after a rewrite | All OK, no card edited |
| Merge a scratch pull request that changes one anchored file, then refresh | `changes.md` lists it under the right card |
| Stop a refresh halfway, then run it again | The same pull requests are listed again |
| On a scratch copy of the repos and the skill, change one anchored method, then refresh | Only that card is reread and corrected |
| Add a line to `wrong-pages.md` about one card, with no code change, then refresh | That card is checked and fixed, and the line is removed |
| "How does this feature work?" | `knowledge-refresh` does not trigger |

## Refresh
When the knowledge skill's folders move, the script changes, or the user adds a step. Re-check F1 and F3.
