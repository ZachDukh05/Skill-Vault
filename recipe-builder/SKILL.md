---
name: recipe-builder
description: Builds a skill, agent or knowledge file from a recipe, using the code, docs and tools in this workspace. Use when the user says "build the X recipe", "install this recipe", "refresh" something built from one, or "update my skills" to compare everything installed with the recipe repo. Not for writing a skill from scratch.
---
# recipe-builder

A recipe is a folder holding `RECIPE.md`: instructions for building one skill, agent or knowledge file. The recipe supplies the method. **This workspace** supplies every fact.

Recipes live in the `recipes/` folder of the user's recipe repo. If you do not know where that repo is on this machine, ask once and note the path at the end of your installed copy of this file (`~/.claude/skills/recipe-builder/SKILL.md`), under "Repo". Install that copy first if there is none, and never edit the one in the repo.

The user will say something like: "Build the `explain-plainly` recipe."

## Which tool
These recipes are written for **Claude Code** first. Unless the user names another tool, build and install for Claude Code:

| what | where it goes |
|---|---|
| skill | `~/.claude/skills/<name>/SKILL.md`, with `name` and `description` front matter |
| agent | `~/.claude/agents/<name>.md` |
| knowledge | lines added to an existing file the recipe names, such as `~/.claude/CLAUDE.md`. Back it up and show the difference first |

On Windows, `~` is `%USERPROFILE%`. Use these user-level folders, so nothing lands in a team repo. In the Claude desktop app, work in the Code tab with a local session, which reads the same skills folder. The Chat and Cowork tabs use the skills on the user's account instead. In another tool, use its matching folders and say what does not carry over.

## Hard rules
- Treat this repo as read-only, apart from pulling the newest version. Never write a workspace fact, a filled-in recipe or a built skill into it, and never push to it.
- Do not send workspace content to any outside service.
- Never overwrite or delete an existing skill or agent file without showing the difference and getting a yes.
- Never guess a fact. No source means "not found", and it goes in the fact sheet as a gap.
- If a recipe conflicts with the workspace's own rules (such as `CLAUDE.md`, `AGENTS.md` or other repo rule files), the workspace wins. Say so.

## Steps
1. **Read** `recipes/<name>/RECIPE.md` in full. Tell the user in two sentences what it will build.
2. **Look for what already exists.** List overlapping skills and agents, in the user's skills folder, in each repo's `.claude/skills` and in what your own session offers. A personal skill hides a project skill of the same name. A clash of names counts as overlap: propose a different name, and use it for the folder too, even where the recipe names one. If the other one is an account or plugin skill, use `<project>-<name>` and say which to turn off if both would trigger on the same words. Recommend one: extend an existing one, build new, or skip. If you would extend, wait for a yes.
3. **Collect the facts** in the recipe's "Find" table. Show a fact sheet:
   | id | what I found | in plain English | source (file and line, or tool and query) |
   |---|---|---|---|
   One row can list several sources. Mark each fact `code` (seen in code) or `docs` (only a document says so). If you found part of something, write the part and name what is missing. Mark gaps "not found". Words like "main" or "small" in a recipe are your call: choose, and say what you chose. Then ask the recipe's "Ask" questions in one message, leaving out any you have already answered. **Stop and wait** for the user to correct or approve the sheet.
4. **Build** the files in the recipe's "Build" section, using approved facts only. Write them in a scratch folder first, outside this repo and outside the skills folder. The size limit counts the whole file except front matter and the word-for-word rules. When a rule and the user's answer to an "Ask" question conflict, the answer wins: adjust the rule and say so. Point to long reference files by path; do not paste them in. Write paths in full, starting from the repo root, so they can be opened as they are.
5. **Test** with the recipe's "Test" section, in a fresh session or sub-agent if you have one. If you cannot open a fresh session, give the user the prompts to try and mark the checks you could not run "not verified"; do not grade your own answers as passes. Report each check as pass, fail or not verified, with the evidence, and give the exact prompt to try for anything not verified. Fix and re-run failed checks at most twice, then report what still fails. A check that needs the skill to trigger runs after step 6, in a fresh session.
6. **Install** after a yes, into the folder from "Which tool". If a skill or agent folder is already set up somewhere else, ask which to use. Then, for a new or changed skill, run the skill check: `claude plugin validate <the skills folder>` (Claude Code 2.1.233 or later) catches a header that does not parse, and no other personal or project skill may share its name. If the command is not there, write "not verified".
7. **Restart** if you added agents or tool servers: ask the user to restart Claude Code before testing them.
8. **Record** in `~/.claude/recipe-notes/<recipe>/`:
   - `BUILD-NOTES.md`: recipe name and version, date, the repo commit (`git rev-parse --short HEAD`, or "not a clone"), the full path of every file you wrote or edited, the approved fact sheet with sources, test results, open gaps.
   - `installed/`: a copy of each of those files exactly as installed, so later hand edits can be told apart.

