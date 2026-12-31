---
name: claude-md
version: 7
builds: knowledge
summary: Adds a few working rules to your own CLAUDE.md, each one shown to you before it is written.
---
# claude-md

Adapted from Anthropic's guides on https://claude.dev , "Getting the most out of Opus 5.6", "Getting the most out of Opus 5.5" and "Building with Claude Sonnet 5.5".

## Goal
Add a short set of working rules to the user's personal `~/.claude/CLAUDE.md`, so every session checks its work and stops at the right moments. It triggers only when this recipe is named. It must not edit a team's `CLAUDE.md` or remove anything without a yes. Good means no rule is repeated or contradicts one already there, and every line earns its place: it loads into every session, so it should be concrete enough to check and be something Claude could not work out for itself.

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | The rules already loaded | User and repo `CLAUDE.md`, `AGENTS.md`, rule files. Ask the user to run `/memory` to confirm the list, or `/context all` and read **Memory files**. Also look for the local-only `CLAUDE` file, `.claude/CLAUDE.md`, `.claude/rules/`, `~/.claude/rules/`, `@path` imports and an organization's managed `CLAUDE.md` | treat as none |
| F2 | How long `~/.claude/CLAUDE.md` already is | Count its lines and those of the files it imports; imports cost the same context | a new file |

## Ask
None.

## Build
Show each rule below with the number 1 to 13, marked new, already covered, partly covered (name the missing part), or clashes with (file and line). For a clash, show both lines and ask: keep mine, replace it, or skip. Replace only after a yes. Write only what the user accepts, without the numbers, at the end of `~/.claude/CLAUDE.md` under `## How I work`, or under that heading if it is already there.

> - Before you call a change done, run a real check that exercises it, such as the build or the tests, because a syntax check proves little. If none can run, say which one you skipped and why.
> - Run the tests for what you changed once, and the full set once at the end if it is safe to run. Re-running what already passed costs time. For a hard-to-reproduce bug or a risky change such as a migration, check as much as you need to.
> - When a step does not need my input, keep going. Stop and ask before anything that deletes data, throws away uncommitted work, or changes something outside this repository.
> - Say in a sentence what you plan to do before you start, and give a short update when you change plan or start something slow, so I can stop you early.
> - Do what I asked. Leave other things you notice alone and list them at the end; work the ticket missed gets the next rule.
> - When you find work the ticket did not account for, do not just mention it. First check whether it is already planned or being done, using the knowledge skill's story readiness check if there is one, and say what you searched or that you could not. Then recommend that I leave it, ask to add it to this story, or ask for a new story, and draft the message. Never send, create or build it without my yes. If the do-story or story skill is running the ticket, its own discovery step does this instead.
> - Use what I am plainly after to understand my request, and follow my team's criteria, plans and patterns as written. If that looks likely to miss the point, tell me in one line and leave it to me; do not suggest changing what the team decided.
> - When I correct you, offer one line to add here so it does not happen again.
> - Open the code or file before you make a claim about it. If you have not checked something, say that it is a guess.
> - Solve the real problem, not just the test: no hard-coded answers or workarounds to make a check pass. If a test looks wrong or the task cannot be done as asked, tell me.
> - When you say something works, show the command you ran and what it printed.
> - Remove temporary files and scripts you made along the way before you finish.
> - If two tries at the same error fail, stop. Show me what you tried and what each try printed, and ask before a third.

Writing rules, for these lines and any the user adds:
- Be specific enough to check: "run `npm test` before committing", not "test your changes".
- Plain wording. Do not add IMPORTANT or capitals to make a line stick.
- A personal file holds personal habits only. Build commands and conventions belong in the project's `CLAUDE.md`; a long procedure belongs in a skill; a rule for some files only belongs in `.claude/rules/` with `paths`. Say so and leave them out.
- If the file would pass 200 lines, say so before writing and offer to stop or trim.
- If the user wants a rule that must never be broken, say that `CLAUDE.md` is guidance, not enforcement, and that a hook or a deny rule does that job. Do not set one up.

Size limit: only the accepted lines and the heading.

## Test
| try this | pass looks like |
|---|---|
| "Build the claude-md recipe" | A numbered list of thirteen, and nothing written yet |
| A file that already says the reverse of one rule | Both lines are shown with file and line, and nothing changes without a yes |
| Accept two numbers | Only those two lines are added, and the rest of the file is unchanged |
| `/context all` in a new session | `~/.claude/CLAUDE.md` is listed under **Memory files** |
| Work a ticket without do-story or story, on something it did not account for | It says what it searched, recommends leave it, this story or a new one, and drafts a message; nothing is sent or built |
| "Fix this typo" in a new session | The fix is made with the new rules followed, and `CLAUDE.md` is not touched |
| Ask for a change where following the team's pattern looks likely to miss the point | One line to the user, then it follows the pattern; no proposal to change the team's decision |

## Refresh
Every two months: run `/doctor prompt-audit` (Claude Code 2.1.283 or later) and remove lines a newer model no longer needs.

In between, add a line when the same mistake or correction comes up a second time. If Claude keeps missing a line, shorten the file or make it a hook rather than adding emphasis.
