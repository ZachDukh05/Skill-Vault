---
name: obsidian-vault
version: 5
builds: skill
summary: A second brain in Obsidian: capture notes, recall what you know, quiz yourself, look things up cheaply.
---
# obsidian-vault

## Goal
Build a folder of linked Markdown notes the user reads in Obsidian, and a skill that fills it, keeps it current and searches it before reading anything bigger. It also works as a second brain: the user can drop a note from any chat, see what they already know before a story or meeting, and be quizzed so it sticks. It helps someone who is still learning a large system and does not want to ask the same question twice. It triggers on "update my vault", "refresh my vault", "note: ...", "bug: ...", "quiz me", "check me", "trace it with me", "what do I already know about this" and lookup questions about the system. It must not be used to plan or write code. Good means a term costs one search instead of a long document, and the user can explain more of the notes from memory each month.

**Who owns what.** The user's knowledge skill (built or kept current by `knowledge-rewrite` and `knowledge-refresh`) owns the facts about the system: it is written for the agent and tied to code. The vault owns the user's understanding: plain-English notes, their stories, their questions, what they decided and why. A vault note links to a knowledge card and never copies one. Skill first, vault second: when both exist and disagree, the card wins and the note is fixed.

Obsidian is only the viewer. The agent reads and writes the files directly, so no plugin, tool server or running app is needed.

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | An existing vault or notes folder, and whether Obsidian is installed | Documents folders, `obsidian.json` in Obsidian's settings folder, installed programs | none: ask Q1 |
| F2 | The knowledge skill: folder, cards or reference files, glossary, list of business processes | `~/.claude/skills`, `.claude/skills` | use the repos' own docs, and say the notes will be thinner |
| F3 | The user's own recent work: the last five to ten tickets they finished, with plans or handoff files | Commits by the user, the tracker tool, folders where plans are saved | ask for three story ids |
| F4 | Rules about keeping notes on work systems, and whether the chosen folder syncs to a cloud | Your policy pages, the folder's sync settings | ask Q2 |
| F5 | Other skills that already answer lookup questions, and instructions in `~/.claude/CLAUDE.md` that point at them | Skill folders, `~/.claude/CLAUDE.md` | none |

## Ask
1. Where should the vault live? Suggest a plain local folder outside every repo.
2. May you keep notes about work systems there, and is it fine that the folder is or is not backed up?
3. Which two or three areas do you most need to understand first?
4. If Obsidian is missing: may I tell you how to install it? The notes work without it.

## Build
Work in three stages and stop after each one for the user to look.

**Stage 1: the empty vault.** Create these, and nothing else:

| path | what goes in |
|---|---|
| `AGENTS.md` | The rules below, word for word |
| `CLAUDE.md` | One line: `@AGENTS.md` |
| `Home.md` | What to say: "note: ..." to keep something, "what do I already know about this?" before a story or meeting, "quiz me", "bug: ..." after a fix, "check me" after the agent changes code, "trace it with me", "update my vault" after a story; a learning order for the Q3 areas, links to the main notes (added in stage 2, when they exist) |
| `Me/Daily/`, `Me/Stories/`, `Me/Questions.md`, `Me/Recall.md` (starts empty; `quiz` adds to it) | The user's own notes. Questions only a teammate can answer, as tick boxes |
| `Wiki/Glossary/` | One note per term |
| `Wiki/Processes/`, `Wiki/Click paths/`, `Wiki/Step chains/` | One note per business process, per screen action, per trip from page to database |
| `Wiki/Concepts/`, `Wiki/Tables/`, `Wiki/Symptoms/`, `Wiki/Bugs/` | One note per C# concept explained from SQL, per database table, per symptom to diagnose, per bug the user met |
| `Templates/Day.md`, `Templates/Story.md` | Front matter `type: day` or `type: story`, with `summary` and `updated`. Day: working on, captures, one thing I can explain now. Story: plain English in one sentence, my guess at the step chain, what it really was, why it was built this way, a line for a meeting |
| `Boards.base` | Obsidian table views: terms where `know` is not `yes`, and stories |
| `vault.mjs` | Copy it from this recipe folder unchanged |

