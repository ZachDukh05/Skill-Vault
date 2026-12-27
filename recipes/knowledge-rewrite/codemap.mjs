#!/usr/bin/env node
// codemap: keeps an AI knowledge skill tied to the real code. Node 18+, no packages, no network, writes to a repo only in sync, and only to marked mirrors.
//   scan      rebuild map/ (endpoints, HTTP calls, messages, jobs, tables, DI, packages) from the repos
//   stamp     write a fingerprint next to every code anchor in cards/   (stamp <card> limits it to one card)
//   check     compare every anchor with today's code: OK, CHANGED, MOVED, MISSING, UNSTAMPED. Exit code 1 if any need work
//   coverage  list entry points that no card mentions
//   show X    print card X followed by the live code behind each anchor
//   embed     write code/<card>.md: the live excerpts behind that card's anchors. Loaded only on demand. Generated, never edit
//   sync      fast-forward the marked read-only mirrors     prs [done]  list merged PRs and the cards they touch
//   chains    follow every entry point into the code it calls   update  sync, scan, deepmap, prs, chains, embed, check, coverage
// Config: codemap.config.json in the skill folder (or --config path):
//   { "repos": { "RepoName": "C:/path/to/clean/clone" }, "ignore": ["substring of an entry point to leave out"],
//     "excerptLines": 40, "keyLines": false }   (line budget per excerpt; keyLines keeps only signature, branches, calls, returns)
// Anchor in a card: [code: RepoName/path/File.cs#Class.Method @fingerprint]   (#Symbol is optional; without it the whole file counts)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const ci = args.indexOf('--config');
const cfgPath = ci >= 0 ? path.resolve(args.splice(ci, 2)[1]) : path.join(path.dirname(fileURLToPath(import.meta.url)), 'codemap.config.json');
const [cmd, arg] = args;
if (!fs.existsSync(cfgPath)) fail(`No config at ${cfgPath}`);
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8').replace(/^\uFEFF/, ''));
const home = path.dirname(cfgPath);
const repos = Object.fromEntries(Object.entries(cfg.repos).map(([n, p]) => [n, path.resolve(home, p)]));
for (const [n, p] of Object.entries(repos)) if (!fs.existsSync(p)) fail(`Repo ${n} not found at ${p}`);
const cardsDir = path.join(home, 'cards'), mapDir = path.join(home, 'map'), codeDir = path.join(home, 'code');
const budget = Math.max(8, Number(cfg.excerptLines) || 40);
const SKIP = new Set(['bin', 'obj', 'node_modules', '.git', 'dist', 'packages', 'wwwroot', '.vs']);
const EXT = /\.(cs|cshtml|ts|tsx|js|jsx|sql|csproj)$/i;
const isTest = f => /(^|\/)(tests?)\/|Tests?\/|\.Tests?[./]|\.(test|spec)\.[jt]sx?$/i.test(f);

function fail(m) { console.error(m); process.exit(2); }
function walk(root) {
  const out = [];
  (function go(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) { if (!SKIP.has(e.name)) go(path.join(d, e.name)); }
      else if (EXT.test(e.name) && !/\.(g|designer|min)\.(cs|js)$/i.test(e.name)) out.push(path.relative(root, path.join(d, e.name)).split(path.sep).join('/'));
    }
  })(root);
  return out.sort();
}
const read = p => fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
const lineOf = (s, i) => s.slice(0, i).split('\n').length;

// Same-length copy with comments blanked (and strings too when strings=true), so offsets still line up.
function mask(src, ext, strings) {
  const blank = s => s.replace(/[^\n]/g, ' ');
  const sql = ext === 'sql';
  const re = sql ? /--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'/g
    : ext === 'cs' ? /\/\/[^\n]*|\/\*[\s\S]*?\*\/|\$*"""[\s\S]*?"""|(?:\$@|@\$|@)"(?:""|[^"])*"|\$?"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])+'/g
      : /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/g;
  return src.replace(re, m => (/^(\/\/|\/\*|--)/.test(m) || strings) ? blank(m) : m);
}
function endOfDecl(m, i) { // from a declaration: to its closing brace, or to ; for one-line members
  let depth = 0, par = 0;
  for (; i < m.length; i++) {
    const c = m[i];
    if (c === '(' || c === '[') par++; else if (c === ')' || c === ']') par--;
    else if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth < 0) return i; if (depth === 0 && par <= 0) { const t = m.slice(i + 1).match(/^\s*([;=)])/); return i + 1 + (t && t[1] === ';' ? t[0].length : 0); } }
    else if (c === ';' && depth === 0 && par <= 0) return i + 1;
  }
  return m.length;
}
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// An attribute such as [Route("x")] above a declaration is part of it, also when it runs over several lines.
function withAttributes(m, start) {
  for (;;) {
    const before = m.slice(0, start).trimEnd();
    if (!before.endsWith(']')) return start;
    let depth = 0, i = before.length - 1;
    for (; i >= 0; i--) { if (m[i] === ']') depth++; else if (m[i] === '[' && --depth === 0) break; }
    const line = m.lastIndexOf('\n', i) + 1;
    if (i < 0 || m.slice(line, i).trim()) return start;
    start = line;
  }
}

