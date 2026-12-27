---
name: knowledge-rewrite
version: 8
builds: skill
summary: Rewrites your knowledge skill around real code: excerpts and call chains generated from your repos.
---
# knowledge-rewrite

## Goal
Build a small second skill, suggested name `knowledge-rewrite`, that teaches Claude Code to rewrite the knowledge skill you already have. The knowledge skill keeps its name, place and trigger, and the old version is backed up first. The new version carries as much real code as it can: one card per business function with each step tied to a real method, generated excerpts and call chains across all repos, and generated fact tables, so a session opens one file where it used to search many. `knowledge-rewrite` triggers on "rewrite my knowledge skill", never on ordinary questions about the system. Keeping the rewritten skill up to date is a separate recipe, `knowledge-refresh`. The scripts copy the code, never the model, so more code costs no AI to build and stays true. Only what a session opens costs reading. Good means nothing useful is lost, every claim about code points at code, and the old version can be put back from the backup.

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
One skill in `~/.claude/skills/knowledge-rewrite/`: `SKILL.md` and a copy of `codemap.mjs` from this recipe's folder (read it first). If the user also has `deepmap.mjs`, an extra script for deeper fact tables, copy it beside it after reading it. `SKILL.md` has front matter (`name`, and a `description` with the trigger phrase), the approved facts F1 to F5 and the Ask answers with their sources, then this procedure word for word:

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
> 3. **Clean copies.** Clone each repo on its default branch into the folder the user chose, and mark each clone as a read-only mirror by creating an empty file `codemap-mirror` inside its `.git` folder. `sync` updates only marked clones. Never read feature branches as fact. If several "repos" are folders of one repo, clone it once and list the folders in the config. If a repo has no default branch, ask which branch to trust; if it has no commits, copy its files and list it as a snapshot.
> 4. **Scripts.** Copy `codemap.mjs` (and `deepmap.mjs` if the user has it) into `DRAFT`, write `codemap.config.json` beside it with full paths to the clean copies (every repo of the system), and run `node DRAFT/codemap.mjs update`. It writes `map/` (endpoints, calls, messages, tables), `chains/` (each entry point followed into the code it calls) and `code/` (excerpts behind the cards). Search the code yourself for five endpoints, five calls between services and five tables, or all there are. If the map misses any, extend the script's patterns and scan again. Then open five chain files and compare each with the code; fix the patterns where a hop is missing. List what is still missed as a known gap. With `deepmap.mjs` it also writes `map/deep/` (classes and dependencies, registrations, models, validation, database calls, config key names, status values, errors, tests). Without it, `map/deep/` does not exist; offer to write such a script and test it on the repos.
> 5. **Pilot.** Write `cards/<function>.md` for the two chosen functions, starting from their files in `chains/`. Each card has four layers, each under its own heading so it can be read alone, 1,900 words at most in all (split the function if over):
>    - **L1 what it does:** plain English, the click path, new words.
>    - **L2 how it runs:** a step table (what happens; hop: in process, HTTP, message, background job, database, cache or file; full signature; code), data contracts per boundary (each field's producer, consumer, type and value per outcome, including empty and zero), and which implementation is registered for each interface.
>    - **L3 debug:** tables and columns with who reads and writes them, stored procedures, status changes, validation rules with their messages, errors (cause, where caught, what the user sees, what is left behind), retries and transactions, config keys, where to pause in the debugger and what to search in the logs.
>    - **L4 change:** tests and how to run them, every file to touch for a typical change, the existing pattern to copy, and the language idioms on this path that would trip a newcomer.
>    End with **Not verified**. Write "none found" or "not found", never leave a part out. Say which things are built, which are decided but not built and which are only proposed. A claim that something exists names what is missing from it. Each step names the code as `[code: Repo/path/File#Class.Method]`. Never type code into a card: `node DRAFT/codemap.mjs embed` writes it into `code/<function>.md`. Then run `node DRAFT/codemap.mjs stamp`, `embed` and `check`; every anchor must be OK.
> 6. **Compare.** For each pilot function ask "What happens when a user does X?" and "Which files change to add Y, and what could break?", once in a fresh session using only `DRAFT` and once using the live skill. Report correct steps, wrong claims, number of searches and tokens for both, then wait for a yes. If the draft is not better, stop. If you cannot open a fresh session, give the user both prompts and wait.
> 7. **The rest.** One function at a time, most used first, marking each ledger line done. `node DRAFT/codemap.mjs coverage` lists what no card mentions.
> 8. **Swap.** `SKILL.md` keeps its `name` and `description`. It holds a table of functions in process order linking the cards, a line per repo, known gaps, one line per file in `rules/` saying when to read it, and the reading rules below. `DRAFT` began as a copy, so first delete from it every old file except example files and `SKILL.md`: text to keep must already be in `cards/` or `rules/`, including "not from code" knowledge and history the user wants. An old file left in place keeps its stale claims live. Move `REWRITE-LEDGER.md` out, beside the backup folder, because it quotes the dropped claims. Show the user the ledger with no line unfinished, everything dropped, and any other skill that points at a file that moved. After a yes, replace the live folder with `DRAFT` (delete the live folder first; never copy on top of it), then run `update` and `prs done` there, which sets the starting point for the first refresh. Restoring works the same way: delete, then copy the backup.
>
> **Reading rules** to put in the rewritten `SKILL.md`, with `SKILL_DIR` as its real full path:
>
> - Find the function in the table and read that one card, only as deep as the question needs (L1 to L4). Read a second only if the first points to it.
> - Need the code itself? Open `code/<card>.md`. No card for it? Search the table in `chains/index.md` and open that one chain. Looking for a class, table, message or setting? Search `map/` and `map/deep/`. Search the repos only after these three, and say that you had to.
> - Never load all of `code/`, `chains/` or `map/`. Chains and tables are matched by text patterns: a missing row does not prove absence.
> - Before planning or changing code, run `node "SKILL_DIR/codemap.mjs" sync`, then `check`. Without the sync it says OK about old code. If it flags your card, read the code instead.
> - Run `node "SKILL_DIR/codemap.mjs" show <card>` to see the code behind a card.
> - If a language server plugin for the code is installed, use it for definitions and callers, above all in code changed since the last sync. Use text search for SQL, config and calls between services, which it cannot follow.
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
| Ask about a function with no card | Answered from one chain file, with no search of the repos |
| Open `code/`, `chains/` and `map/deep/` and search them for passwords, keys and connection strings | None found |
| "How does this feature work?" | `knowledge-rewrite` does not trigger |

## Refresh
When the recipe version changes or a repo is added. Re-check F1 and F2.

The generated folders are real source code. Keep the skill on the work machine; never commit or share it.
