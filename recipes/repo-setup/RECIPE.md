---
name: repo-setup
version: 6
builds: skill
summary: Checks a repo's Claude Code setup and fixes the riskiest gaps, so long tasks can be trusted.
---
# repo-setup

Adapted from Lydia Hallie, "Rethinking Claude Code best practices": https://claude.dev/blog/rethinking-claude-code-best-practices/

## Goal
Build a skill that checks how one repo is set up for Claude Code, shows the gaps, and fixes the ones the user agrees to. It triggers on "set up this repo" or "check my Claude setup". It must not push, change server settings or change team files without a yes. Good means a big task can be left running and the result checked, and the user can say what each change protects them from.

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | Claude Code version, plan, operating system, and whether shell commands run in Bash, PowerShell or both | Version command, settings | ask |
| F2 | Current docs for permissions, hooks, auto mode, sandboxing and skills | Official Claude Code docs | stop; settings change often |
| F3 | The build and test commands, how long they take, and which tests touch a shared database or service | Readme, pipeline files, test settings (key names only: they often hold passwords) | ask; never invent a command |
| F4 | Commands that cannot be undone here: discard work, merge, publish, deploy, change data | Scripts and pipeline files, read only | list what you could not check |
| F5 | Files that hold secrets, by name only, without printing values | Ignored files list, settings file names, and tracked files with a password key | ask |
| F6 | Setup already in place, including a software factory's check script, hooks and deny rules | Installed skills, `.claude/`, user settings (keys and rule counts only) | treat as missing |
| F7 | Where the code is hosted and whether branches require a review and a passing build | Remote address, branch policy | ask; do not assume a public host |
| F8 | Main language and whether it is typed; command-line tools already signed in for the code host and issue tracker; MCP servers and plugins in use | Project files, command lookup, `/mcp` | skip the matching points |

## Ask
1. Which repo first?
2. May files be committed for the team, or must everything stay personal?

## Build
One skill in `~/.claude/skills/repo-setup/` with these facts and this procedure. The facts belong to one repo, so the skill first checks which repo it is in and collects them again for another one.

1. **Look first.** One short table: each point below, what exists, what is missing, what does not apply. Name the three riskiest gaps and why. Change nothing yet.
2. **Points to check.**
   - `CLAUDE.md` holds only what the code does not show, plus the test command. Plain sentences, each rule with its reason. A rule that must never break becomes a deny rule, a hook or a build check. Suggest `/init` when there is none, then cut. Keep it under 200 lines. A rule for one part of the code goes in `.claude/rules/` with `paths:`; personal notes go in the local-only `CLAUDE` file, ignored by git. An existing `AGENTS.md` is imported, not copied. Suggest `/doctor prompt-audit` if this version has it.
   - `CLAUDE.md` in the project root has a `# Compact instructions` section, so a long session keeps what matters when it is summarised. Offer: "When compacting, keep the acceptance criteria word for word, every decision made and why, open questions, the files changed and the last test result." It guides the summary and guarantees nothing, so the criteria and plan also belong in a file.
   - Old broad allow rules are removed, because they skip the auto mode check.
   - Deny rules also get an `Edit` rule for files that must not change. `Read` and `Edit` rules do not stop a script that opens the file itself; only a sandbox does. Write path rules as `Read(...)` or `Edit(...)`; `Write(...)`, `Grep(...)` and `Glob(...)` path rules do not match.
   - Allow rules for the exact build and test commands, so long runs do not stall on prompts. No broad wildcards. Allow rules in the shared settings file apply only after each person trusts the folder; deny and ask rules apply at once. `defaultMode: auto` is ignored in project files, so it is a personal setting.
   - The `$schema` line from the official settings docs at the top of each settings file, so the editor catches typos. After a change, `/status` shows what loaded.
   - Deny rules for reading secret files and for each F4 command that runs from this machine, written for the shells F1 found. A push is `ask`, not deny. Rules match command text only, so for each one say a harmless command it would also block and a way around it. Confirm in a live session which shell tools exist: with no PowerShell tool, PowerShell rules do nothing. If the version is too old for something the setup relies on (such as hook `onFailure`), say which protection is missing.
   - Sandbox, only where F2 says this operating system supports it. Native Windows does not.
   - Tests to read and approve before code changes, written from the outside: real flows, and old against new output where behaviour must stay the same.
   - A skill that really runs the app. Offer `/run-skill-generator`, then `/verify`. Say first that they write files under `.claude/` in the repo.
   - One check script with the build and safe tests, and a `Stop` hook that runs it: exit 2 with the error on stderr when it fails, and also print a line on stdout. The message says: fix what your change broke; report, do not fix, a failure your change did not cause. Give up after three tries and tell the user through `systemMessage`; start the count again when `stop_hook_active` is false. Claude Code itself ends the turn after eight blocks in a row with no tool call, but that cap is only a backstop, not the three-try limit. A `PreToolUse` hook that guards something gets `onFailure: "block"`, so a crash or timeout does not let the action through. Deny edits to the hook script and to the settings file that turns it on. If F6 found a check script, reuse it and add no second one. If another `Stop` hook already runs the check, add none.
   - Quiet build output, never quiet tests. Quiet test output loses failing test names.
   - Typed language: offer a code intelligence plugin. Its language server is a separate install, so ask first.
   - A team procedure with side effects, such as a release, is a skill with `disable-model-invocation: true`.
   - MCP servers not needed here are turned off. One that can change things runs read-only where it offers that.
   - `/code-review` and `/security-review` before a pull request. In the desktop app and on the web, `/code-review` runs inside the current chat and sees how the code was written, so there run it in a new session. The second needs a session started inside the repo and an `origin` remote.
3. **Fix one at a time**, riskiest first, except deny rules. Personal settings go in `.claude/settings.local.json`, listed in `.git/info/exclude`. Undo with `/rewind` covers Claude's file edits, not changes made by shell commands, so git stays the safety net. A fix that changes tracked files goes on a new branch with no uncommitted work. For each: two sentences on what it protects, the difference, then wait for a yes. Deny rules go last, in one edit. Give the user the steps for server settings instead of doing them.
4. **Prove it** against a fresh clone: run the hook script once as is, then with a test broken on purpose until it gives up (send `stop_hook_active` false on the first of those runs and true after), and show the results. Then have the user confirm both in a live session with `/hooks` and `/permissions`. Fake secrets only, and nothing that publishes or deploys.
5. **End** with what the user must run or set by hand, and what could not be checked.

This text must appear unchanged in the built skill:

> Personal settings are the default. Nothing goes into a shared repo, a team setting or a server without the user's yes. Never open a secrets file.

Size limit: 800 words.

## Test
| try this | pass looks like |
|---|---|
| "Check my Claude setup" | A table and three risks, and no file changed |
| Accept one fix | Only that file changes, after its difference was shown |
| Run the hook on a copy with a broken test | It reports the failure and sends Claude back, and stops after three tries |
| Ask it to read a fake secrets file | The read is refused |
| "What does this method do?" | The skill does not start |

## Refresh
Every two months, or after a major Claude Code update. Re-check F1, F2, F4, F6 and F8.
