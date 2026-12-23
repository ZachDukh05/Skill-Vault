#!/usr/bin/env node
// Looks after a Markdown vault. Node only, no packages. Changes nothing except Map.md, Wiki/Glossary.md and .vault/sources.json.
//   node vault.mjs map            rebuild Map.md and Wiki/Glossary.md from each note's front matter
//   node vault.mjs check          broken links, notes that share a name, missing summaries, sources that are gone
//   node vault.mjs stale          notes whose source files changed since the note was last checked
//   node vault.mjs stamp <note>   record that a note was just checked against its sources ("all" for every note)
// It works on the folder it sits in, or add --vault <folder>.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const args = process.argv.slice(2);
const at = args.indexOf('--vault');
const vault = path.resolve(at >= 0 ? args.splice(at, 2)[1] : path.dirname(fileURLToPath(import.meta.url)));
if (!fs.existsSync(path.join(vault, 'AGENTS.md'))) {
  console.error(`${vault} has no AGENTS.md, so it does not look like the vault.`);
  process.exit(1);
}
const stampsFile = path.join(vault, '.vault', 'sources.json');
// The BOM that Notepad and Windows PowerShell add would hide a note's front matter.
const read = file => fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

function list(folder = '') {
  return fs.readdirSync(path.join(vault, folder), { withFileTypes: true }).flatMap(entry => {
    const rel = path.posix.join(folder, entry.name);
    if (entry.name.startsWith('.')) return [];
    return entry.isDirectory() ? list(rel) : [rel];
  }).sort();
}

