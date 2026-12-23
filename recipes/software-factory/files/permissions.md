# Safety rules for Claude Code

Merge these into `~/.claude/settings.json`, keeping rules that are already there. They apply to the main chat and to every agent.

- **allow:** runs without a prompt, so the factory can work without stopping.
- **ask:** Claude must get a yes each time, even in auto mode.
- **deny:** Claude cannot run it.

```json
{
  "permissions": {
    "additionalDirectories": [
      "~/claude-work"
    ],
    "allow": [
      "Read(~/claude-work/**)",
      "Edit(~/claude-work/**)"
    ],
    "ask": [
      "Bash(git push *)",
      "PowerShell(git push *)",
      "Bash(git * push *)",
      "PowerShell(git * push *)",
      "Bash(gh pr create *)",
      "PowerShell(gh pr create *)",
      "Bash(gh pr merge *)",
      "PowerShell(gh pr merge *)",
      "Bash(az repos pr create *)",
      "PowerShell(az repos pr create *)",
      "Bash(az repos pr update *)",
      "PowerShell(az repos pr update *)",
      "Bash(git merge *)",
      "PowerShell(git merge *)",
      "Bash(git rebase *)",
      "PowerShell(git rebase *)",
      "Bash(git * push)",
      "PowerShell(git * push)"
    ],
    "deny": [
      "Bash(git reset --hard *)",
      "PowerShell(git reset --hard *)",
      "Bash(git clean *)",
      "PowerShell(git clean *)",
      "Bash(npm publish *)",
      "PowerShell(npm publish *)",
      "Bash(sqlcmd *)",
      "PowerShell(sqlcmd *)",
      "Bash(Invoke-Sqlcmd *)",
      "PowerShell(Invoke-Sqlcmd *)"
    ]
  }
}
```

Change `~/claude-work` if the work folder is somewhere else. Then add to `allow`, using exact text and no wildcard before the program name:

- each build command and unit test command, for `Bash` or `PowerShell`, whichever runs it
- each ticket, pipeline, log or database tool that only reads, as `mcp__<server>__<tool>`
- if a code map is installed, its update, scan, check and show commands

Never allow a test command that connects to a database or service unless it is confirmed to be a non-production one.

Add `deny` lines in the same shape for the commands this workspace uses to publish packages, deploy and change database schemas. A script is denied only as typed, so for each of those scripts also deny the `powershell -File <script>` and `pwsh -File <script>` forms, and never allow `powershell *` or `bash *` as a whole.

Add one `deny` line for each ticket, pipeline or database tool that changes something, written as `mcp__<server>__<tool>`.

Allow rules are shared by every chat, not only the factory, so keep them narrow.

These rules match the usual way a command is typed. They can be dodged, so they are not a wall. The real protection is a database login that can only read.
