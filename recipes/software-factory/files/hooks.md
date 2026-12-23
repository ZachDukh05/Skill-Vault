# Two hooks to write

A hook is a script Claude Code runs itself. Write both in a scripting language already installed, outside every repo, and check the current hooks docs for the format.

## 1. Tests pass before the builder hands back
Add a `Stop` hook to the frontmatter of `builder` (in an agent file it fires when that agent finishes). It runs the check script for the repo the agent is in.

- Pass: exit 0. Fail: exit 2 with the real error on stderr, which sends the agent back.
- Allow 3 retries, counted per run, then let it stop with a clear "checks still fail" message. It must not be able to loop.
- No check script for the folder: exit 0 and say nothing was checked.
- It runs only the check script, so only unit tests and confirmed non-production targets.
- A timeout does not block, so set it longer than the slowest build and test run.

## 2. No changing data through a database tool
A `PreToolUse` hook in the user settings, matching the shell tools and every MCP tool that takes SQL (F9).

- Block DROP, TRUNCATE, DELETE, UPDATE, ALTER, INSERT, MERGE and running a stored procedure. Ignore comments and quoted values in plain queries.
- Block a database target that is not a known DEV or QA one (F9), and any call where the target cannot be told.
- Block database commands that run a script file.
- If the script itself fails or cannot read its input, block.
- The permission rules already deny the usual database command-line tools. This hook is for the database tools and other clients those rules miss.

**It only reads text, so it catches slips, not a determined workaround.** SQL run by another program or script, commands built from pieces and tools it does not know about get through. A database login that can only read is the real protection.

## Before turning either on
Try it with made-up input and then once in a live session on a harmless sample, never against a real database. Show the user each case and result, including one that should pass, and turn it on only after a yes.
