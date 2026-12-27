---
name: path-rules
version: 3
builds: skill
summary: Writes rule files that load only when Claude works on matching files, from your team's own rules.
---
# path-rules

## Goal
Build a skill that turns the rules a team already has into small files in `.claude/rules/`, each with a `paths` list, so SQL rules load only for SQL files and each project's rules only for its own code. It triggers on "set up path rules" or "update my rules". It must not invent rules or change a team's existing rule files. Good means each file is short, true, and seen to load for the right files.

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | The rules already written down | `CLAUDE.md`, `.claude/CLAUDE.md`, the personal local-only `CLAUDE` file, `AGENTS.md` (also in subfolders), their `@` imports, existing `.claude/rules/`, Cursor and Copilot rule files, contributing guides | stop and say there is nothing to split |
| F2 | The real folders and file types each rule is about | The repo tree | ask |
| F3 | How this version of Claude Code loads `paths` rules, nested files and `AGENTS.md`, and how to see what is loaded | Current official memory docs, `/memory`, `/context all`, the `InstructionsLoaded` hook | stop |
| F4 | Whether rules may be committed to the repo or must stay personal | Team practice | personal: put them in the repo's `.claude/rules/` (the one exception to user-level folders) and list each file in `.git/info/exclude` |

## Ask
1. Which repo first?
2. May these files be committed for the team, or are they only yours?

## Build
The skill must:
- first say whether it is worth doing: if every source rule already loads in every session (root `CLAUDE.md`, its `@` imports, or an `AGENTS.md` Claude reads), path rules that only point to it save nothing, so recommend skipping;
- pick the lightest home for each rule: needed everywhere, leave it; one folder or one team's code, a nested `CLAUDE.md`; a concern that crosses several folders or a file type, a path rule; a task procedure, a skill;
- propose the split as a table (rule, source file, home, paths) and write nothing before a yes;
- copy no rule it cannot point to a source for, and list conflicting rules for the user to settle;
- where a tool already reads the source file, point to it instead of making a second copy that will drift, and say when a copy is unavoidable. An `@` import in `CLAUDE.md` organizes but does not save context;
- use only `paths` in frontmatter, as a YAML list with each pattern quoted. Any other field is ignored, so rewrite another tool's file filter as `paths`;
- write patterns relative to the folder that holds `.claude`, matching folders as they really sit: `**/*.sql` is any depth, `/*.md` is that folder only;
- check the YAML parses, because a rule with broken frontmatter loads in every session;
- not add a `CLAUDE.md`, shared or local-only, to a repo that relies on `AGENTS.md`: by default Claude then stops reading `AGENTS.md` (`.claude/rules/` files do not have this effect, and a subfolder `CLAUDE.md` hides that folder's `AGENTS.md`);
- not symlink in a `paths` rule from outside the repo: it does not load;
- say that a rule that must also apply to changes made by shell commands belongs in an always-loaded file, and one that must be enforced belongs in a hook or permission setting;
- after writing, open one matching and one non-matching file and report which rules loaded. A rule loads when Claude reads, writes or edits a matching file, or views one with a command such as `cat`. A change made by a command such as `sed -i` does not load it.

After `/compact`, a path rule or nested file comes back only when a matching file is touched again.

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
