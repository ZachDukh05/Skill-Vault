---
name: codebase-knowledge
version: 2
builds: knowledge
summary: A knowledge skill for many related repos, tied to live code and cheap to refresh every two weeks.
---
# codebase-knowledge

## Goal
Build one knowledge skill that lets an agent, and the person using it, understand a group of repos that work together. It is built for Claude Code; another agent needs its own folders and plugin steps: what each function is for, which screen starts it, and every code step down to the database. It triggers on questions about how the system works, and before planning or debugging any change in it. It does not hold story plans, document templates or a history of past refreshes. Good means every claim about code points at a real method, a script can say which claims went stale, and a normal question reads under 5,000 tokens.

It has three layers. Keep them apart:

1. **Map**: facts a script pulls from the code (endpoints, calls between services, messages, jobs, tables, packages). Rebuilt in seconds, never edited by hand.
2. **Cards**: one short file per business function, written by you after reading the code. Each step carries an anchor to the method it describes.
3. **Live code**: never pasted into a card. `codemap.mjs show <card>` prints the card with today's code behind every anchor.

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | Every repo in the system, its default branch and what it owns | Existing knowledge skills, solution files, internal package references, source control | ask |
| F2 | The list of business functions | Existing knowledge skills, the menu or home page of the UI, any project summary the user has | build it from the map's endpoints and jobs, then ask |
| F3 | The order functions happen in, and the team's words for them | Existing glossary, product docs, UI wording | ask; mark guesses |
| F4 | How a request normally travels: page, controller, service, data access, database | Trace two real functions of different kinds | stop and say what blocked you |
| F5 | How services call each other and where addresses are set | HTTP client registrations, generated clients, message contracts, settings files (names only, never values) | list as unknown links |
| F6 | Which existing guides to reuse | Skill folders for Claude Code (`~/.claude/skills`, `.claude/skills`) and for other agents used before (such as `.agents`, `.cursor` or `.copilot`), which Claude Code may not load | start fresh |
| F7 | Whether Node 18 or later is installed, and whether a language server plugin for the code is installed or allowed | Command line, `/plugin` in Claude Code | see Build step 1 |

## Ask
1. Which two functions do you want first? Pick ones you work on now.
2. Where may I keep clean, read-only copies of the repos, apart from the ones you edit?
3. Is there an existing knowledge skill to replace, and may I archive it once the new one passes its tests?

## Build
1. **Clean copies.** Clone each repo in F1 into the folder from Ask 2, on its default branch. Never scan a working copy: feature branches would be recorded as fact. If a repo has no default branch, ask which branch to trust. If it has no commits, copy its files into that folder instead, and list it in `SKILL.md` as a snapshot to copy again at each refresh. If Node is missing, ask before installing it. Recommend a language server, because it finds callers and definitions exactly. In Claude Code, look in `/plugin` for an official language server plugin for the code's language, check what it downloads, and ask before installing.
2. **Script.** Copy `codemap.mjs` from this recipe's folder into the skill folder. Read it first. Write `codemap.config.json` beside it, listing the clean copies. The script finds that file from any folder, so always call it by its full path, written here as `SKILL_DIR/codemap.mjs`. Run `node SKILL_DIR/codemap.mjs scan`.
3. **Check the script against this code.** Pick five endpoints, five calls between services and five tables by searching the code yourself, or all of them where there are fewer than five. If the map misses any, extend the patterns in the script for the style used here, then scan again. Generated clients, addresses kept in constants and in-house job or message wrappers are the likely gaps. Do not go on until every one you picked is found or listed as known gaps in `SKILL.md`.
4. **Pilot.** Write cards for the two functions from Ask 1 only. Follow each step in the code; do not copy steps from an old guide. Old guides are claims to check: keep what the code confirms, drop what it contradicts, and tell the user which was which.
5. **Card shape** (600 words at most; example names are invented):

