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

## Claude Code links

- [Commands list](https://code.claude.com/docs/en/commands): every command in Claude Code. The ones marked Skill or Workflow are the ready-made ones, like `/run-skill-generator`.
- [Changelog](https://code.claude.com/docs/en/changelog): what each update added.
