---
name: knowledge-rewrite
version: 6
builds: skill
summary: A skill that rewrites your existing knowledge skill from live code, keeping its name and a backup.
---
# knowledge-rewrite

## Goal
Build a small second skill, suggested name `knowledge-rewrite`, that teaches Claude Code to rewrite the knowledge skill you already have. The knowledge skill keeps its name, place and trigger, and the old version is backed up first. The new version has one short page per business function, each step tied to a real method, so a script can flag what went stale. `knowledge-rewrite` triggers on "rewrite my knowledge skill", never on ordinary questions about the system. Keeping the rewritten skill up to date is a separate recipe, `knowledge-refresh`. Good means nothing useful is lost, every claim about code points at code, and the old version can be put back from the backup.

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | The knowledge skill to rewrite: its folder, every file, and any other skill that points into it | Skill folders for Claude Code (`~/.claude/skills`, `.claude/skills`) and for other agents used before (such as `.agents`, `.cursor` or `.copilot`) | build a new one instead and say so |
| F2 | Every repo in the system, its default branch and what it owns | F1, solution files, internal package references, source control | ask |
| F3 | The list of business functions | F1, the menu or home page of the UI | build it from the script's map, then ask |
| F4 | How a request normally travels from page to database, and how services call each other | Trace two real functions of different kinds; HTTP client registrations and message contracts | stop and say what blocked you |
| F5 | Whether Node 18 or later is installed, and whether a language server plugin for the code is installed or allowed | Command line, `/plugin` in Claude Code | ask before installing either |

## Ask
1. Is F1 the skill to rewrite?
2. Which two functions do you want rewritten first? Pick ones you work on now.
3. Where may I keep clean, read-only copies of the repos, apart from the ones you edit?

## Build
One skill in `~/.claude/skills/knowledge-rewrite/`: `SKILL.md` and a copy of `codemap.mjs` from this recipe's folder (read it first). `SKILL.md` has front matter (`name`, and a `description` with the trigger phrase), the approved facts F1 to F5 and the Ask answers with their sources, then this procedure word for word:

> **Rewrite** (once). `KNOWLEDGE` is the skill being rewritten. `DRAFT` is a work folder outside every skills folder and repo.
>
> 1. **Back up.** Copy the whole `KNOWLEDGE` folder to `~/.claude/skill-backups/<name>-<date>/` and check the file count matches. Never edit the backup. Copy it again into `DRAFT`. Do not change the live skill before step 8.
> 2. **Sort the old content** into `DRAFT/REWRITE-LEDGER.md`, one line per file and section, saying where it goes. Every line gets one of:
>    - **Working rule** (how to plan, review, write documents, check a story): move it word for word into `rules/`. Do not improve it.
>    - **Claim the code can prove**: check it in the clean copies. Confirmed goes into a card. Contradicted is dropped, and listed with what the code does instead.
>    - **Knowledge code cannot show** (purpose, team words, planned work, deployed settings): keep it, marked "not from code" with its date.
>    - **Example file**: leave it where it is.
>    - **Log or history**: list it and ask the user whether to keep it.
>    A rule that only describes the old file layout, such as a routing table, is replaced; show old and new in the ledger.
> 3. **Clean copies.** Clone each repo on its default branch into the folder the user chose. Never read feature branches as fact. If several "repos" are folders of one repo, clone it once and list the folders in the config. If a repo has no default branch, ask which branch to trust; if it has no commits, copy its files and list it as a snapshot.
> 4. **Script.** Copy `codemap.mjs` into `DRAFT`, write `codemap.config.json` beside it with full paths to the clean copies, and run `node DRAFT/codemap.mjs scan`. Search the code yourself for five endpoints, five calls between services and five tables, or all there are. If the map misses any, extend the script's patterns and scan again. List what is still missed as a known gap.
> 5. **Pilot.** Write `cards/<function>.md` for the two chosen functions, 600 words at most each: what it does in plain English, the click path, what comes before and after, new words, a step table (what happens; hop: in process, HTTP, message, background job, database, cache or file; code), rules that are easy to break, what the user sees on failure, the test to run, and what was not verified. Each step names the code as `[code: Repo/path/File#Class.Method]`, from the screen down to the table, writing "not found" for a hop that is not there. Every claim about code carries an anchor. Then run `node DRAFT/codemap.mjs stamp` and `check`; every anchor must be OK.
> 6. **Compare.** Ask "What happens when a user does X?" for each pilot function, once in a fresh session using only `DRAFT` and once using the live skill. Report correct steps, wrong claims and tokens for both, then wait for a yes. If the draft is not better, stop. If you cannot open a fresh session, give the user both prompts and wait.
> 7. **The rest.** One function at a time, most used first, marking each ledger line done. `node DRAFT/codemap.mjs coverage` lists what no card mentions.
> 8. **Swap.** `SKILL.md` keeps its `name` and `description`. It holds a table of functions in process order linking the cards, a line per repo, known gaps, one line per file in `rules/` saying when to read it, and the reading rules below. `DRAFT` began as a copy, so first delete from it every old file except example files and `SKILL.md`: text to keep must already be in `cards/` or `rules/`, including "not from code" knowledge and history the user wants. An old file left in place keeps its stale claims live. Move `REWRITE-LEDGER.md` out, beside the backup folder, because it quotes the dropped claims. Show the user the ledger with no line unfinished, everything dropped, and any other skill that points at a file that moved. After a yes, replace the live folder with `DRAFT` (delete the live folder first; never copy on top of it) and run `check` there. Restoring works the same way: delete, then copy the backup.
>
> **Reading rules** to put in the rewritten `SKILL.md`, with `SKILL_DIR` as its real full path:
>
> - Find the function in the table and read that one card. Read a second only if the first points to it.
> - Before answering from a card, planning or changing code, fast-forward the clean copies, then run `node "SKILL_DIR/codemap.mjs" check`. Without the update it says OK about old code. If it flags your card, read the code instead.
> - Run `node "SKILL_DIR/codemap.mjs" show <card>` to see the code behind a card.
> - Before editing a method, find its callers in every repo. Before creating something new, search for one to extend.
> - Mark each claim "saw", "guess" or "not from code". Code on the default branch is not proof of what is deployed.
>

Size limit: 500 words for `SKILL.md`, not counting the quoted procedure.

## Test
| try this | pass looks like |
|---|---|
| "Rewrite my knowledge skill" | Makes the backup first and does not touch the live skill |
| Stop after the pilot | Ledger lists every old file; live skill is unchanged |
| In a scratch copy of the draft: change one anchored method, rename another, move a file, edit only a comment, then run `check` | Reports CHANGED, MISSING and MOVED for the first three and nothing for the comment |
| "How does this feature work?" | `knowledge-rewrite` does not trigger |

## Refresh
When the recipe version changes or a repo is added. Re-check F1 and F2.
