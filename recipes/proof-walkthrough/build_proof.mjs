#!/usr/bin/env node
// build_proof.mjs <run folder>  : checks steps.json against the folder, then writes proof.pdf.
// No packages needed. Prints with an installed Edge or Chrome (or set BROWSER to its path).
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, rmSync } from "node:fs";
import { join, resolve, extname } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const dir = resolve(process.argv[2] ?? ".");
const d = JSON.parse(readFileSync(join(dir, "steps.json"), "utf8"));
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const list = (x) => x ?? [];
const RESULTS = ["PASS", "FAIL", "NOT TESTED"];
const bad = [];

// ---------- checks: the PDF is not built if the record and the folder disagree ----------
const need = (obj, keys, where) => keys.forEach((k) => { if (!obj[k]) bad.push(`${where}: "${k}" is missing`); });
need(d, ["title", "environment", "date", "build", "story", "route", "criteria", "scenarios", "inputs", "outputs", "questions", "not_proven"].filter((k) => !Array.isArray(d[k])), "steps.json");
const inIds = new Set(list(d.inputs).map((i) => i.id)), outIds = new Set(list(d.outputs).map((o) => o.id));
const stepNos = [], passSteps = new Set(), shots = new Set(), usedIn = {}, madeBy = {};
let n = 0;
for (const k of ["criteria", "scenarios"]) if (!list(d[k]).length) bad.push(`steps.json: "${k}" is empty`);
if (list(d.questions).length < 5) bad.push(`steps.json: "questions" has ${list(d.questions).length}, needs at least 5`);
for (const sc of list(d.scenarios)) {
  need(sc, ["name", "why", "result"], `scenario ${sc.name}`);
  if (!RESULTS.includes(sc.result)) bad.push(`scenario ${sc.name}: result must be ${RESULTS.join(", ")}`);
  if (sc.result !== "NOT TESTED" && !list(sc.steps).length) bad.push(`scenario ${sc.name}: ${sc.result} needs at least one step`);
  for (const s of list(sc.steps)) {
    s.no = ++n; stepNos.push(n);
    if (sc.result === "PASS") passSteps.add(n);
    need(s, ["screen", "do", "why", "see", "say", "image"], `step ${n}`);
    if (s.image) { shots.add(s.image); if (!existsSync(join(dir, s.image))) bad.push(`step ${n}: no file ${s.image}`); }
    for (const id of list(s.inputs)) { inIds.has(id) ? (usedIn[id] ??= []).push(n) : bad.push(`step ${n}: unknown input ${id}`); }
    for (const id of list(s.outputs)) { outIds.has(id) ? (madeBy[id] ??= []).push(n) : bad.push(`step ${n}: unknown output ${id}`); }
  }
}
for (const c of list(d.criteria)) {
  if (!RESULTS.includes(c.result)) bad.push(`criterion ${c.id}: result must be ${RESULTS.join(", ")}`);
  if (c.result !== "NOT TESTED" && !list(c.steps).length) bad.push(`criterion ${c.id}: ${c.result} needs step numbers as evidence`);
  if (!c.how) bad.push(`criterion ${c.id}: "how" is missing`);
  for (const s of list(c.steps)) if (!stepNos.includes(s)) bad.push(`criterion ${c.id}: there is no step ${s}`);
  if (c.result === "PASS" && list(c.steps).length && !list(c.steps).some((s) => passSteps.has(s))) bad.push(`criterion ${c.id}: PASS needs a step from a PASS scenario`);
}
for (const [kind, items, used] of [["inputs", list(d.inputs), usedIn], ["outputs", list(d.outputs), madeBy]]) {
  const named = new Set();
  for (const it of items) {
    need(it, kind === "inputs" ? ["id", "what", "why_made", "expected"] : ["id", "purpose", "inside", "meaning"], `${kind} ${it.id}`);
    if (it.file) { named.add(it.file); if (!existsSync(join(dir, it.file))) bad.push(`${it.id}: no file ${it.file}`); }
    if (!used[it.id]) bad.push(`${it.id}: no step uses it`);
  }
  if (existsSync(join(dir, kind)))
    for (const f of readdirSync(join(dir, kind))) if (!named.has(`${kind}/${f}`)) bad.push(`${kind}/${f}: saved but not explained`);
}
if (existsSync(join(dir, "screenshots")))
  for (const f of readdirSync(join(dir, "screenshots"))) if (!shots.has(`screenshots/${f}`)) bad.push(`screenshots/${f}: not used by any step`);
