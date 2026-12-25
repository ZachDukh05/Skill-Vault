#!/usr/bin/env node
// build_story_pdfs.mjs <story.json> [--out dir] [--plan plan.md]
// Builds the reviewer PDF and the private author PDF from one content file plus the real git diff.
// No packages needed. Needs git, and Edge or Chrome to print (or set BROWSER to its path).
import { readFileSync, writeFileSync, existsSync, rmSync, mkdirSync } from "node:fs";
import { join, resolve, dirname, basename } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

// House rules. Change them here if your examples differ.
const REVIEW_LABEL = "Design & Implementation Plan";
const PRIVATE_LABEL = "PRIVATE VERSION";
const PRIVATE_SUFFIX = "-PRIVATE";
const CHECKLIST_HEADING = "Verification & Rollout Checklist";
const MACHINE_PATH = /[A-Z]:[\\/]Users|(?<![\w.\/-])\/(home|Users)\/[\w.-]+\/|file:\/\/\/(home|Users)\//;
const BANNED_IN_REVIEW = [/\bAI\b/, /copilot|cursor AI|claude|\bLLM/i, /shareable|cheat ?sheet|private version/i, /\bpreviously\b/i, /base design|§/i, MACHINE_PATH];

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const outArg = opt("--out"), planArg = opt("--plan");
if (!args[0]) { console.error("Usage: node build_story_pdfs.mjs <story.json> [--out dir] [--plan plan.md]"); process.exit(1); }
const file = resolve(args[0]), here = dirname(file), outDir = resolve(outArg ?? here);
const d = JSON.parse(readFileSync(file, "utf8"));
const list = (x) => x ?? [];
const bad = [], warn = [];
const need = (o, keys, where) => keys.forEach((k) => { if (!o?.[k] || (Array.isArray(o[k]) && !o[k].length)) bad.push(`${where}: "${k}" is missing`); });
need(d, ["id", "title", "goal", "flow", "criteria", "untouched", "reused", "repos", "phases", "checklist"], "story.json");
if (bad.length) stop();
function stop() { console.error("Not built. Fix these first:\n- " + bad.join("\n- ")); process.exit(1); }

