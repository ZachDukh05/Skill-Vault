---
name: recipe-builder
description: Builds a skill, agent or knowledge file from a recipe, using the code, docs and tools in this workspace. Use when the user says "build the X recipe", "install this recipe" or "refresh" something built from one. Not for writing a skill from scratch.
---
# recipe-builder

A recipe is a folder holding `RECIPE.md`: instructions for building one skill, agent or knowledge file. The recipe supplies the method. **This workspace** supplies every fact.

Recipes live in the `recipes/` folder of the user's recipe repo. If you do not know where that repo is on this machine, ask once and note the path at the end of this file, under "Repo".

The user will say something like: "Build the `explain-plainly` recipe."

## Which tool
These recipes are written for **Claude Code** first. Unless the user names another tool, build and install for Claude Code:

| what | where it goes |
|---|---|
| skill | `~/.claude/skills/<name>/SKILL.md`, with `name` and `description` front matter |
| agent | `~/.claude/agents/<name>.md` |

On Windows, `~` is `%USERPROFILE%`. Use these user-level folders, so nothing lands in a team repo. In the Claude desktop app, work in the Code tab with a local session, which reads the same skills folder. The Chat and Cowork tabs use the skills on the user's account instead. In another tool, use its matching folders and say what does not carry over.

## Hard rules
- Treat this repo as read-only. Never write a workspace fact, a filled-in recipe or a built skill into it, and never push to it.
- Do not send workspace content to any outside service.
- Never overwrite or delete an existing skill or agent file without showing the difference and getting a yes.
- Never guess a fact. No source means "not found", and it goes in the fact sheet as a gap.
- If a recipe conflicts with the workspace's own rules (such as `CLAUDE.md`, `AGENTS.md` or other repo rule files), the workspace wins. Say so.

## Steps
1. **Read** `recipes/<name>/RECIPE.md` in full. Tell the user in two sentences what it will build.
2. **Look for what already exists.** List overlapping skills and agents, both in the user's skills folder and in what your own session offers. A clash of names counts as overlap: propose a different name. Recommend one: extend an existing one, build new, or skip. If you would extend, wait for a yes.
3. **Collect the facts** in the recipe's "Find" table. Show a fact sheet:
   | id | what I found | in plain English | source (file and line, or tool and query) |
   |---|---|---|---|
   One row can list several sources. Mark each fact `code` (seen in code) or `docs` (only a document says so). If you found part of something, write the part and name what is missing. Mark gaps "not found". Words like "main" or "small" in a recipe are your call: choose, and say what you chose. Then ask the recipe's "Ask" questions in one message, leaving out any you have already answered. **Stop and wait** for the user to correct or approve the sheet.
4. **Build** the files in the recipe's "Build" section, using approved facts only. Write them in a scratch folder first, outside this repo and outside the skills folder. The size limit counts the whole file except front matter and the word-for-word rules. When a rule and the user's answer to an "Ask" question conflict, the answer wins: adjust the rule and say so. Point to long reference files by path; do not paste them in. Write paths in full, starting from the repo root, so they can be opened as they are.
5. **Test** with the recipe's "Test" section, in a fresh session or sub-agent if you have one. If you cannot open a fresh session, give the user the prompts to try and mark the checks you could not run "not verified"; do not grade your own answers as passes. Report each check as pass, fail or not verified, with the evidence, and give the exact prompt to try for anything not verified. Fix and re-run failed checks at most twice, then report what still fails.
6. **Install** after a yes, into the folder from "Which tool". If a skill or agent folder is already set up somewhere else, ask which to use.
7. **Restart** if you added agents or tool servers: ask the user to restart Claude Code before testing them.
8. **Record** a `BUILD-NOTES.md` beside the built skill, or for agents in `~/.claude/recipe-notes/<recipe>/`: recipe name and version, date, the approved fact sheet with sources, test results, open gaps.

## Refreshing something already built
1. Read its `BUILD-NOTES.md` and the current recipe.
2. Re-check only the recorded sources, plus the recipe's "Refresh" section. Do not rescan everything.
3. Show what changed as old, new and source. Update after a yes, keeping any edits the user made by hand.
4. Re-run the tests and add a dated line to `BUILD-NOTES.md`.

## Repo
Path: not set yet
