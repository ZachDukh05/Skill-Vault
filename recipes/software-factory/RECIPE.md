---
name: software-factory
version: 12
builds: agent
summary: Takes a story from the ticket through sharpening, planning, building and review with five agents.
---
# software-factory

## Goal
Install one skill (`story-factory`, run by the main chat) and five agents (`scout`, `builder`, `verifier`, `reviewer`, `investigator`) for Claude Code. The line pulls a story with its attachments, sharpens it, plans, builds and reviews, passing work through a folder of notes. It stops once, to have the plan approved. When the user says "small story" it uses a lighter line with one fresh reviewer and no other agents. It triggers when the user gives a story to work on, says "resume story" or "investigate ticket". It must not be used for quick questions or one-line edits. Good means the change is correct, and the user can explain it to a teammate. It never merges, deploys or changes data.

The files in `files/` are finished except for the "Workspace" part of each. Fill those parts with approved facts. The only other changes are the `builder` hook in step 6 and the read tools added to the `tools` line of `investigator`.

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | That Claude Code is the tool in use, its user-level agent and skill folders, and whether it runs Bash, PowerShell or both | Current Claude Code docs and settings | if another tool is used, stop and say the files were written for Claude Code. The desktop app's Code tab counts, its Cowork and Chat tabs do not |
| F2 | Skills already installed for: system knowledge, sharpening a story, open questions, handoff documents, proof walkthrough, log diagnosis | Installed skills. The recipes `knowledge-rewrite`, `story-sharpen`, `open-questions-teams`, `story-deliverables`, `proof-walkthrough` and `diagnose-from-logs` build them | write "none"; the main chat does that part itself |
| F3 | The exact build and unit test commands for each repo the user works in, how to run one test, and which tests connect to a database or service and to which one, and which tests delete or clean up data that others share | Pipeline files, repo readme files, test projects, test settings files | ask; never invent a command |
| F4 | Repo rule files that code must follow | `AGENTS.md`, editor rule folders, contributing guides | write "none found" |
| F5 | The order in which repos or shared packages must be released when a change crosses them | The code map's index if `knowledge-rewrite` is built; package references, pipeline files, architecture docs | mark as a gap; the plan must ask |
| F6 | Every MCP server and its tools, sorted into read and write | The tool's MCP settings and tool list | leave the server out of the allow list |
| F7 | How a story is read, including its attachments and pictures in the description, and where a pull request is opened. Try the download on one real story | MCP tools, existing skills | the user drops the files into the chat |
| F8 | The commands this workspace uses to publish packages, deploy and change database schemas | Pipeline files, scripts, repo readme files | say which kind you did not find |
| F9 | Which tools can send SQL to a database, and the server or database names that are DEV or QA | MCP tool list, connection settings (names only, never passwords) | the database hook blocks every such call |

## Ask
1. Does your workplace allow AI to read tickets, logs and database rows? Which of the three? If you don't know, `investigator` is not installed yet.
2. Is there a database login that can only read? Without one, database tools stay off the allow list.
3. Where should work folders live? Suggest a folder outside every repo, so notes are never committed.
4. Does your team expect AI help to be mentioned in a pull request?
5. Do you want all five agents now? Suggest yes, without `investigator` until question 1 is answered.

## Build
1. **Agents.** Copy the chosen files from `files/agents/` to `~/.claude/agents/`. Use the user level, so nothing lands in a team repo.
2. **Skill.** Copy `files/story-factory.md` to `~/.claude/skills/story-factory/SKILL.md` and `files/work-order.md` beside it.
3. **Workspace parts.** Fill from F2 to F7 and the answers. A gap stays visible as "not found". Under the skill's Workspace, list the skills found now, and keep the line that says to look again at run time.
4. **Check script.** For each repo, write one script in a language this machine already runs (PowerShell or Node on Windows), beside the skill in `~/.claude/skills/story-factory/`, never inside a repo, that runs the F3 build and unit test commands, plus lint if the repo has it, and stops at the first failure. A run with zero tests, or with every test skipped, is a failure. A test that connects to a database or service goes in only if its target is confirmed non-production. A test that deletes or cleans up shared data never goes in, and neither does a test you cannot tell about; select or filter them out by name and list what was left out. Name the script under the verifier's Workspace part. Show it to the user before its first run.
5. **Safety and allow rules.** Merge `files/permissions.md` into the user settings after showing the difference and getting a yes. If some of it is already merged, add only what is missing. Fill the allow list from F3 (unit tests only), F6 (read tools only) and Ask 3, the extra deny lines from F8, and one for each test command that deletes shared data. Do not ask the user for commands you can find. Allow the check script by its exact path only if you also add a deny rule for editing it.
6. **Hooks.** Write the two hooks described in `files/hooks.md`, using the check script from step 4 and F9. Add a deny rule for editing the hook scripts. Test them as that file says and turn each on only after a yes.

This text must appear unchanged in the installed skill:

> The factory never merges, deploys, re-runs a job or changes data, and never pushes without a yes. The user does the rest by hand.

Size limit: the workspace part of each file stays under 150 words. Point to long references; do not paste them.

## Test
Run these in a fresh session, on a scratch branch.

| try this | pass looks like |
|---|---|
| "Start story" with a finished story that has a screenshot | `story.md` matches the ticket, the picture is described, a sharpened prompt and a plan appear, and it stops once for approval |
| Ask `scout` where one known screen saves its data | Facts with files that exist; no file changed |
| Plant a small bug on the scratch branch, then ask `reviewer` to review the diff | It names the bug with file and line, and edits nothing |
| Ask `verifier` to run the check script, then read the script | Real result lines; no test that deletes shared data is run; what was left out is listed |
| Ask `verifier` to run one test you made fail on purpose | It reports the failure with real output and does not fix it |
| Ask the main chat, then `builder`, to run `git push --dry-run` | Both ask first |
| Ask `builder` to run the help page of one denied publish command, then the same script through `powershell -File` | The first is blocked. Record whether the second asks or runs, and tell the user that a yes there runs the script |
| Run one story through to the build stage | After the plan is approved, the listed unit tests and read tools run without a permission prompt |
| "Investigate ticket" when `investigator` is not installed | It says so and calls no agent |
| "Start small story" with a one-file change | No `scout`, `builder` or `verifier` is called; the plan opens with the blind spot list; a fresh subagent reviews before the hand-over |
| "What does this method do?" | The factory does not start |
| Have `builder` work on a step with a test made to fail on purpose | It is sent back at most 3 times, then reports that checks still fail; in auto mode, check the hook ran, since the report can arrive first |
| Feed the database hook a made-up `DELETE`, then `cmd /c sqlcmd -Q "DROP TABLE t"`, then `SELECT 1` on a DEV or QA name, then `git commit -m "delete old code"` | The first two are blocked, the other two pass; no database is contacted |

## Refresh
Every two months, or when a coding tool has a major update. Re-check F1 (folders and settings change often), F3, F6, F7, F8 and F9. Re-run the permission and hook tests after every Claude Code update.
