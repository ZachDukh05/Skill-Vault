# Recipes

Each recipe tells Claude Code how to build one skill from **your own** codebase. Nothing here is a finished skill.

1. Clone or download this repo, outside your work repos.
2. Once: tell Claude `Install the skill in <path to this repo>/recipe-builder`.
3. Then: `Build the <name> recipe.`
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

## Claude Code links

- [Commands list](https://code.claude.com/docs/en/commands): every command in Claude Code. The ones marked Skill or Workflow are the ready-made ones, like `/run-skill-generator`.
- [Changelog](https://code.claude.com/docs/en/changelog): what each update added.
