# Recipes

Each recipe tells Claude Code how to build one skill, or add a few rules, from **your own** codebase. Nothing here is a finished skill.

1. Clone or download this repo, outside your work repos.
2. Once: tell Claude `Install the skill in <path to this repo>/recipe-builder`.
3. Then: `Build the <name> recipe.` Go in the [build order](#build-order) below.
4. Later: `Update my skills.` It gets the newest recipes, shows what is out of date and updates what you pick.

| Recipe | Builds | What it does |
|---|---|---|
| [connect-tools](recipes/connect-tools/RECIPE.md) | knowledge | Connects your work systems to Claude Code through tool servers, read-only wherever possible. |
| [story-sharpen](recipes/story-sharpen/RECIPE.md) | skill | Turns a whole story, attachments included, into a senior developer's prompt, originals kept. |
| [open-questions-teams](recipes/open-questions-teams/RECIPE.md) | skill | Sorts a plan's open questions by who can answer them and drafts chat messages in your voice. |
| [diagnose-from-logs](recipes/diagnose-from-logs/RECIPE.md) | skill | Read-only diagnosis of why something failed or was slow, from your log search tool. |
| [explain-plainly](recipes/explain-plainly/RECIPE.md) | skill | Explains this workspace's code and business process to a learner, plain English first. |
| [story-deliverables](recipes/story-deliverables/RECIPE.md) | skill | Three matching outputs per story: a plan, a PDF for reviewers and a private PDF for the author. |
| [knowledge-rewrite](recipes/knowledge-rewrite/RECIPE.md) | skill | A skill that rewrites your existing knowledge skill from live code, keeping its name and a backup. |
| [knowledge-refresh](recipes/knowledge-refresh/RECIPE.md) | skill | Keeps a rewritten knowledge skill true: finds what changed in the code and fixes only those pages. |
| [software-factory](recipes/software-factory/RECIPE.md) | agent | Takes a story from the ticket through sharpening, planning, building and review with five agents. |
| [proof-walkthrough](recipes/proof-walkthrough/RECIPE.md) | skill | Tests a change in the running app and writes a PDF that explains every click, input and output. |
| [obsidian-vault](recipes/obsidian-vault/RECIPE.md) | skill | Sets up an Obsidian vault of your own notes, fills it, keeps it current and looks things up in it cheaply. |
| [path-rules](recipes/path-rules/RECIPE.md) | skill | Writes rule files that load only when Claude works on matching files, from your team's own rules. |
| [mistakes-to-rules](recipes/mistakes-to-rules/RECIPE.md) | skill | Turns repeat or costly review comments into rules you accept one at a time. |
| [claude-md](recipes/claude-md/RECIPE.md) | knowledge | Adds a few working rules to your own CLAUDE.md, each one shown to you before it is written. |
| [repo-setup](recipes/repo-setup/RECIPE.md) | skill | Checks a repo's Claude Code setup and fixes the riskiest gaps, so long tasks can be trusted. |
| [story](recipes/story/RECIPE.md) | skill | Paste a story: one plan to approve, then a checked, freshly reviewed change you can explain. |

## Build order

**Start here:** `story` takes one pasted story to a pull request explanation and needs no other recipe. Add the ones below when you want more.

Build one at a time and check it works before the next. Later ones use what earlier ones made.

1. `connect-tools`: lets Claude read your tickets, logs and browser, which later skills use.
2. `knowledge-rewrite`: build it, then run it to the end. Most later skills read the knowledge skill it rewrites.
3. `knowledge-refresh`: needs that rewritten knowledge skill.
4. `obsidian-vault`: fills your notes from the same knowledge skill.
5. `explain-plainly`: explains better once there is accurate knowledge to point to.
6. `story-sharpen`: the first step of a story, using the knowledge skill and your ticket tool.
7. `story-deliverables`: the plan and PDFs, using the same knowledge skill.
8. `open-questions-teams`: reads the open items in your plans, so plans come first.
9. `proof-walkthrough`: tests the finished change in the running app.
10. `diagnose-from-logs`: needs your log tool. Build it any time after step 1.
11. `software-factory`: after the story skills, because it calls them and can use the log one.
12. `path-rules`: splits the rules you already have, so each loads only where it applies. Any time after step 1.
13. `mistakes-to-rules`: adds rules from review comments into the places `path-rules` set up.
14. `claude-md`: a few working rules for your own `CLAUDE.md`. Any time.
15. `repo-setup`: checks one repo's setup and fixes the riskiest gaps. Best after `software-factory`, whose check script it reuses.

## Claude Code links

- [Commands list](https://code.claude.com/docs/en/commands): every command in Claude Code. The ones marked Skill or Workflow are the ready-made ones, like `/run-skill-generator`.
- [Changelog](https://code.claude.com/docs/en/changelog): what each update added.