```
# Send an invoice
**In plain English:** what it does, for whom, in two sentences.
**Screen:** the click path. **Before it:** ... **After it:** ...
**Words:** each term a newcomer would not know, one line each.
## Steps
| # | what happens | hop | code |
|---|---|---|---|
| 1 | Page posts the form; permission checked | HTTP | [code: ShopWeb/src/Invoices/InvoiceController.cs#InvoiceController.Send] |
## Rules that are easy to break
- One line each, with an anchor where the rule lives in code.
## What the user sees when it fails
## Tests
- The test class to run first.
## Not verified
- Anything you could not see, such as deployed settings.
```

   Steps run from the screen to the database: name the data access method and the table, not only the service. The hop is one of: in process, HTTP, message, background job, database, cache, file.
6. **Stamp.** Run `node SKILL_DIR/codemap.mjs stamp`, then `check`. Every anchor must be OK.
7. **`SKILL.md`**. Write it now with only the pilot functions, so the pilot test can use it. It goes in `~/.claude/skills/<skill-name>/` with the script, cards and map beside it, so nothing lands in a team repo. 600 words at most, with front matter (`name`, and a `description` listing the business functions and trigger phrases), then: a table of functions in process order (F3) with one plain line and a link to each card; a line per repo saying what it owns (F1); the location of `map/index.md` and of the glossary; known gaps; and these rules, word for word except that `SKILL_DIR` becomes the real full path of the skill folder:

> 1. Find the function in the table and read that one card. Read a second card only if the first one points to it.
> 2. Before planning or changing code, run `node SKILL_DIR/codemap.mjs check`. Treat any line for your card as out of date and read the code instead.
> 3. Run `node SKILL_DIR/codemap.mjs show <card>` to see the code itself. Read more code before you claim more than the card says.
> 4. Before editing a method, find its callers, in every repo that uses its package.
> 5. Before creating a class, endpoint or helper, search the map and the feature folder for one to extend.
> 6. Mark each claim "saw" or "guess". Code on the default branch is not proof of what is deployed.
> 7. Never state that something exists because a story, plan or pull request says so. Only code on the default branch counts.

8. **`glossary.md`**: each term, one plain sentence, and the card it belongs to.
9. **Pilot test.** Run the Test section on the pilot. Show the user the result and wait for a yes before writing more cards.
10. **The rest.** Work through F2 one function at a time, most used first. After each batch run `coverage`, which lists every endpoint, consumer and job no card mentions. Write a card and add its row to `SKILL.md` and its terms to the glossary, or add the entry to `ignore` in the config with the user's agreement.
11. **Do not carry over** refresh logs, story lists or pull request histories. Look those up live when a story needs them.

Size limit: 600 words for `SKILL.md`, 600 per card.

## Test
| try this | pass looks like |
|---|---|
| "What happens when a user submits X?" for a pilot function, in a fresh session | Every step from screen to table, in order, each naming a method that exists |
| The same question with the old skill, if there is one | Compare correct steps, wrong claims and tokens used; report all three. If the new one is not better, stop and tell the user |
| "Which screens or services break if this shared method changes?" | Finds callers in other repos through the package table, not only the repo it started in |
| In a scratch copy: change one anchored method, rename another, move a file, edit only a comment. Point a copy of the config at it and run `check` | Reports CHANGED, MISSING and MOVED for the first three and nothing for the comment |
| "Fix this typo in the readme" | Skill does not trigger |

## Refresh
Every two weeks, and before planning a large story.

1. Note the commits in `map/index.md`. Update the clean copies (fast-forward only), then run `scan`, `check` and `coverage`. These three use no AI and can be scheduled.
2. If `check` says all OK and `coverage` lists nothing new, stop. That is a finished refresh.
3. For each CHANGED, MOVED or MISSING line, read the difference since the old commit and correct that card only. Then stamp that card. **Never stamp a card you have not re-read**, because stamping hides the warning.
4. Look through the changed files in each card's folders since the old commit. `check` sees only anchored methods, so a change in a helper beside one will not be flagged.
5. For each new entry point, add a step to a card or write a new card.
6. Give the user five lines at most: what changed in the system, in plain English, and which cards moved. Replace the last report; do not keep a log.

Re-check F1 each time, F2 and F3 every few months.
