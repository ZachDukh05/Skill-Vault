# Software factory, in plain words

A software factory is a fixed line that turns a story into a reviewed change. Your main Claude chat runs it. Helper agents each do one job. A folder of notes carries the work between them.

## The line

| stage | who does it | what comes out |
|---|---|---|
| 1 Pull the story | main chat, with the ticket tools | description, criteria, comments, screenshots and attachments |
| 2 Sharpen | your story sharpening skill | a better prompt, originals kept |
| 3 Facts | `scout`, read-only | what the code does today |
| 4 Plan | main chat, then `reviewer` attacks it | numbered steps. **You approve it. This is the only stop.** |
| 5 Build | `builder`, then `verifier`, step by step | small diffs with real test results |
| 6 Review | `reviewer`, with no memory of the build | findings with file and line |
| 7 Prove | your proof walkthrough skill, if installed | screens tested and a step-by-step proof PDF |
| 8 Hand over | main chat | pull request text and your notes for the call |

For support tickets, `investigator` looks into a failure, read-only.

It does not quiz you. The plan and hand-over explain things in plain English, and you can say "quiz me" or "teach me step 2" when you want to check yourself.

## Why it has this shape

- **Only one agent writes code at a time.** Cognition, who make the Devin coding agent, report that several agents work well when they add thinking while the writing stays with one.
- **The reviewer starts fresh.** They also found review works best when the reviewer has not seen the coding session.
- **Planning stays in the main chat.** A helper agent cannot ask you questions.
- **Nothing here merges, deploys or changes data.** A push needs your yes.

## Two safety hooks

- **Tests before "done":** a hook sends the builder back while the build or unit tests fail, up to 3 times. In auto mode the builder's report can arrive before the hook runs, so the verifier checks again.
- **No data changes:** a check stops SQL that changes or deletes data, and targets not known to be DEV or QA. It only reads text, so it can be got around. Ask for a read-only database login.

Your work Claude tests each on a harmless sample and shows you before turning it on.

## Terminal or desktop app

Built for Claude Code. In the desktop app, use the **Code** tab with a local session: Anthropic's docs say it loads your own skills from `~/.claude/skills` and applies your deny rules. They don't say whether it loads your own agents or your ask and allow rules, so run the recipe's tests there once. The **Cowork** tab does not read `~/.claude`, so install and run the factory in Claude Code.

## How to install

At work, with the `recipe-builder` skill installed, tell Claude: "Build the `software-factory` recipe."

Sources: [Claude Code desktop](https://code.claude.com/docs/en/desktop), [Cognition on multi-agent setups](https://cognition.com/blog/multi-agents-working), [Claude Code subagents](https://code.claude.com/docs/en/sub-agents), [Claude Code permissions](https://code.claude.com/docs/en/permissions), Thariq Shihipar's "Finding your unknowns" on Anthropic's blog (the blind spot pass)