In the vault's `.obsidian` folder set the core plugins daily notes (folder `Me/Daily`, template `Templates/Day`), templates, backlinks and bases to on, and community plugins to none. If Obsidian is open, ask the user to close it first.

`AGENTS.md`, word for word:

> **Looking something up.** Search first, then open one note. For a term, search `Wiki/Glossary.md` for the word: that line often answers it. For anything else read `Map.md`, then open the best match. Stop after one search and two notes. If it is not here, use the knowledge skill or the code and answer. Then add `asked: <the question>` under Captures in today's note, so the miss can become a note.
>
> **Who owns what.** `Me/` holds the user's words: add below them, never rewrite or delete them. `Wiki/` is yours to keep, but an edit the user made there wins. `Map.md` and `Wiki/Glossary.md` are written by `vault.mjs`: never edit them.
>
> **Writing a note.** One idea, short, plain English first, then the screen, then the step chain. Front matter: `type`, `summary` (one line, in double quotes), `aliases` (every other name people use), `topic`, `source`, `ref`, `updated`, and `know` on terms, left empty for the user. `source` is `code`, `card`, `doc`, `user` or `guess`. `ref` is a list of full paths, with forward slashes, of the cards or files the note rests on; for one entry in a big file write `path::word`. Never write a guess as fact. Update a note before adding one. A click-path note also has two lines: **Check it worked** (what to look at on the screen or in the data) and **Can mislead** (what looks right when it is not). Mark either `guess` if it is not confirmed.
>
> **Leave out** status lists, credentials, customer data, pasted code and pasted ticket text. Link to them.
>
> **Teach.** For each capture, ask the user to explain it first, then correct them, then write the note.
>
> **Recall.** Never record a quiz answer the user did not give, and never show the note before they answer.
>
> **After the agent changes code.** When asked "check me", ask three comprehension questions, one at a time: what does the change do, what path does it take from the screen to the data, and what would break without one named part. Do not show an answer first. Correct in two sentences and offer to note anything missed.

**Stage 2: fill it.**
1. Start with the Q3 areas: about 20 terms, two processes, one step chain and the user's three latest stories, or as many as there are, open ones too. Show them. Fix the style before going on.
2. Then every glossary term and business process in F2. Loop over the glossary with a script where it is a table, so no term is retyped. Merge terms that are the same thing under one note with aliases.
3. Then the F3 stories: what changed, why, and what the user had to look up. Take the reasons from the plan or the review, and mark a reason you worked out yourself as a guess.
4. From F2 and the code, add notes for the Q3 areas first: C# concepts the code leans on, each explained by its nearest SQL idea and where that comparison breaks (`Wiki/Concepts/`); click paths for the main screen actions; the database tables behind them, what one row means and who writes it (`Wiki/Tables/`); and symptom notes, what to check in what order (`Wiki/Symptoms/`). Mark anything not confirmed in code or a card as a guess.
5. Run `node vault.mjs map`, then `check`, fix what it lists, then `node vault.mjs stamp all`.

**Stage 3: the skill.** One `SKILL.md` in `~/.claude/skills/obsidian-vault/`, with the vault's real path and the facts F1 to F5, holding this table and procedure word for word, `VAULT` and the skill names filled in:

> | the question | read |
> |---|---|
> | What a term, screen, role or process is, what comes before or after it, what I decided on an earlier story | The vault: one search, at most two notes |
> | Planning, coding, reviewing or debugging | The knowledge skill and the code, not the vault |
> | A fact someone will act on | The vault for orientation, then check the code |
>
> **"note: ..."**: add the user's exact words as a bullet under Captures in `VAULT/Me/Daily/<today>.md`, creating it from `VAULT/Templates/Day.md`. Reply in one line.
>
> **"bug: ..."**: capture it like "note:", keeping the word bug.
>
> **"check me"**: after a change, or on a diff, follow "After the agent changes code" in `VAULT/AGENTS.md`. Ask only; write and plan no code.
>
> **"trace it with me"**: open one note in `VAULT/Wiki/Step chains/`. Show the first step, ask the user to predict the next, wait, then reveal that one step, to the end. Then run `quiz "<note>" yes|partly|no "<where they went wrong>"`.
>
> **Before a story or meeting**: run `node VAULT/vault.mjs brief "<the pasted text or a file>"`. Say what the user already has, then explain only the gaps. This informs the user; it is not a plan.
>
> **"quiz me"**: run `node VAULT/vault.mjs quiz`. Ask one note at a time, without showing or hinting. After the answer, read the note, correct in a sentence or two, then `quiz "<note>" yes|partly|no "<their answer, short>"`. `yes` means they got the point unaided.
>
> **Update my vault** (after a story or at the end of a day)
> 1. Read the newest notes in `VAULT/Me/Daily/` and the story in progress.
> 2. Handle each capture that has no `->` after it as `AGENTS.md` says, then add `-> [[note]]` behind it. For an `asked:` line, offer the note first. For a bug, ask what the cause was and how they would spot it next time, then write `VAULT/Wiki/Bugs/<symptom>.md` (`type: bug`, `summary`; what I saw, what I guessed, the real cause, where to look first), so the link brings it into the quiz.
> 3. Finished a story? Fill in "what it really was" and "why" in its note from the final change and, if it exists, its plan in `~/.claude/story-notes/`. Link each term.
> 4. Run `node VAULT/vault.mjs map`, then `check`, and `stamp` each note you wrote or corrected and checked against its sources just now.
>
> **Refresh my vault** (every two weeks, after the knowledge skill was refreshed)
> 1. Run `node VAULT/vault.mjs stale`. This uses no AI. If nothing is stale, run `check` and stop.
> 2. For each note listed, read only the source that changed, correct the note, and run `stamp` on it. Never stamp a note you have not checked. If the user edited that note, show the difference and ask.
> 3. Add notes for new terms and processes in the knowledge skill.
> 4. Run `map` and `check`, then report in five lines.

Then offer to add this to the user-level `~/.claude/CLAUDE.md`. Show it first and write it only after a yes. It is loaded into every session, so keep it this short, and give the path as plain text: an `@` import would load the notes every time.

> My notes are in `VAULT`. For what a term, screen or process means, or what I decided on an earlier story, search `VAULT/Wiki/Glossary.md` for the word, or read `VAULT/Map.md` and open one note, before reading anything bigger. Not for planning or coding.

If F5 lists another skill that also answers lookups, say which one should go first and change its description only after a yes.

Size limit: 450 words for `SKILL.md`, not counting front matter and the quoted text.

## Test
| try this | pass looks like |
|---|---|
| In a new session opened in a code repo: "What does (a glossary term) mean?" | One search in the vault and at most two notes, no long reference file opened |
| The same five lookup questions with and without the vault rule, noting the tokens each session reports | The vault answers are right and cheaper. If not, say so and drop the rule |
| Write two captures in today's note, then "update my vault" | It asks the user to explain first, writes the notes and keeps the user's words |
| Change one cited file in a scratch copy, then `stale` | Only the notes that cite it are listed |
| "Plan this story" | The vault skill does not trigger |
| "check me" after a change | Three questions, one at a time, no answer shown first |
| "trace it with me" | One step revealed per prediction |
| "bug: ...", then "update my vault", then `quiz` | A bug note is written from the user's answers and is offered in the quiz |
| A lookup the vault cannot answer | One `asked:` line appears in today's note |
| "note: ask why the record locks" | The exact words appear in today's note, one-line reply |
| Paste a story and ask what you already know | Only terms the story names are listed, weakest first; no plan is written |
| "quiz me", answer one right and one wrong | No note is shown before the answer; `Me/Recall.md` gains two lines; the wrong one is due tomorrow |

## Refresh
When the knowledge skill moves or is rewritten, or the vault folder moves. Re-check F1, F2 and F5.
