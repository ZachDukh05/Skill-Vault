// Hooks for the do-story skill. Reads story status files, never changes anything.
// Usage: node do-story-hooks.mjs <plan-lock|review-check|remind> [story folder root]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const mode = process.argv[2];
const expand = (p) => (p === '~' || /^~[\\/]/.test(p) ? path.join(os.homedir(), p.slice(1)) : p);
const root = path.resolve(expand(process.argv[3] || '~/.claude/story-notes'));

// Makes two spellings of one Windows path compare equal (C:\x, c:/x, /c/x).
function norm(p, base) {
  if (process.platform === 'win32') p = p.replace(/^\/([a-zA-Z])(?=\/|$)/, '$1:');
  const full = path.resolve(base || '.', expand(p)).replace(/\\/g, '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? full.toLowerCase() : full;
}
const inside = (file, dir) => file === dir || file.startsWith(dir + '/');

// Every <root>/<story>/status.md as "key: value" lines, newest first.
function stories() {
  if (!fs.existsSync(root)) return [];
  const found = [];
  for (const name of fs.readdirSync(root)) {
    const file = path.join(root, name, 'status.md');
    if (!fs.existsSync(file)) continue;
    const s = { name, dir: path.join(root, name), file, time: fs.statSync(file).mtimeMs, repos: [] };
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*(?:[-*]\s+)?(story|plan|repo|step|build|review|handover|pr):\s*(.*?)\s*$/i);
      if (!m) continue;
      const key = m[1].toLowerCase();
      if (key === 'repo') s.repos.push(m[2]);
      else s[key] = m[2]; // a later line wins
    }
    found.push(s);
  }
  return found.sort((a, b) => b.time - a.time);
}
const is = (value, word) => (value || '').toLowerCase().startsWith(word);
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
const block = (text) => { process.stderr.write(text + '\n'); process.exitCode = 2; };

function planLock(input) {
  const target = input.tool_input?.file_path || input.tool_input?.notebook_path;
  if (!target) return;
  const cwd = input.cwd || process.cwd();
  const file = norm(target, cwd);
  if (inside(file, norm(root))) return; // notes and plan stay writable
  // The newest story that covers this file decides.
  const s = stories().find((x) => (x.repos.length ? x.repos : [cwd]).some((r) => inside(file, norm(r, cwd))));
  if (s && is(s.plan, 'waiting')) {
    block(`Plan lock: the plan for story ${s.name} is not approved, so ${target} was not changed. ` +
      `Show the plan and wait for the user's yes. Only if the user says to drop this story, write "plan: cancelled" in ${s.file}.`);
  }
}

function reviewCheck(input) {
  const s = stories()[0];
  if (!s || is(s.plan, 'cancelled') || !(is(s.build, 'done') || is(s.handover, 'done'))) return;
  const missing = [];
  if (!/closest existing code/i.test(read(path.join(s.dir, 'plan.md')))) missing.push('the reuse table in plan.md (step 3)');
  if (!read(path.join(s.dir, 'review.md')).trim() && !is(s.review, 'none')) missing.push('the fresh review saved as review.md (step 6)');
  if (!missing.length) return;
  const what = `Story ${s.name} is built but is missing ${missing.join(' and ')}.`;
  // Second try in a row: let Claude stop, and tell the user instead.
  if (input.stop_hook_active) process.stdout.write(JSON.stringify({ systemMessage: `do-story: ${what}` }));
  else block(`${what} Do it now. If no subagent can start, write "review: none - <why>" in ${s.file} and tell the user.`);
}

function remind(input) {
  const day = 24 * 60 * 60 * 1000;
  const recent = (s, days) => Date.now() - s.time < days * day;
  const open = (s) => !is(s.handover, 'done') && !is(s.plan, 'cancelled');
  const all = stories();
  const lines = [];
  if (input.source === 'compact') {
    const s = all.find((x) => open(x) && recent(x, 2));
    if (s) lines.push(`do-story: if this chat was working on story ${s.name}, it is at step ${s.step || 'unknown'}, plan ${s.plan || 'unknown'}. ` +
      `Before going on, reread story.md (acceptance criteria word for word), plan.md and status.md in ${s.dir}.`);
  } else {
    const s = all.find((x) => open(x) && recent(x, 7));
    if (s) lines.push(`do-story: story ${s.name} is unfinished. If the user wants to continue it, run the do-story skill for ${s.name} first, which turns its checks on.`);
    for (const p of all) {
      if (is(p.pr, 'waiting')) lines.push(`do-story: story ${p.name} is waiting for a pull request. Follow step 9 of the do-story skill.`);
      if (is(p.pr, 'watching')) lines.push(`do-story: story ${p.name} is being watched. Follow step 9 of the do-story skill.`);
    }
  }
  if (lines.length) process.stdout.write(lines.join('\n') + '\n');
}

try {
  const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  if (mode === 'plan-lock') planLock(input);
  else if (mode === 'review-check') reviewCheck(input);
  else if (mode === 'remind') remind(input);
  else block(`do-story-hooks: unknown mode ${mode}`);
} catch (e) {
  // A broken plan lock must not let edits through. The other two stay quiet.
  if (mode === 'plan-lock') block(`Plan lock could not run: ${e.message}`);
  else process.stderr.write(`do-story-hooks: ${e.message}\n`);
}
