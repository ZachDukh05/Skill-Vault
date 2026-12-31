# Recipes

Each recipe tells Claude Code how to build one skill, or add a few rules, from **your own** codebase. Nothing here is a finished skill.

## Set up

Paste this into Claude Code, with this page's address filled in. It asks you once before it installs anything.

```
Clone <address of this page> into a folder called Skill-Vault in my home folder. Then install the skill in its recipe-builder folder and build the story recipe. Show me what you will write and ask me once.
```

Then, for real work: `Do this story: <paste the story>`

Later, when you want more: `What should I build next?` or `Update my skills.`

No git access? Download the repo as a ZIP, unzip it outside your work repos, and use its folder path in place of the address.

| Recipe | Builds | What it does |
|---|---|---|
| [story](recipes/story/RECIPE.md) | skill | Paste a story: approve one plan, get a checked, reviewed change you can explain, plus its PR description. |
| [do-story](recipes/do-story/RECIPE.md) | skill | Type a story number once: it reads the ticket, checks for reuse, asks one approval, builds and reviews. |
| [connect-tools](recipes/connect-tools/RECIPE.md) | knowledge | Connects your work systems to Claude Code through tool servers, read-only wherever possible. |
| [story-sharpen](recipes/story-sharpen/RECIPE.md) | skill | Turns a whole story, attachments included, into a senior developer's prompt, originals kept. |
| [open-questions-teams](recipes/open-questions-teams/RECIPE.md) | skill | Sorts a plan's open questions by who can answer them and drafts chat messages in your voice. |
| [diagnose-from-logs](recipes/diagnose-from-logs/RECIPE.md) | skill | Read-only diagnosis of why something failed or was slow, from logs, job and queue records and pod events. |
| [explain-plainly](recipes/explain-plainly/RECIPE.md) | skill | Explains this workspace's code and business process to a learner, plain English first. |
| [story-deliverables](recipes/story-deliverables/RECIPE.md) | skill | Three matching outputs per story: a plan, a PDF for reviewers and a private PDF for the author. |
| [knowledge-rewrite](recipes/knowledge-rewrite/RECIPE.md) | skill | Rewrites your knowledge skill around real code: excerpts and call chains generated from your repos. |
| [knowledge-refresh](recipes/knowledge-refresh/RECIPE.md) | skill | Lists merged pull requests, regenerates the code by script, and fixes only the knowledge pages they touched. |
| [software-factory](recipes/software-factory/RECIPE.md) | agent | Takes a story from the ticket through sharpening, planning, building and review with five agents. |
| [proof-walkthrough](recipes/proof-walkthrough/RECIPE.md) | skill | Tests a change in the running app and writes a PDF that explains every click, input and output. |
| [obsidian-vault](recipes/obsidian-vault/RECIPE.md) | skill | A second brain in Obsidian: capture notes, recall what you know, quiz yourself, look things up cheaply. |
| [path-rules](recipes/path-rules/RECIPE.md) | skill | Writes rule files that load only when Claude works on matching files, from your team's own rules. |
| [mistakes-to-rules](recipes/mistakes-to-rules/RECIPE.md) | skill | Turns each review comment into a check that runs before every change is called done. |
| [design-principles](recipes/design-principles/RECIPE.md) | skill | Writes down the few design choices a repo's code already makes, with proof, and checks plans against them. |
| [my-calls](recipes/my-calls/RECIPE.md) | skill | Logs the choices you make, learns from each correction, and takes over the kinds it keeps getting right. |
| [claude-md](recipes/claude-md/RECIPE.md) | knowledge | Adds a few working rules to your own CLAUDE.md, each one shown to you before it is written. |
| [repo-setup](recipes/repo-setup/RECIPE.md) | skill | Checks a repo's Claude Code setup and fixes the riskiest gaps, so long tasks can be trusted. |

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
13. `mistakes-to-rules`: turns each review comment into a check that runs before a change is called done.
14. `claude-md`: a few working rules for your own `CLAUDE.md`. Any time.
15. `repo-setup`: checks one repo's setup and fixes the riskiest gaps. Best after `software-factory`, whose check script it reuses.
16. `design-principles`: writes down how a repo's code is meant to be designed, with proof. Any time.
17. `my-calls`: logs your work choices and learns from each correction. It can keep them in the `obsidian-vault` vault. Any time.

Have a ticket tool and a knowledge skill already? `do-story` runs a whole story from its number, and can be built at any time.

## Check that everything is done

Paste this into a new Claude Code session. It only checks and reports.

```
Audit whether my setup from this recipe repo is finished. Change nothing: no edits, installs, builds or commits. Don't trust earlier summaries. Open the files and show proof (path, date or command output). If you can't confirm something, write "not verified".

PART 1: RECIPES
1. Find my clone of the recipe repo. Run git fetch and say if it is behind origin/main. Don't pull.
2. For every folder in recipes/, read RECIPE.md, then check that what its "Build" section makes really exists: skills in ~/.claude/skills, agents in ~/.claude/agents, lines in ~/.claude/CLAUDE.md, plus any scripts, hooks or settings. Some recipes build agents or CLAUDE.md lines, not a skill.
3. Compare with ~/.claude/recipe-notes/<recipe>/BUILD-NOTES.md: version, test results, open gaps.
4. Some built skills must also be RUN to do their job (knowledge-rewrite, knowledge-refresh, obsidian-vault, repo-setup, path-rules, design-principles). Say separately whether each was built and whether it was run, with the output files as proof.
5. Read my CLAUDE.md for recipes to skip and skills to leave alone. Count those recipes as skipped on purpose. Confirm those skills still exist, and list any file in them changed in the last 7 days.

PART 2: KNOWLEDGE SKILL REWRITE
Building the knowledge-rewrite skill is not the same as rewriting my knowledge skill. Find which skill it was built to rewrite (its facts name it; if not, ask me). Read recipes/knowledge-rewrite/RECIPE.md and check each step on that skill's real folder. If there are copies in ~/.agents/skills and ~/.claude/skills, check both and say which one Claude Code loads.
1. Backup: in ~/.claude/skill-backups/, with its file count.
2. Script: codemap.mjs and codemap.config.json are inside the knowledge skill. List every repo in the config and any repo of the system that is missing.
3. Clean copies: each repo path exists, is separate from my working copy, and has .git/codemap-mirror.
4. Code inserted: count the files in cards/, map/, chains/ and code/. Open 3 files in code/ and compare them with the real source.
5. Cards: list the business functions with a card and those without. Say if only the two pilot cards were done.
6. Old content: working rules moved to rules/, REWRITE-LEDGER.md has no unfinished line, and the new version is live, not still in a draft folder.
7. Run only these two commands and show the totals: node <knowledge skill folder>/codemap.mjs check, then node <knowledge skill folder>/codemap.mjs coverage. Don't run update, sync, stamp, embed or prs, because they change files.
8. Merged pull request tracking: changes.md exists with its date, and say whether "prs done" was ever run to set the starting point.
9. knowledge-refresh: installed, points at the right folder, and whether the two-week schedule exists. The schedule is optional.

REPORT
Start with one plain sentence: is everything done, yes or no? Then two tables, one per part: item | DONE, PARTLY, NOT DONE or NOT VERIFIED | proof | what's left. Then a numbered to-do list in the order to do it, saying which steps need me. Stop there and ask which ones to do.
```

## Claude Code links

- [Commands list](https://code.claude.com/docs/en/commands): every command in Claude Code. The ones marked Skill or Workflow are the ready-made ones, like `/run-skill-generator`.
- [Changelog](https://code.claude.com/docs/en/changelog): what each update added.