// ---------- the real diff ----------
function git(cwd, ...a) {
  const r = spawnSync("git", ["-c", "core.quotepath=off", "-c", "diff.noprefix=false", "-c", "diff.mnemonicPrefix=false", ...a], { cwd, encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status !== 0) { bad.push(`git ${a.join(" ")} failed in ${cwd}: ${(r.stderr || r.error?.message || "").trim()}`); return ""; }
  return r.stdout;
}
const files = new Map(); // "repo:path" -> { status, hunks: [[line,...]] }
for (const [repo, r] of Object.entries(d.repos)) {
  const cwd = resolve(here, r.path);
  for (const f of git(cwd, "ls-files", "--others", "--exclude-standard").split("\n").filter(Boolean))
    bad.push(`${repo}: new file not in the diff yet: ${f} (run "git add -N" on it, or ignore it)`);
  let cur = null, hunk = null;
  for (const line of git(cwd, "diff", "--no-color", "--no-ext-diff", "--no-renames", "--relative", "-U2", r.base).split("\n")) {
    if (/^diff --git /.test(line)) { cur = { status: "MODIFIED", hunks: [] }; hunk = null; const p = line.match(/ b\/(.+)$/)[1]; files.set(`${repo}:${p}`, cur); }
    else if (!cur) continue;
    else if (/^@@/.test(line)) { hunk = [line]; cur.hunks.push(hunk); }
    else if (!hunk) { if (/^new file/.test(line)) cur.status = "NEW"; if (/^deleted file/.test(line)) cur.status = "DELETED"; }
    else if (/^[ +-]/.test(line)) hunk.push(line.replace(/\r$/, ""));
  }
}
if (!files.size && !bad.length) bad.push("the diff is empty: check each repo's path and base");

// ---------- checks ----------
const steps = list(d.phases).flatMap((p) => list(p.steps));
const covered = new Map(); // key -> Set of hunk numbers
steps.forEach((s, i) => {
  s.no = String(i + 1).padStart(2, "0");
  const where = `step ${s.no}`, key = `${s.repo}:${s.file}`, f = files.get(key);
  need(s, ["repo", "file", "summary", "a", "b", "c", "say", "if_missing"], where);
  if (!f) { bad.push(`${where}: ${key} is not in the diff`); s.lines = []; s.status = ""; return; }
  s.status = f.status;
  const pick = s.hunks ?? f.hunks.map((_, n) => n + 1);
  const seen = covered.get(key) ?? covered.set(key, new Set()).get(key);
  if (!f.hunks.length && covered.get(key).size) bad.push(`${where}: ${key} already has a card`);
  for (const n of pick) {
    if (!f.hunks[n - 1]) bad.push(`${where}: ${key} has no hunk ${n} (it has ${f.hunks.length})`);
    else if (seen.has(n)) bad.push(`${where}: hunk ${n} of ${key} is already on another card`);
    else seen.add(n);
  }
  s.lines = pick.flatMap((n) => f.hunks[n - 1] ?? []);
  s.notesAt = new Map();
  for (const note of list(s.notes)) {
    const hits = s.lines.map((l, j) => (!/^@@/.test(l) && l.slice(1).includes(note.line) ? j : -1)).filter((j) => j >= 0);
    if (hits.length !== 1) bad.push(`${where}: note line "${note.line}" matches ${hits.length} diff lines, needs exactly 1`);
    else s.notesAt.set(hits[0], [...(s.notesAt.get(hits[0]) ?? []), note.note]);
  }
  if (s.lines.some((l) => /^[+-]/.test(l)) && !s.notesAt.size) bad.push(`${where}: no comments on the code`);
});
const skipped = new Map(list(d.skip).map((x) => [`${x.repo}:${x.file}`, x.reason]));
for (const [key, f] of files) {
  if (skipped.has(key)) continue;
  if (!covered.has(key)) { bad.push(`${key} changed but has no step card`); continue; }
  f.hunks.forEach((_, n) => { if (!covered.get(key).has(n + 1)) bad.push(`${key}: hunk ${n + 1} is on no card`); });
}
for (const k of skipped.keys()) if (!files.has(k)) bad.push(`skip: ${k} is not in the diff`);
list(d.criteria).forEach((c) => need(c, ["id", "requirement", "design"], `criterion ${c.id}`));
if (planArg) {
  const plan = readFileSync(resolve(planArg), "utf8");
  for (const s of steps) if (s.file && !plan.includes(basename(s.file))) bad.push(`plan: ${basename(s.file)} is in step ${s.no} but not in the plan. Update the plan first.`);
}

// ---------- pages ----------
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const txt = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>"); // `name` in the content shows as code
const bullets = (items) => items.map((x) => `<p class="b">&bull; ${txt(x)}</p>`).join("");
const isTest = (s) => /(^|\/)tests?(\/|\.)|Tests?\.\w+$|\.(test|spec)\.\w+$/i.test(s.file);
// A long change is cut into screen-sized pieces. Rows are estimated, so long lines that wrap count more than once.
const FIRST_ROWS = 32, NEXT_ROWS = 58;
const rows = (text) => Math.max(1, Math.ceil(String(text).length / 105));
function pieces(s) {
  const out = [[]];
  let used = 0;
  s.lines.forEach((l, j) => {
    const need = rows(l) + list(s.notesAt.get(j)).reduce((sum, n) => sum + rows(n), 0);
    if (used + need > (out.length === 1 ? FIRST_ROWS : NEXT_ROWS) && out.at(-1).length) { out.push([]); used = 0; }
    out.at(-1).push(j); used += need;
  });
  return out;
}
const block = (s, picked, part, of) => `<div class="code"><div class="codehead">Exact change &middot; red is old, green is new, &#8627; is a comment${of > 1 ? ` &middot; part ${part} of ${of}` : ""}</div>${picked.map((j) => {
  const l = s.lines[j], cls = /^@@/.test(l) ? "at" : l[0] === "+" ? "add" : l[0] === "-" ? "del" : "";
  return `<div class="l ${cls}">${esc(cls === "at" ? l.replace(/^(@@[^@]*@@).*/, "$1") : l)}</div>${list(s.notesAt.get(j)).map((n) => `<div class="note">&#8627; ${txt(n)}</div>`).join("")}`;
}).join("")}</div>`;
const noDiff = `<div class="code">No text diff (binary or mode change).</div>`;
const card = (s, priv) => {
  const parts = priv && s.lines.length ? pieces(s) : [[]];
  const more = parts.slice(1).map((p, i) => `<div class="step spill"><div class="pills"><span class="no">Step ${s.no}</span><span class="st">continued</span></div><div class="path">${esc(s.file)}</div>${block(s, p, i + 2, parts.length)}${i + 2 === parts.length ? asked(s) : ""}</div>`).join("");
  return `<div class="step"><div class="pills"><span class="no">Step ${s.no}</span><span class="repo">${esc(s.repo)}</span><span class="st">${s.status}</span></div>
<div class="path">${esc(s.file)}</div>${s.handoff ? `<div class="hand">&rarr; ${txt(s.handoff)}</div>` : ""}
<div class="sum">${txt(s.summary)}</div>
<p><b>[A] Role &amp; before:</b> ${txt(s.a)}</p><p><b>[B] What changes &amp; stays untouched:</b> ${txt(s.b)}</p><p><b>[C] Why this design:</b> ${txt(s.c)}</p>
${priv ? `<p class="say"><b>Say it out loud:</b> ${txt(s.say)}</p><p class="miss"><b>If this were missing:</b> ${txt(s.if_missing)}</p>${s.lines.length ? block(s, parts[0], 1, parts.length) : noDiff}${parts.length === 1 ? asked(s) : ""}` : ""}</div>${more}`;
};
const asked = (s) => s.ask ? `<p class="ask"><b>If asked in PR review:</b> ${txt(s.ask.q)} ${txt(s.ask.a)}</p>` : "";

function html(priv) {
  const footer = `${d.id} · ${d.title}`.replace(/["\\]/g, "");
  const tests = new Set(steps.filter(isTest).map((s) => `${s.repo}/${s.file}`)).size;
  const meta = [["Branch", d.branch], ["Repositories", Object.keys(d.repos).join(" → ")],
    ...(priv ? [["Footprint", `${files.size - tests} production · ${tests} test files`], ["Architecture pattern", d.pattern]] : [])].filter(([, v]) => v);
  return `<!doctype html><meta charset="utf-8"><title>${esc(d.id)}</title><style>
@page{size:A4;margin:12mm 11mm 15mm;@bottom-left{content:"${footer}";font:8pt Arial;color:#6b7280}@bottom-right{content:"${priv ? PRIVATE_LABEL : REVIEW_LABEL}  ·  -- " counter(page) " of " counter(pages) " --";font:8pt Arial;color:#6b7280}}
body{font:9.5pt/1.45 "Segoe UI",Arial,sans-serif;color:#1c2330;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
header{background:${priv ? "#4a1d1d" : "#152a5c"};color:#fff;border-radius:7px;padding:12px 14px} header h1{font-size:15pt;margin:3px 0} header .top{font-size:8pt;letter-spacing:.06em;display:flex;justify-content:space-between}
h2{font-size:12pt;border-bottom:2px solid #2b5cab;padding-bottom:2px;margin:16px 0 8px;break-after:avoid}
code{font-family:Consolas,monospace;background:#eef2f9;padding:0 3px;border-radius:3px;font-size:.92em} header code{background:#ffffff22}
.meta{display:flex;gap:7px;margin-top:8px}.meta div{flex:1;border:1px solid #d5dbe8;border-radius:6px;padding:5px 8px;overflow-wrap:anywhere}.meta b{display:block;font-size:7.5pt;color:#6b7280;text-transform:uppercase}
.goal{border-left:4px solid #2b5cab;background:#eef2f9;padding:7px 10px}
.flow,.outs{display:flex;gap:7px;margin-top:8px}.box{flex:1;border:1.5px solid #2b5cab;border-radius:6px;padding:6px;text-align:center;font-size:8.5pt}
.pass{border-color:#17803d;background:#ecfdf3}.fail{border-color:#b42318;background:#fef2f2}.system{border-color:#b7791f;background:#fffaeb}
table{border-collapse:collapse;width:100%} th,td{border:1px solid #d5dbe8;padding:4px 7px;text-align:left;vertical-align:top} th{background:#eef2f9} tr{break-inside:avoid}
.two{display:flex;gap:10px}.two>div{flex:1;border:1px solid #d5dbe8;border-radius:6px;padding:6px 10px}
p.b{margin:3px 0}
.phase{background:#1f2a44;color:#fff;border-radius:5px;padding:5px 9px;margin:10px 0 7px;break-inside:avoid;break-after:avoid}
.step{border:1px solid #cfd6e4;border-radius:7px;padding:8px 10px;margin-bottom:9px;break-inside:avoid} .step p{margin:5px 0} .spill{break-before:page}
.pills span{display:inline-block;font-weight:700;font-size:8pt;border-radius:4px;padding:1px 7px;margin-right:5px}.no{background:#111827;color:#fff}.repo{background:#dcfce7;color:#14532d}.st{background:#fef3c7;color:#78350f}
.path{font:bold 8.5pt Consolas,monospace;margin-top:4px;overflow-wrap:anywhere}.hand{color:#2b5cab;font-size:8.5pt}
.sum{border-left:3px solid #9aa4b8;background:#f6f7f9;padding:4px 8px;margin:6px 0}
.say{border-left:4px solid #2b5cab;background:#eef2f9;padding:4px 8px}.miss{border-left:4px solid #b7791f;background:#fffaeb;padding:4px 8px}.ask{background:#fef9c3;padding:4px 8px}
.code{border:1px solid #d9a400;border-radius:5px;font:7.8pt/1.4 Consolas,monospace;overflow:hidden}.codehead{background:#fef3c7;padding:2px 7px;font-weight:700}
.l{white-space:pre-wrap;overflow-wrap:anywhere;padding:0 7px;tab-size:4}.add{background:#dcfce7}.del{background:#fee2e2}.at{color:#6b7280;background:#f3f4f6}
.note{font:italic 7.8pt "Segoe UI",Arial;color:#1d4ed8;padding:0 7px 1px 28px}
</style>
<header><div class="top"><span>${esc(d.area ?? "")}</span><span>${priv ? PRIVATE_LABEL + " — PRIVATE" : REVIEW_LABEL.toUpperCase()}</span></div><h1>${esc(d.id)}: ${esc(d.title)}</h1><div>${txt(d.subtitle ?? "")}</div></header>
<div class="meta">${meta.map(([k, v]) => `<div><b>${k}</b>${esc(v)}</div>`).join("")}</div>
<h2>1. Business Goal &amp; End-to-End Flow</h2><div class="goal">${txt(d.goal)}</div>
<div class="flow">${list(d.flow).map((h, i) => `<div class="box"><b>${i + 1}. ${txt(h.title)}</b><br>${txt(h.text)}</div>`).join("")}</div>
<div class="outs">${list(d.outcomes).map((o) => `<div class="box ${o.kind}"><b>${txt(o.title)}</b><br>${txt(o.text)}</div>`).join("")}</div>
<h2>2. Acceptance Criteria Walkthrough</h2><table><tr><th>AC</th><th>Requirement</th><th>How the design satisfies it</th></tr>${list(d.criteria).map((c) => `<tr><td><b>${esc(c.id)}</b></td><td data-verbatim style="white-space:pre-line">${txt(c.requirement)}</td><td>${txt(c.design)}</td></tr>`).join("")}</table>
<h2>3. Reuse &amp; Architecture Alignment</h2><div class="two"><div><b>What stays untouched</b>${bullets(d.untouched)}</div><div><b>Existing patterns &amp; helpers reused</b>${bullets(d.reused)}</div></div>
<h2>4. File-by-File Flow (Steps 01–${String(steps.length).padStart(2, "0")})</h2>
${list(d.build_order).length ? `<p><b>Build and publish order:</b> ${d.build_order.map(txt).join(" &rarr; ")}</p>` : ""}
${list(d.phases).map((p) => `<div class="phase"><b>${txt(p.name)}</b><br>${txt(p.summary)}</div>${list(p.steps).map((s) => card(s, priv)).join("")}`).join("")}
<h2>5. ${CHECKLIST_HEADING}</h2>${bullets(d.checklist)}
${priv && skipped.size ? `<p>Changed files left off the cards: ${[...skipped].map(([k, r]) => `${esc(k)} (${esc(r)})`).join("; ")}</p>` : ""}`;
}

if (bad.length) stop();
const review = html(false);
const textOf = (page) => page.replace(/<style>[\s\S]*?<\/style>/, "").replace(/<[^>]+>/g, " ");
// Acceptance criteria are quoted word for word, so their wording is not scanned. Machine paths are, everywhere.
const whole = textOf(review), worded = textOf(review.replace(/<td data-verbatim[\s\S]*?<\/td>/g, " "));
for (const re of BANNED_IN_REVIEW) { const plain = re === MACHINE_PATH ? whole : worded, m = plain.match(re); if (m) bad.push(`reviewer PDF would contain "${m[0]}" near: ${plain.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, " ")}`); }
if (bad.length) stop();

const env = process.env, pf = [env["ProgramFiles(x86)"], env.ProgramFiles, env.LOCALAPPDATA].filter(Boolean);
const browser = [env.BROWSER,
  ...pf.flatMap((p) => [join(p, "Microsoft/Edge/Application/msedge.exe"), join(p, "Google/Chrome/Application/chrome.exe")]),
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/chromium", "/usr/bin/google-chrome", "/usr/bin/microsoft-edge"].find((p) => p && existsSync(p));
if (!browser) { console.error("No Edge or Chrome found. Set BROWSER to its path."); process.exit(2); }
mkdirSync(outDir, { recursive: true });
for (const [suffix, page] of [["", review], [PRIVATE_SUFFIX, html(true)]]) {
  const stem = join(outDir, `${d.id}-plan-and-flow${suffix}`);
  writeFileSync(stem + ".html", page);
  rmSync(stem + ".pdf", { force: true });
  const flags = ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--disable-background-networking", "--disable-component-update", `--print-to-pdf=${stem}.pdf`, pathToFileURL(stem + ".html").href];
  if (process.getuid?.() === 0) flags.unshift("--no-sandbox");
  const run = spawnSync(browser, flags, { encoding: "utf8", timeout: 120000 });
  if (!existsSync(stem + ".pdf")) { console.error(`Printing failed, see ${stem}.html\n${run.stderr || run.error}`); process.exit(2); }
  rmSync(stem + ".html");
  console.log(stem + ".pdf");
}
console.log(`${steps.length} steps, ${files.size} changed files, same cards in both PDFs.`);
warn.forEach((w) => console.log("Note: " + w));
