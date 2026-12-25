# Two hooks to write

A hook is a script Claude Code runs itself. Write both in a scripting language already installed, outside every repo, and check the current hooks docs for the format.

## 1. Tests pass before the builder hands back
Add a `Stop` hook to the frontmatter of `builder` (in an agent file it fires when that agent finishes). It runs the check script for the repo the agent is in.

- A run with zero tests, or with every test skipped, is a fail. Read the counts from the runner's output.
- Pass: exit 0. Fail: exit 2 with the real error on stderr, which sends the agent back. If that text holds "No such file" or "can't open", exit 2 may not block: print `{"decision":"block","reason":"<the error>"}` on stdout and exit 0 instead. Say in the message: fix what your change broke; if you did not change the code the failure is in, do not edit it, report it and stop.
- If another `Stop` hook already runs this check (such as one from `repo-setup`), the two count retries separately. Say so, and let the main-chat hook pass when the builder has just given up on the same failure.
- In auto mode, Claude Code 2.1.271 or later lets a subagent deliver its report (`SubagentHandback`) before this hook runs. From 2.1.353 `SubagentStop` may be able to block a handback report; retest before relying on it. So the report is never proof: `verifier` runs the check again.
- Allow 3 retries, counted per run. In the third send-back, tell the agent to begin its final report with "CHECKS STILL FAIL" if it cannot fix it. Then let it stop and show that message to the user. It must not be able to loop.
- No check script for the folder: exit 0 and say nothing was checked.
- It runs only the check script, so only unit tests and confirmed non-production targets.
- A timeout does not block, so set it longer than the slowest build and test run.

## 2. No changing data through a database tool
A `PreToolUse` hook in the user settings, matching the shell tools and every MCP tool that takes SQL (F9).

- First decide whether the call reaches a database at all. A shell command that runs no database client passes, whatever words it holds. A client named inside another shell's argument (`cmd /c`, `powershell -Command`, `bash -c`) counts as running one: look inside those quoted arguments too, and block when you cannot read the SQL.
- For SQL, let through only statements that start with SELECT or WITH and hold none of these as whole words: DROP, TRUNCATE, DELETE, UPDATE, ALTER, INSERT, MERGE, CREATE, GRANT, DENY, REVOKE, EXEC, EXECUTE, INTO, BACKUP, RESTORE, SHUTDOWN, KILL, DBCC, BULK, DISABLE, ENABLE, RECONFIGURE, USE, SEND, RECEIVE, WRITETEXT, UPDATETEXT, NEXT VALUE FOR, or a name starting sp_ or xp_. Statements need no semicolon between them, so search the whole text. This blocks stored procedures. Ignore comments (they can nest) and quoted values in plain queries. Block a client call whose SQL is not on the command line, such as piped or redirected input. If AI may not read database rows, block a SELECT that reads a table or calls a database function.
- Block a database target that is not a known DEV or QA one (F9), and any call where the target cannot be told.
- Block database commands that run a script file.
- If the script itself fails or cannot read its input, block: exit 2, and set `"onFailure": "block"` on the hook (Claude Code 2.1.295 or later), or a crash or timeout lets the call through.
- The permission rules already deny the usual database command-line tools. This hook is for the database tools and other clients those rules miss.

**It only reads text, so it catches slips, not a determined workaround.** SQL run by another program or script, commands built from pieces and tools it does not know about get through. A database login that can only read is the real protection.

## Before turning either on
Try it with made-up input and then once in a live session on a harmless sample, never against a real database. Show the user each case and result, including one that should pass, and turn it on only after a yes. The live try needs a new session: until it is done, record it as not verified.