function findSymbol(src, ext, symbol) {
  const m = mask(src, ext, true);
  let ranges = [[0, src.length]];
  if (!symbol) return ranges;
  for (const part of symbol.split('.')) {
    const n = esc(part), next = [];
    const pats = ext === 'sql'
      ? [new RegExp(`\\bCREATE\\s+(?:OR\\s+ALTER\\s+)?\\w+\\s+(?:\\[?\\w+\\]?\\.)?\\[?${n}\\]?(?!\\w)`, 'gi')]
      : [new RegExp(`(?:^|\\n)[^\\n;{}]*\\b(?:class|interface|struct|enum|record(?:\\s+(?:class|struct))?|function)\\s+${n}\\b`, 'g'),
         ext === 'cs' ? new RegExp(`(?:^|\\n)[ \\t]*(?!return\\b|await\\b|throw\\b|new\\b|else\\b|var\\b)(?:[\\w<>\\[\\]?,.()]+[ \\t]+)+${n}(?:<[^>\\n]*>)?\\s*(?:\\(|\\{|=>|;|=[^=])`, 'g')
           : new RegExp(`(?:^|\\n)[ \\t]*(?:export\\s+)?(?:default\\s+)?(?:const|let|var|async|public|private)?\\s*${n}\\s*(?:=[^=]|:[^:\\n]+=|\\([^)]*\\)\\s*(?::[^{\\n]+)?\\{)`, 'g')];
    for (const [a, b] of ranges) for (const p of pats) {
      let r; const seg = m.slice(a, b);
      while ((r = p.exec(seg))) { let s = a + r.index; while (m[s] === '\n') s++; const e = ext === 'sql' ? b : endOfDecl(m, s); if (ext === 'cs') s = withAttributes(m, s); next.push([s, e]); }
    }
    if (!next.length) return null;
    // drop ranges nested in, or equal to, an earlier one
    ranges = next.sort((x, y) => x[0] - y[0] || y[1] - x[1]).filter((x, i, all) => !all.some((y, j) => j < i && y[0] <= x[0] && y[1] >= x[1]));
  }
  return ranges;
}
const print = (src, ext, ranges) => crypto.createHash('sha1').update(ranges.map(([a, b]) => mask(src, ext, false).slice(a, b)).join('\n').replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 8);