if (bad.length) { console.error("Not built. Fix these first:\n- " + bad.join("\n- ")); process.exit(1); }

// ---------- page ----------
const img = (p) => `data:image/${extname(p).slice(1).replace("jpg", "jpeg")};base64,${readFileSync(join(dir, p)).toString("base64")}`;
const pill = (r) => `<span class="pill ${r.replace(" ", "")}">${r}</span>`;
const preview = (f) => {
  if (!f || !/\.(txt|csv|json|xml|log|md)$/i.test(f)) return "";
  const lines = readFileSync(join(dir, f), "utf8").split(/\r?\n/);
  return `<pre>${esc(lines.slice(0, 15).join("\n"))}${lines.length > 15 ? "\n... (first 15 lines)" : ""}</pre>`;
};
const rows = (pairs) => `<table class="kv">${pairs.filter(([, v]) => v).map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join("")}</table>`;
const fileCard = (it, body, stepsText) => `<div class="card"><h3>${esc(it.id)} &middot; ${esc(it.file ?? it.value)}</h3>
  <p class="meta">${stepsText}${it.file ? ` &middot; ${statSync(join(dir, it.file)).size.toLocaleString("en-US")} bytes` : ""}</p>${body}${preview(it.file)}</div>`;

const html = `<!doctype html><meta charset="utf-8"><title>${esc(d.title)}</title><style>
@page{size:A4;margin:14mm}
body{font:11pt/1.45 "Segoe UI",Arial,sans-serif;color:#1c2330;margin:0}
h1{font-size:20pt;margin:0 0 4px} h2{font-size:14pt;border-bottom:2px solid #2b5cab;padding-bottom:3px;margin:18px 0 10px} h3{font-size:12pt;margin:0 0 4px}
.banner{background:#fff3cd;border:1px solid #d9a400;padding:6px 10px;border-radius:4px;font-weight:600;margin:8px 0}
.meta{color:#5b6475;font-size:9.5pt;margin:2px 0 8px}
table{border-collapse:collapse;width:100%} th,td{border:1px solid #cfd6e4;padding:4px 7px;text-align:left;vertical-align:top} th{background:#eef2f9}
.kv th{width:22%}
.card{break-inside:avoid;margin:0 0 16px}
.step{break-before:page}
.shot{display:block;max-width:100%;max-height:120mm;margin:8px auto;border:1px solid #9aa4b8}
.say{border-left:4px solid #2b5cab;background:#eef2f9;padding:6px 10px;margin-top:8px}
.pill{font-weight:700;font-size:9pt;padding:1px 7px;border-radius:9px;color:#fff;background:#6b7280;white-space:nowrap}
.PASS{background:#17803d}.FAIL{background:#b42318}
pre{background:#f4f5f7;padding:6px 8px;font-size:8.5pt;white-space:pre-wrap;overflow-wrap:anywhere}
.newpage{break-before:page}
</style>
<h1>${esc(d.title)}</h1>
<div class="meta">Proof walkthrough &middot; ${esc(d.date)} &middot; tested on: ${esc(d.environment)} &middot; code: ${esc(d.build)}</div>
${d.banner ? `<div class="banner">${esc(d.banner)}</div>` : ""}
<h2>The story in plain words</h2>${esc(d.story).split("\n\n").map((p) => `<p>${p}</p>`).join("")}
<h2>How to get there</h2><p>${esc(d.route)}</p>
<h2>What was proven</h2>
<table><tr><th>Criterion</th><th>Result</th><th>Steps</th><th>How we know</th></tr>
${list(d.criteria).map((c) => `<tr><td><b>${esc(c.id)}</b> ${esc(c.text)}</td><td>${pill(c.result)}</td><td>${esc(list(c.steps).join(", "))}</td><td>${esc(c.how)}</td></tr>`).join("")}</table>
${list(d.words).length ? `<h2>Words you will say</h2><table>${d.words.map((w) => `<tr><th>${esc(w.term)}</th><td>${esc(w.meaning)}</td></tr>`).join("")}</table>` : ""}
<h2>The path at a glance</h2>
${list(d.scenarios).map((sc) => `<p><b>${esc(sc.name)}</b> ${pill(sc.result)}<br>${list(sc.steps).map((s) => `${s.no}. ${esc(s.do)}`).join("<br>")}</p>`).join("")}
${list(d.scenarios).map((sc) => list(sc.steps).map((s, i) => `<section class="step">
  ${i === 0 ? `<h2>${esc(sc.name)} ${pill(sc.result)}</h2><p>${esc(sc.why)}</p>` : `<div class="meta">${esc(sc.name)}</div>`}
  <div class="card"><h3>Step ${s.no} &middot; ${esc(s.screen)}</h3>
  ${rows([["You do", s.do], ["Why", s.why]])}
  <img class="shot" src="${img(s.image)}">
  ${rows([["You see", s.see], ["Under the hood", s.under], ["Files", [...list(s.inputs).map((x) => "input " + x), ...list(s.outputs).map((x) => "output " + x)].join(", ")]])}
  <div class="say"><b>Say it:</b> ${esc(s.say)}</div></div></section>`).join("")).join("")}
<h2 class="newpage">Inputs: what went in, and why</h2>
${list(d.inputs).map((i) => fileCard(i, rows([["What it is", i.what], ["Why it was made", i.why_made], ["Inside", i.inside], ["Expected", i.expected]]), "used in step " + usedIn[i.id].join(", "))).join("") || "<p>No inputs.</p>"}
<h2>Outputs: what came out, and what it means</h2>
${list(d.outputs).map((o) => fileCard(o, rows([["Purpose", o.purpose], ["Inside", o.inside], ["What it means", o.meaning]]), "from step " + madeBy[o.id].join(", "))).join("") || "<p>No outputs.</p>"}
<h2 class="newpage">Questions you may get</h2>
${list(d.questions).map((q) => `<div class="card"><h3>${esc(q.q)}</h3><p>${esc(q.a)}</p><div class="meta">Evidence: ${esc(q.evidence)}</div></div>`).join("")}
<h2>What this does not prove</h2>${list(d.not_proven).map((x) => `<p>&bull; ${esc(x)}</p>`).join("")}`;