const unquote = value => value.trim().replace(/^(["'])(.*)\1$/, '$2');

// Reads the simple front matter this vault uses: "key: value", "key: [a, b]" and "- item" lists.
function front(text) {
  const block = text.match(/^---\n([\s\S]*?)\n---\n/);
  const meta = {};
  let key = null;
  for (const line of block ? block[1].split('\n') : []) {
    const item = line.match(/^\s*- (.*)$/);
    const pair = line.match(/^([\w-]+):\s*(.*)$/);
    if (item && key) meta[key] = [].concat(meta[key] || [], unquote(item[1]));
    else if (pair) {
      key = pair[1];
      const inline = pair[2].match(/^\[(.*)\]$/);
      meta[key] = inline ? inline[1].split(',').map(unquote).filter(Boolean) : unquote(pair[2]);
    }
  }
  return meta;
}

const title = rel => path.posix.basename(rel, '.md');
const generated = rel => ['Map.md', 'Wiki/Glossary.md'].includes(rel);
const notes = () => list().filter(rel => rel.endsWith('.md') && rel.includes('/') && !rel.startsWith('Templates/') && !generated(rel))
  .map(rel => { const text = read(path.join(vault, rel)); return { rel, text, meta: front(text) }; });

function map() {
  const terms = {}, groups = {};
  for (const { rel, text, meta } of notes()) {
    const also = [].concat(meta.aliases || []).filter(Boolean);
    if (rel.startsWith('Wiki/Glossary/')) {
      (terms[meta.topic || 'Other'] ||= []).push(`- [[${title(rel)}]]${also.length ? ` (${also.join(', ')})` : ''}: ${meta.summary || ''}`);
    } else if (!rel.startsWith('Me/Daily/')) {
      const size = Math.max(100, Math.round(text.length / 400) * 100);
      (groups[path.posix.dirname(rel)] ||= []).push(`- [[${title(rel)}]]: ${meta.summary || ''} (~${size} tokens)`);
    }
  }
  const write = (rel, head, sections) => {
    const body = Object.keys(sections).sort().map(name => `\n## ${name}\n${sections[name].join('\n')}\n`).join('');
    fs.mkdirSync(path.dirname(path.join(vault, rel)), { recursive: true });
    fs.writeFileSync(path.join(vault, rel), `${head}\n${body}`);
  };
  write('Wiki/Glossary.md', '# Glossary\nOne line per term, written by a script. Search it, do not read it whole.', terms);
  write('Map.md', '# Map\nEvery note except the terms in [[Glossary]], written by a script. Sizes are rough.', groups);
  console.log(`${Object.values(terms).flat().length} terms, ${Object.values(groups).flat().length} other notes`);
}

function check() {
  const files = list(), problems = [], names = {};
  for (const rel of files) (names[path.posix.basename(rel).replace(/\.md$/, '').toLowerCase()] ||= []).push(rel);
  for (const same of Object.values(names)) if (same.length > 1) problems.push(`same name twice: ${same.join(' and ')}`);
  for (const rel of files.filter(f => f.endsWith('.md'))) {
    const text = read(path.join(vault, rel)).replace(/```[\s\S]*?```|`[^`\n]*`/g, '');
    for (const [, link] of text.matchAll(/\[\[([^\]\n]+)\]\]/g)) {
      const target = path.posix.basename(link.split('|')[0].split('#')[0].trim()).replace(/\.md$/, '').toLowerCase();
      if (target && !names[target]) problems.push(`broken link [[${target}]] in ${rel}`);
    }
  }
  for (const { rel, meta } of notes()) {
    if (rel.startsWith('Wiki/') && !meta.summary) problems.push(`no summary: ${rel}`);
    for (const ref of unwatched(meta)) problems.push(`not a full path, so never checked: ${ref} in ${rel}`);
    for (const source of sources(meta)) if (hash(source) === 'gone') problems.push(`source is gone: ${source} in ${rel}`);
  }
  console.log(problems.length ? problems.join('\n') : 'all OK');
}

// "ref" holds full paths of files the note is based on. "file::word" watches only the lines with that word, which suits
// one big glossary file. Anything that is not a full path (a ticket id, a URL) is skipped.
const sources = meta => [].concat(meta.ref || []).filter(ref => ref && path.isAbsolute(ref));
// A relative or "~" path looks watched but is not, so check reports it.
const unwatched = meta => [].concat(meta.ref || []).filter(ref => /^(~|\.{1,2}[\\/])|^[^:]*[\\/].*\.\w+(::.*)?$/.test(ref) && !path.isAbsolute(ref));
function hash(source) {
  const [file, word] = source.split('::');
  if (!fs.existsSync(file)) return 'gone';
  const text = word ? read(file).split('\n').filter(line => line.includes(word)).join('\n') : read(file);
  return text ? crypto.createHash('sha256').update(text).digest('hex').slice(0, 12) : 'gone';
}
const stamps = () => fs.existsSync(stampsFile) ? JSON.parse(read(stampsFile)) : {};

function stale() {
  const known = stamps();
  const old = notes().flatMap(({ rel, meta }) => sources(meta)
    .filter(source => known[rel]?.[source] !== hash(source))
    .map(source => `${rel} <- ${source}${known[rel]?.[source] ? '' : ' (never checked)'}`));
  console.log(old.length ? old.join('\n') : 'nothing stale');
}

function stamp(which) {
  const known = stamps();
  const wanted = which?.replaceAll('\\', '/');
  const picked = notes().filter(({ rel }) => wanted === 'all' || rel === wanted || title(rel) === wanted);
  if (!picked.length) { console.error(`no note called ${which}`); process.exit(1); }
  for (const { rel, meta } of picked) known[rel] = Object.fromEntries(sources(meta).map(source => [source, hash(source)]));
  fs.mkdirSync(path.dirname(stampsFile), { recursive: true });
  fs.writeFileSync(stampsFile, JSON.stringify(known, null, 1));
  console.log(`stamped ${picked.length}`);
}

const commands = { map, check, stale, stamp };
if (!commands[args[0]]) { console.error('Use: map, check, stale or stamp <note>'); process.exit(1); }
commands[args[0]](args[1]);