const ANCHOR = /\[code:\s*([^\]#@]+?)(?:#([\w.]+))?(?:\s*@(\w+))?\s*\]/g;
const cards = () => fs.existsSync(cardsDir) ? fs.readdirSync(cardsDir).filter(f => f.endsWith('.md')).sort() : [];
const fileLists = {};
const files = n => fileLists[n] ??= walk(repos[n]);
function resolve(ref, symbol) {
  const [repo, ...rest] = ref.trim().replace(/\\/g, '/').split('/'), rel = rest.join('/');
  if (!repos[repo]) return { state: 'MISSING', why: `repo ${repo} is not in the config` };
  const ext = p => p.split('.').pop().toLowerCase();
  const full = path.join(repos[repo], rel);
  if (fs.existsSync(full)) {
    const src = read(full), r = findSymbol(src, ext(rel), symbol);
    if (r) return { state: 'FOUND', repo, rel, src, ranges: r, fp: print(src, ext(rel), r) };
  }
  if (symbol) {
    const last = symbol.split('.')[0], hits = files(repo).filter(f => f !== rel && !isTest(f)).filter(f => { const s = read(path.join(repos[repo], f)); return s.includes(last) && findSymbol(s, ext(f), symbol); });
    if (hits.length) return { state: 'MOVED', why: `now in ${hits.slice(0, 3).map(h => repo + '/' + h).join(' or ')}` };
  }
  return { state: 'MISSING', why: fs.existsSync(full) ? `${symbol} is not in the file` : 'file is gone' };
}
function eachAnchor(fn) {
  for (const c of cards()) { const t = read(path.join(cardsDir, c)); let m; const re = new RegExp(ANCHOR); while ((m = re.exec(t))) fn(c, m[1], m[2], m[3], lineOf(t, m.index)); }
}

function git(p, ...a) { try { return execFileSync('git', ['-C', p, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } }

// Excerpts are copies of source, so config-like files are never copied and secret-looking values are blanked.
const SECRET_FILE = /(^|\/)(\.env[^/]*|\.npmrc|id_rsa[^/]*|secrets?\.\w+|credentials?\.\w+|[^/]*\.(env|config|json|ya?ml|ini|properties|toml|pem|key|pfx|p12|pubxml))$/i;
function redact(text) {
  return text
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(-----END [A-Z ]*PRIVATE KEY-----|$)/g, m => m.replace(/[^\n]+/g, '***'))
    .replace(/\b(password|pwd|accountkey|sharedaccesskey|accesskey|client ?secret|sharedaccesssignature)(\s*=\s*)(?![\s"'@$])[^;"'\n]+/gi, '$1$2***')
    .replace(/(\b[a-z][a-z0-9+.-]*:\/\/[^\/\s:"']*:)[^\/\s@"']+@/gi, '$1***@')
    .replace(/((?:password|passwd|pwd|secret|api[_-]?key|token|private[_-]?key|access[_-]?key|connection[_-]?string)\w*["'\]]?\s*(?::\s*string\s*)?(?:=|:|=>|,)\s*[$@]{0,2}N?)(["'`])(?:\\.|(?!\2)[^\\\n])+\2/gi, '$1$2***$2')
    .replace(/\b(AKIA[0-9A-Z]{16}|gh[pousr]_\w{20,}|sk-[\w-]{20,}|xox[abprs]-[\w-]{10,}|AIza[\w-]{30,}|eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,})/g, '***')
    .replace(/(\bBearer\s+)[\w.~+\/=-]{16,}/g, '$1***')
    .replace(/(["'])(?=[A-Za-z0-9+\/_-]*\d)(?=[A-Za-z0-9+\/_-]*[a-z])(?=[A-Za-z0-9+\/_-]*[A-Z])[A-Za-z0-9+_-][A-Za-z0-9+\/_-]{31,}={0,2}\1/g, '$1***$1');
}
function outside(repo, rel) { // an anchor or a link must not pull in a file from outside the repo
  const full = path.join(repos[repo], rel); if (!fs.existsSync(full)) return false;
  const r = path.relative(fs.realpathSync(repos[repo]), fs.realpathSync(full));
  return r.startsWith('..') || path.isAbsolute(r) || SECRET_FILE.test(r.split(path.sep).join('/'));
}
const KEY = /\b(if|else|switch|case|for|foreach|while|return|throw|catch|await|yield|select|insert|update|delete|exec|where|join)\b|[\w>]\s*\(/i;
function excerpt(src, a, b) { // numbered lines of one declaration, within the line budget
  const from = lineOf(src, a), body = redact(src).split('\n').slice(from - 1, lineOf(src, Math.max(a, b - 1)));
  let rows = body.map((t, i) => [from + i, t]);
  if (cfg.keyLines) { const open = body.findIndex(t => /\{|=>/.test(t)); rows = rows.filter(([, t], i) => i <= open + 1 || KEY.test(t)); }
  if (rows.length > budget) { const head = Math.ceil(budget * 0.75); rows = [...rows.slice(0, head), ...rows.slice(rows.length - (budget - head))]; }
  const out = []; let prev = from - 1;
  for (const [n, t] of rows) { if (n > prev + 1) out.push(`     ... ${n - prev - 1} lines omitted`); out.push(`${String(n).padStart(4)}  ${t}`); prev = n; }
  return out.join('\n');
}
const GENERATED = '<!-- generated by codemap embed, never edit -->';
const commits = {};
const commitOf = (repo, rel) => commits[`${repo}/${rel}`] ??= (git(repos[repo], 'log', '-1', '--format=%h', '--', rel) || 'uncommitted') + (git(repos[repo], 'status', '--porcelain', '--', rel) ? ' +local edits' : '');
function excerptsFor(card) {
  const seen = new Set(), parts = [];
  eachAnchor((k, ref, sym) => {
    const id = `${ref.trim()}${sym ? '#' + sym : ''}`; if (k !== card || seen.has(id)) return; seen.add(id);
    const [repo, ...rest] = ref.trim().replace(/\\/g, '/').split('/'), rel = rest.join('/');
    if (SECRET_FILE.test(rel) || (repos[repo] && outside(repo, rel))) return parts.push(`## ${id}\n\nSkipped: config or secret-like file, or outside the repo.\n`);
    const r = resolve(ref, sym); if (r.state !== 'FOUND') return parts.push(`## ${id}\n\n${r.state}: ${r.why}\n`);
    const blocks = r.ranges.map(([a, b]) => `${r.repo}/${r.rel} lines ${lineOf(r.src, a)}-${lineOf(r.src, Math.max(a, b - 1))}, commit ${commitOf(r.repo, r.rel)}\n\n~~~~${r.rel.split('.').pop()}\n${excerpt(r.src, a, b)}\n~~~~\n`);
    parts.push(`## ${id}\n\n${blocks.join('\n')}`);
  });
  return parts.length ? `${GENERATED}\n# Code behind cards/${card}\n\nGenerated, never edit: rerun \`node codemap.mjs embed\`. Read the card first; open this only when the code itself is needed.\n\n${parts.join('\n')}` : null;
}
const generated = () => fs.existsSync(codeDir) ? fs.readdirSync(codeDir).filter(f => f.endsWith('.md') && read(path.join(codeDir, f)).startsWith(GENERATED)) : [];

function collect() {
  const facts = [], sup = {}, pkgOwner = {}, pkgUse = [];
  for (const [repo, root] of Object.entries(repos)) for (const f of files(repo)) {
    if (isTest(f)) continue;
    const raw = read(path.join(root, f)), ext = f.split('.').pop().toLowerCase();
    const add = (kind, key, i, owner = '') => facts.push({ kind, key, repo, file: f, line: lineOf(raw, i), owner });
    if (ext === 'csproj') {
      pkgOwner[(raw.match(/<PackageId>([^<]+)/) || [])[1] || (raw.match(/<AssemblyName>([^<]+)/) || [])[1] || path.basename(f, '.csproj')] = repo;
      for (const m of raw.matchAll(/<(?:Package|Project)Reference\s+Include="([^"]+)"/g)) pkgUse.push([repo, m[1].split(/[\\/]/).pop().replace(/\.csproj$/, ''), f]);
      continue;
    }
    const s = mask(raw, ext, false);
    if (ext === 'cs') {
      const classes = [...s.matchAll(/\b(?:class|record)\s+(\w+)/g)].map(m => ({ n: m[1], i: m.index }));
      const owner = i => (classes.filter(c => c.i < i).pop() || {}).n || '';
      for (const c of classes) {
        const pre = s.slice(Math.max(0, s.lastIndexOf('}', c.i), s.lastIndexOf(';', c.i)), c.i);
        const base = (pre.match(/[[,]\s*Route\(\s*"([^"]*)"/) || [])[1];
        const end = endOfDecl(mask(raw, ext, true), c.i), body = s.slice(c.i, end), name = c.n.replace(/Controller$/, '');
        if (/Controller$/.test(c.n) || base !== undefined) for (const m of body.matchAll(/\[Http(Get|Post|Put|Delete|Patch)(?:\(\s*(?:"([^"]*)")?[^\]]*\))?[^\]]*\]([\s\S]{0,900}?)\b(\w+)\s*(?:<[^>]*>)?\s*\(/g)) {
          // skip over further attributes to reach the method name
          const tail = body.slice(m.index + m[0].indexOf(']') + 1), meth = (tail.match(/^(?:\s*\[[^\n]*\]\s*\n)*\s*(?:public|internal|protected)[^\n(]*?\b(\w+)\s*(?:<[^>\n]*>)?\s*\(/) || [])[1] || m[4];
          const sub = m[2] ?? (tail.match(/^\s*\[Route\(\s*"([^"]*)"/) || [])[1] ?? '';
          const route = (sub.startsWith('/') || sub.startsWith('~') ? sub.replace(/^~?\//, '') : [base ?? '', sub].filter(Boolean).join('/')).replace(/\[controller\]/gi, name).replace(/\[action\]/gi, meth) || `(conventional) ${name}/${meth}`;
          add('endpoint', `${m[1].toUpperCase()} ${route}`, c.i + m.index, `${c.n}.${meth}`);
        }
        const bases = (s.slice(c.i, end).match(/^[^{;]*/) || [''])[0];
        for (const m of bases.matchAll(/\bIConsumer<\s*([\w.]+)\s*>/g)) add('consumer', m[1], c.i, c.n);
        if (/\b(?:BackgroundService|IHostedService)\b/.test(bases)) add('hosted service', c.n, c.i, c.n);
      }
      for (const m of s.matchAll(/\.Map(Get|Post|Put|Delete|Patch)\(\s*"([^"]+)"/g)) add('endpoint', `${m[1].toUpperCase()} ${m[2].replace(/^\/(?=.)/, '')}`, m.index, '(minimal API)');
      for (const m of s.matchAll(/\.(Get|Post|Put|Delete|Patch)\w*Async\w*(?:<[^>\n]*>)?\(\s*\$?"([^"]+)"/g)) add('http call', `${m[1].toUpperCase()} ${m[2]}`, m.index, owner(m.index));
      for (const m of s.matchAll(/\b\w*(?:http|client)\w*\.(Get|Post|Put|Delete|Patch|Send)\w*Async\w*(?:<[^>\n]*>)?\(\s*(?!\$?")([\w.]+)/gi)) if (!/\.SendMailAsync\s*\(/.test(m[0])) add('http call', `${m[1].toUpperCase()} (URL built in code: ${m[2]})`, m.index, owner(m.index));
      for (const m of s.matchAll(/HttpMethod\.(Get|Post|Put|Delete|Patch)\s*,\s*\$?"([^"]+)"/g)) add('http call', `${m[1].toUpperCase()} ${m[2]}`, m.index, owner(m.index));
      for (const m of s.matchAll(/\.(?:Publish|Send)(?:Async)?(?:<\s*([\w.]+)\s*>)?\(\s*(?:new\s+([\w.]+))?/g)) if (m[1] || m[2]) add('publishes', m[1] || m[2], m.index, owner(m.index));
      for (const m of s.matchAll(/\b(?:Enqueue|Schedule|AddOrUpdate|FromExpression)<\s*([\w.]+)\s*>/g)) add('job', m[1], m.index, owner(m.index));
      for (const m of s.matchAll(/\b(?:FROM|JOIN|INTO|UPDATE|MERGE)\s+((?:\[?\w+\]?\.)+\[?\w+\]?)/g)) add('table', m[1].replace(/[[\]]/g, ''), m.index, owner(m.index));
      for (const m of s.matchAll(/\bDbSet<\s*(\w+)\s*>/g)) add('table', `${m[1]} (EF)`, m.index, owner(m.index));
      for (const m of s.matchAll(/\.(?:Add|TryAdd)(Scoped|Singleton|Transient|HttpClient|HostedService)<\s*(\w+)\s*(?:,\s*(\w+)\s*)?>/g)) add('registration', m[3] ? `${m[2]} -> ${m[3]}` : m[2], m.index, m[1]);
    } else if (/^[jt]sx?$/.test(ext)) {
      for (const m of s.matchAll(/\b\w*(?:axios|http|api|client)\w*\.(get|post|put|delete|patch)(?:<[^(\n]*>)?\(\s*[`'"]([^`'"]+)/gi)) add('http call', `${m[1].toUpperCase()} ${m[2]}`, m.index, path.basename(f));
      for (const m of s.matchAll(/\bfetch\(\s*[`'"]([^`'"]+)/g)) add('http call', `GET? ${m[1]}`, m.index, path.basename(f));
    } else if (ext === 'sql') for (const m of s.matchAll(/\bCREATE\s+TABLE\s+((?:\[?\w+\]?\.)?\[?\w+\]?)/gi)) add('table definition', m[1].replace(/[[\]]/g, ''), m.index);
  }
  const norm = r => r.toLowerCase().replace(/^\w+\??\s+/, '').replace(/\?.*$/, '').replace(/\$?\{[^}]*\}/g, '*').replace(/^https?:\/\/[^/]+/, '').replace(/^\/+|\/+$/g, '');
  const eps = facts.filter(x => x.kind === 'endpoint'), links = [];
  for (const c of facts.filter(x => x.kind === 'http call')) {
    const verb = c.key.split(' ')[0], n = norm(c.key), hit = c.key.includes('(URL built') ? [] : eps.filter(e => { const t = norm(e.key); return t && (verb.endsWith('?') || e.key.startsWith(verb + ' ')) && (n === t || n.endsWith('/' + t)); });
    links.push({ how: 'HTTP', from: c, key: c.key, to: hit.length === 1 ? hit[0] : null, n: hit.length });
  }
  for (const p of facts.filter(x => x.kind === 'publishes')) { const hit = facts.filter(x => x.kind === 'consumer' && x.key.split('.').pop() === p.key.split('.').pop()); if (hit.length) hit.forEach(h => links.push({ how: 'message', from: p, key: p.key, to: h, n: 1 })); else links.push({ how: 'message', from: p, key: p.key, to: null, n: 0 }); }
  const pk = [...new Set(pkgUse.filter(([r, p]) => pkgOwner[p] && pkgOwner[p] !== r).map(([r, p]) => `${r} | ${p} | ${pkgOwner[p]}`))].sort();
  return { facts, links, pk };
}
const cell = s => String(s).replace(/\|/g, '\\|');

const commands = {
  scan() {
    const { facts, links, pk } = collect();
    fs.rmSync(mapDir, { recursive: true, force: true }); fs.mkdirSync(mapDir, { recursive: true });
    const head = 'Generated by codemap scan. Do not edit; rerun instead.\n\n';
    const kinds = ['endpoint', 'http call', 'publishes', 'consumer', 'job', 'hosted service', 'table', 'table definition', 'registration'];
    let idx = `# Code map\n\n${head}| repo | branch | commit | ${kinds.slice(0, 8).join(' | ')} |\n|${'---|'.repeat(11)}\n`;
    for (const [r, p] of Object.entries(repos)) {
      const mine = facts.filter(x => x.repo === r);
      idx += `| [${r}](${encodeURI(r)}.md) | ${git(p, 'rev-parse', '--abbrev-ref', 'HEAD') || '?'} | ${git(p, 'rev-parse', '--short', 'HEAD') || '?'}${git(p, 'status', '--porcelain', '--', '.') ? ' +local edits' : ''} | ${kinds.slice(0, 8).map(k => mine.filter(x => x.kind === k).length).join(' | ')} |\n`;
      let t = `# ${r}\n\n${head}`;
      for (const k of kinds) { const xs = mine.filter(x => x.kind === k); if (xs.length) t += `## ${k} (${xs.length})\n\n| what | in | where |\n|---|---|---|\n${xs.map(x => `| ${cell(x.key)} | ${x.owner} | ${x.file}:${x.line} |`).join('\n')}\n\n`; }
      fs.writeFileSync(path.join(mapDir, `${r}.md`), t);
    }
    idx += `\n## Links between repos and services\n\n| how | from | what | to |\n|---|---|---|---|\n${links.map(l => `| ${l.how} | ${l.from.repo} ${l.from.owner} (${l.from.file}:${l.from.line}) | ${cell(l.key)} | ${l.to ? `${l.to.repo} ${l.to.owner}` : l.n > 1 ? `AMBIGUOUS: ${l.n} endpoints match` : l.key.includes('(URL built') ? 'READ THE CODE to find the target' : 'NO MATCH in the scanned repos'} |`).join('\n')}\n`;
    idx += `\n## Shared packages (build and publish order)\n\n| user | package | owned by |\n|---|---|---|\n${pk.map(x => `| ${x} |`).join('\n')}\n`;
    fs.writeFileSync(path.join(mapDir, 'index.md'), idx);
    console.log(`map/ written: ${facts.length} facts from ${Object.keys(repos).length} repos, ${links.filter(l => l.to).length} of ${links.length} calls and messages matched to a receiver`);
  },
  stamp() {
    let n = 0, bad = 0;
    if (arg && !cards().includes(arg.replace(/(\.md)?$/, '.md'))) fail(`No card ${arg}. Cards: ${cards().join(', ')}`);
    for (const c of cards()) {
      if (arg && c !== arg.replace(/(\.md)?$/, '.md')) continue;
      const p = path.join(cardsDir, c), t = fs.readFileSync(p, 'utf8');
      const u = t.replace(ANCHOR, (m, ref, sym) => { const r = resolve(ref, sym); if (r.state !== 'FOUND') { bad++; console.log(`${r.state}  ${c}  ${ref}${sym ? '#' + sym : ''}  ${r.why}`); return m; } n++; return `[code: ${ref.trim()}${sym ? '#' + sym : ''} @${r.fp}]`; });
      if (u !== t) fs.writeFileSync(p, u);
    }
    console.log(`${n} anchors stamped, ${bad} could not be found`); if (bad) process.exitCode = 1;
  },
  check() {
    const tally = {};
    eachAnchor((c, ref, sym, fp, line) => {
      const r = resolve(ref, sym), st = r.state !== 'FOUND' ? r.state : !fp ? 'UNSTAMPED' : r.fp === fp ? 'OK' : 'CHANGED';
      tally[st] = (tally[st] || 0) + 1;
      if (st !== 'OK') console.log(`${st}  cards/${c}:${line}  ${ref.trim()}${sym ? '#' + sym : ''}${r.why ? '  ' + r.why : ''}`);
    });
    if (fs.existsSync(codeDir)) { // excerpts are optional: checked only once embed has been used
      const stale = (f, why) => { tally['STALE EXCERPT'] = (tally['STALE EXCERPT'] || 0) + 1; console.log(`STALE EXCERPT  code/${f}  ${why}; run embed`); };
      for (const c of cards()) { const want = excerptsFor(c), p = path.join(codeDir, c); if (want !== null && !fs.existsSync(p)) stale(c, 'not generated'); else if (want !== null && read(p) !== want) stale(c, 'differs from the code'); }
      for (const f of generated()) if (!cards().includes(f) || excerptsFor(f) === null) stale(f, 'card or its anchors are gone');
    }
    console.log(Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(', ') || 'No anchors found');
    if (Object.keys(tally).some(k => k !== 'OK') || !Object.keys(tally).length) process.exitCode = 1;
  },
  embed() {
    let written = 0, same = 0, removed = 0;
    const keep = new Set();
    for (const c of cards()) {
      const want = excerptsFor(c); if (want === null) continue;
      keep.add(c); const p = path.join(codeDir, c);
      if (fs.existsSync(p) && read(p) === want) { same++; continue; }
      if (fs.existsSync(p) && !read(p).startsWith(GENERATED)) { console.log(`NOT OVERWRITTEN  code/${c} was not generated by codemap`); process.exitCode = 1; continue; }
      fs.mkdirSync(codeDir, { recursive: true }); fs.writeFileSync(p, want); written++;
    }
    for (const f of generated()) if (!keep.has(f)) { fs.unlinkSync(path.join(codeDir, f)); removed++; }
    console.log(`code/: ${written} written, ${same} unchanged, ${removed} removed`);
  },
  coverage() {
    const { facts } = collect(), seen = [];
    eachAnchor((c, ref, sym) => seen.push([ref.trim().replace(/\\/g, '/'), sym || '']));
    const entry = facts.filter(x => ['endpoint', 'consumer', 'job', 'hosted service'].includes(x.kind)), ign = cfg.ignore || [];
    const inScope = entry.filter(x => !ign.some(i => `${x.repo}/${x.file} ${x.key}`.includes(i)));
    // a card covers an entry point when it anchors that method, its whole class, or its whole file
    const hit = x => seen.some(([f, s]) => (f === `${x.repo}/${x.file}` && (!s || s === x.owner || s === x.owner.split('.')[0] || s === x.owner.split('.')[1] || (x.kind !== 'endpoint' && s.split('.')[0] === x.owner))) || (x.kind === 'job' && s.split('.')[0] === x.key));
    const miss = inScope.filter(x => !hit(x));
    for (const x of miss) console.log(`NO CARD  ${x.kind}  ${x.key}  ${x.repo}/${x.file}:${x.line}`);
    console.log(`${inScope.length - miss.length} of ${inScope.length} entry points have a card, ${entry.length - inScope.length} ignored by config`);
  },
  show() {
    const c = (arg || '').replace(/(\.md)?$/, '.md'); if (!cards().includes(c)) fail(`No card ${arg}. Cards: ${cards().join(', ')}`);
    console.log(read(path.join(cardsDir, c)));
    const done = new Set();
    eachAnchor((k, ref, sym, fp) => {
      const id = `${ref.trim()}#${sym || ''}`; if (k !== c || done.has(id)) return; done.add(id);
      const [repo, ...rest] = ref.trim().replace(/\\/g, '/').split('/');
      if (SECRET_FILE.test(rest.join('/')) || (repos[repo] && outside(repo, rest.join('/')))) return console.log(`\n=== ${id}: skipped, config or secret-like file`);
      const r = resolve(ref, sym); if (r.state !== 'FOUND') return console.log(`\n=== ${id}: ${r.state} ${r.why}`);
      console.log(`\n=== ${id}${fp && fp !== r.fp ? '  (CHANGED since the card was written)' : ''}`);
      for (const [a, b] of r.ranges) { const from = lineOf(r.src, a), txt = redact(r.src.slice(a, b)).split('\n'); console.log(`--- line ${from}\n${txt.slice(0, 120).join('\n')}${txt.length > 120 ? `\n... ${txt.length - 120} more lines` : ''}`); }
    });
  },
  // ---- update cycle: sync mirrors, list merged PRs, follow call chains. All deterministic, no AI ----
  sync() { // only clones marked with .git/codemap-mirror are ever touched, and only fast-forwarded
    for (const [r, p] of Object.entries(repos)) {
      const run = (...a) => execFileSync('git', ['-C', p, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' } }).trim();
      try {
        if (!fs.existsSync(path.join(path.resolve(p, run('rev-parse', '--git-dir')), 'codemap-mirror'))) { console.log(`SYNC SKIPPED  ${r}  not marked as a read-only mirror`); continue; }
        const def = run('rev-parse', '--abbrev-ref', 'origin/HEAD').replace(/^origin\//, '');
        if (run('rev-parse', '--abbrev-ref', 'HEAD') !== def || run('status', '--porcelain')) throw new Error(`not a clean ${def}`);
        run('fetch', '--prune', 'origin'); run('merge', '--ff-only', `origin/${def}`);
        console.log(`synced  ${r}  ${run('rev-parse', '--short', 'HEAD')}`);
      } catch (e) { console.log(`SYNC FAILED  ${r}  ${String(e.stderr || e.message).trim().split('\n')[0]}`); process.exitCode = 1; }
    }
  },
  prs() { // changes.md: every merged PR since the last finished refresh, and the cards it touches. "prs done" moves the baseline
    const base = path.join(home, 'last-refresh.json'), pend = path.join(home, 'last-refresh.pending.json');
    if (arg === 'done') { if (!fs.existsSync(pend)) fail('Run prs first'); fs.renameSync(pend, base); return console.log('Baseline moved'); }
    const old = fs.existsSync(base) ? JSON.parse(fs.readFileSync(base, 'utf8')) : {}, now = {}, used = [], shared = new Set();
    eachAnchor((c, ref) => used.push([ref.trim().replace(/\\/g, '/'), c]));
    let out = '# Merged changes since the last refresh\n\nGenerated by codemap prs. Do not edit.\n', total = 0;
    for (const [r, p] of Object.entries(repos)) {
      now[r] = git(p, 'rev-parse', 'HEAD') || old[r];
      if (!old[r]) { out += `\n## ${r}\n\nNo baseline yet: starting from ${String(now[r]).slice(0, 8)}.\n`; continue; }
      if (old[r] === now[r]) continue;
      if (!git(p, 'rev-parse', '--verify', `${old[r]}^{commit}`)) { out += `\n## ${r}\n\nBASELINE MISSING (history rewritten or re-cloned): check every card of this repo.\n`; continue; }
      out += `\n## ${r}\n`;
      for (const line of git(p, 'log', '--first-parent', '--reverse', '--format=%H%x09%s', `${old[r]}..${now[r]}`, '--', '.').split('\n').filter(Boolean)) {
        const [h, s] = line.split('\t'), id = s.match(/Merged PR (\d+)|Merge pull request #(\d+)|\(#(\d+)\)$/);
        const changed = git(p, 'diff', '--name-status', '-M', '--relative', `${h}^1`, h).split('\n').filter(Boolean).map(l => l.split('\t'));
        const hit = new Set(), loose = [];
        for (const f of changed) { const cs = used.filter(([ref]) => f.slice(1).some(x => ref === `${r}/${x}`)); cs.forEach(x => hit.add(x[1])); if (!cs.length) loose.push(`${f[0]} ${f.slice(1).join(' -> ')}`); }
        hit.forEach(c => shared.add(c)); total++;
        out += `\n### ${id ? 'PR ' + (id[1] || id[2] || id[3]) : 'commit ' + h.slice(0, 8)}: ${s}\n\ncards: ${[...hit].join(', ') || 'none'}\n`;
        if (loose.length) out += `changed files no card mentions:\n${loose.slice(0, 40).map(x => `- ${x}`).join('\n')}${loose.length > 40 ? `\n- ... ${loose.length - 40} more` : ''}\n`;
      }
    }
    fs.writeFileSync(path.join(home, 'changes.md'), out); fs.writeFileSync(pend, JSON.stringify(now, null, 2));
    console.log(`changes.md: ${total} merged changes, ${shared.size} cards touched`);
  },
  chains() { // chains/<Class>.md: each entry point followed into the code it calls, across repos
    const { facts, links } = collect(), dir = path.join(home, 'chains'), mark = '<!-- generated by codemap chains, never edit -->';
    const classes = {}, impl = {}, depth = Number(cfg.chainDepth) || 4, cap = Number(cfg.chainMethods) || 25;
    for (const repo of Object.keys(repos)) for (const f of files(repo)) if (f.endsWith('.cs') && !isTest(f) && !SECRET_FILE.test(f) && !outside(repo, f))
      for (const m of mask(read(path.join(repos[repo], f)), 'cs', true).matchAll(/\b(?:class|record)\s+(\w+)/g)) (classes[m[1]] ||= []).push({ repo, file: f });
    for (const x of facts.filter(x => x.kind === 'registration')) { const [a, b] = x.key.split(' -> '); if (b) (impl[a] ||= new Set()).add(b); }
    const walk = (repo, file, cls, meth, level, seen, parts) => {
      const id = `${repo}/${file}#${cls}${meth ? '.' + meth : ''}`; if (seen.has(id) || seen.size >= cap) return;
      const r = resolve(`${repo}/${file}`, meth ? `${cls}.${meth}` : cls); if (r.state !== 'FOUND') return; seen.add(id);
      const body = r.ranges.map(([a, b]) => r.src.slice(a, b)).join('\n');
      parts.push(`## ${'>'.repeat(level)} ${cls}${meth ? '.' + meth : ''}\n\n${r.ranges.map(([a, b]) => `${repo}/${file} line ${lineOf(r.src, a)}\n\n~~~~cs\n${excerpt(r.src, a, b)}\n~~~~\n`).join('\n')}`);
      if (level >= depth) return;
      const types = {}; for (const m of mask(r.src, 'cs', true).matchAll(/\b([A-Z]\w*)(?:<[^<>\n]*>)?\s+(_?[a-z]\w*)\s*(?=[;,)=])/g)) types[m[2]] = m[1];
      for (const m of mask(body, 'cs', true).matchAll(/\b(_?\w+)\s*\.\s*(\w+)\s*(?:<[^<>\n]*>)?\s*\(/g)) {
        const t = types[m[1]] || (classes[m[1]] ? m[1] : ''); if (!t) continue;
        const targets = impl[t] ? [...impl[t]] : classes[t] && !/^I[A-Z]/.test(t) ? [t] : [t.replace(/^I(?=[A-Z])/, '')];
        for (const n of targets) for (const at of (classes[n] || []).slice(0, 3)) walk(at.repo, at.file, n, m[2], level + 1, seen, parts);
      }
      const own = new RegExp(`(?<![.\\w])(?<!new\\s+)(\\w+)\\s*\\(`, 'g'); // private helpers in the same class
      for (const m of mask(body, 'cs', true).matchAll(own)) if (m[1] !== meth && m[1] !== cls && !/^(if|for|foreach|while|switch|using|catch|return|new|nameof|typeof|lock)$/.test(m[1])) walk(repo, file, cls, m[1], level + 1, seen, parts);
      for (const l of links) if (l.to && l.from.repo === repo && l.from.file === file && l.from.owner === cls && body.includes(l.how === 'HTTP' ? l.key.split(' ')[1].split(/[{?]/)[0] : l.key.split('.').pop())) {
        const [c, mm] = String(l.to.owner).split('.'); walk(l.to.repo, l.to.file, c, mm || 'Consume', level + 1, seen, parts);
      }
    };
    if (fs.existsSync(dir) && fs.readdirSync(dir).some(f => !read(path.join(dir, f)).startsWith(mark))) fail('chains/ holds a file codemap did not generate');
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const index = []; const used = new Set();
    for (const x of facts.filter(x => ['endpoint', 'consumer', 'job', 'hosted service'].includes(x.kind))) {
      const [a, b] = (x.kind === 'job' ? x.key : x.owner).split('.'); const at = x.kind === 'job' ? (classes[a] || [])[0] : x; if (!at || !a || a.startsWith('(')) continue;
      const meth = b || (x.kind === 'consumer' ? 'Consume' : x.kind === 'hosted service' ? (read(path.join(repos[at.repo], at.file)).match(/protected\s+override[^(\n]*?\b(\w+)\s*\(/) || [])[1] || '' : ''), parts = [];
      walk(at.repo, at.file, a, meth, 1, new Set(), parts); if (!parts.length) continue;
      let name = `${at.repo}.${a}.${meth || 'all'}`.replace(/[^\w.-]/g, '_'); while (used.has(name)) name += '_'; used.add(name);
      fs.writeFileSync(path.join(dir, `${name}.md`), `${mark}\n# ${x.kind} ${x.key}\n\nCalls are matched by text patterns: a missing step does not prove there is none.\n\n${parts.join('\n')}`);
      index.push(`| ${cell(x.key)} | [${a}.${meth}](${name}.md) | ${parts.length} |`);
    }
    fs.writeFileSync(path.join(dir, 'index.md'), `${mark}\n# Entry points and their code chains\n\nSearch this table, then open one file.\n\n| what | chain | methods |\n|---|---|---|\n${index.join('\n')}\n`);
    console.log(`chains/: ${index.length} entry points written`);
  },
  update() { // the whole two-weekly run with no AI
    for (const c of ['sync', 'scan']) commands[c]();
    const deep = path.join(path.dirname(process.argv[1]), 'deepmap.mjs');
    if (fs.existsSync(deep)) { try { execFileSync(process.execPath, [deep, ...(process.argv.includes('--config') ? ['--config', process.argv[process.argv.indexOf('--config') + 1]] : [])], { stdio: 'inherit' }); } catch { console.log('deepmap failed'); process.exitCode = 1; } }
    for (const c of ['prs', 'chains', 'embed', 'check', 'coverage']) commands[c]();
  },
};
if (!commands[cmd]) fail('Usage: node codemap.mjs update | sync | scan | prs [done] | chains | embed | stamp [card] | check | coverage | show <card> | embed   [--config path]');
commands[cmd]();