const htmlPath = join(dir, "proof.html"), pdf = join(dir, "proof.pdf");
writeFileSync(htmlPath, html);
const env = process.env, pf = [env["ProgramFiles(x86)"], env.ProgramFiles, env.LOCALAPPDATA].filter(Boolean);
const browsers = [env.BROWSER,
  ...pf.flatMap((p) => [join(p, "Microsoft/Edge/Application/msedge.exe"), join(p, "Google/Chrome/Application/chrome.exe")]),
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/chromium", "/usr/bin/google-chrome", "/usr/bin/microsoft-edge"].filter((p) => p && existsSync(p));
if (!browsers.length) { console.error(`No Edge or Chrome found. Set BROWSER, or print ${htmlPath} to PDF by hand.`); process.exit(2); }
rmSync(pdf, { force: true });
const flags = ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--disable-background-networking", "--disable-component-update", `--print-to-pdf=${pdf}`, pathToFileURL(htmlPath).href];
if (process.getuid?.() === 0) flags.unshift("--no-sandbox");
const run = spawnSync(browsers[0], flags, { encoding: "utf8", timeout: 120000 });
if (!existsSync(pdf)) { console.error("Printing failed:\n" + (run.stderr || run.error)); process.exit(2); }
rmSync(htmlPath);
console.log(`${pdf}: ${n} steps, ${list(d.inputs).length} inputs, ${list(d.outputs).length} outputs`);