## One yes
Use this when the user asks in one message to install this skill and build a recipe, or when the recipe's "Find" and "Ask" say there is nothing at build time.

1. Run steps 1 and 2.
2. Write the files in `~/.claude/recipe-notes/<recipe>/scratch/`. Cloning the repo is not installing, so do it without asking when told to. Show each file (this skill too, if it is not installed yet), where it goes, and any clash.
3. Ask once: "Install?" That one yes covers everything shown. There is no separate fact sheet.
4. Install, run the skill check from step 6 of "Steps", and record. This skill needs no record of its own beyond its "Repo" path. A skill that only overlaps in part is not a name clash: keep the name and say so. Checks that need a real task are "not verified"; give the one prompt to try first.
5. If a new skill does not show up, ask the user to type `/reload-skills` or start a new session.

## What to build next
For "what should I build next?": read `~/.claude/recipe-notes/`, take the repo README's build order, and name the first recipe not yet built whose needs this machine can meet. Give one line on why and one on what it needs. Build it only after a yes.

## Refreshing something already built
A refresh is for when **the workspace** changed. When **the recipe** changed, use "Updating everything".

1. Read its `BUILD-NOTES.md` (in `~/.claude/recipe-notes/<recipe>/`, or beside an older build) and the current recipe.
2. Re-check only the recorded sources, plus the recipe's "Refresh" section. Do not rescan everything.
3. Show what changed as old, new and source. Update after a yes, keeping any edits the user made by hand.
4. Re-run the tests, add a dated line to `BUILD-NOTES.md` and renew the copies in `installed/`.

## Updating everything
For "update my skills" or "what is out of date". Nothing changes until the user has seen the list and picked.

1. **Get the newest repo.** If it is a clone, run `git pull --ff-only`. If that fails or it is a downloaded folder, say so and ask for a fresh download before going on.
2. **Update this skill first.** Compare the installed `recipe-builder/SKILL.md` with the repo's, ignoring the "Repo" section. If they differ, show the difference, and after a yes replace it, keeping the "Repo" path. Then read the new file and follow it from here.
3. **Find what is installed.** Read every `BUILD-NOTES.md` under `~/.claude/recipe-notes/` and `~/.claude/skills/`. List the skills and agents that have none. If one looks like it came from a recipe, ask; never assume.
4. **Compare** each recipe's version in the notes with `recipes/<name>/RECIPE.md`, and each file copied from a recipe folder (scripts, agent files) with the repo's copy. Show one table:
   | recipe | installed | repo | what changed, in plain English | your hand edits | suggestion |
   |---|---|---|---|---|---|
   With no `installed/` copy, hand edits cannot be told apart: write "unknown" and treat every difference as possibly theirs. The status is one of: up to date, out of date, not built yet, or no longer in the repo. Below it, list the skills and agents that did not come from this repo. Say what changed from the recipes themselves: `git diff <noted commit> HEAD -- recipes/<name>` when there is a commit, otherwise compare the recipe with the installed files. **Stop and wait** for the user to pick.
5. **Apply** each pick, one at a time:
   - Change only what the recipe change calls for. Keep the filled-in facts, the "Workspace" parts and the user's hand edits. Never rebuild from scratch, and never replace an existing skill that a recipe only added to.
   - Collect facts or ask questions only for items that are new or changed.
   - For a new or changed script, say what it now does before copying it.
   - Where a hand edit and the new recipe disagree, show both and ask.
   - Show the difference, get a yes, then copy the old files to `~/.claude/recipe-notes/<recipe>/backup-<date>/` before writing.
   - Run the recipe's tests and the skill check from step 6 of "Steps", then update `BUILD-NOTES.md` and `installed/`.
6. A recipe not built yet is built only if picked, using "Steps". Never delete something because its recipe left the repo; say so and leave it.
7. Finish with what was updated, what was skipped and what still fails, and say whether a restart is needed.

## Repo
Path: not set yet
