#!/usr/bin/env node
// Deterministic repository verification script used both locally and in GitHub Actions (GQG G03/G04/G05/G08).
// Zero external dependencies; requires Node 18+.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sha256 = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const readText = rel => fs.readFileSync(path.join(ROOT, ...rel.split('/')), 'utf8');
const readJson = rel => JSON.parse(readText(rel).replace(/^\uFEFF/, ''));
const exists = rel => fs.existsSync(path.join(ROOT, ...rel.split('/')));

const errors = [];
const checks = [];
function check(name, fn) {
  try {
    const detail = fn();
    checks.push({ name, status: 'PASS', detail: detail || 'ok' });
  } catch (err) {
    errors.push(`${name}: ${err.message}`);
    checks.push({ name, status: 'FAIL', detail: err.message });
  }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }

// 1. SKILL.md frontmatter & version parity
let version = '';
check('SKILL.md frontmatter & size', () => {
  const md = readText('SKILL.md');
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert(m, 'Missing YAML frontmatter');
  const verMatch = m[1].match(/^\s*version:\s*"?([0-9]+\.[0-9]+\.[0-9]+)"?/m);
  assert(verMatch, 'Missing metadata.version');
  version = verMatch[1];
  assert(/name:\s*TAFi Design Skill/.test(m[1]), 'Missing skill name');
  assert(/identifier:\s*"?tafi-design-skill"?/.test(m[1]), 'Missing identifier');
  const lines = md.split(/\r?\n/).length;
  assert(lines <= 200, `SKILL.md too long: ${lines} lines`);
  assert(md.length <= 18000, `SKILL.md too many chars: ${md.length}`);
  assert(readText('CHANGELOG.md').includes(`## ${version}`), `CHANGELOG.md missing ## ${version}`);
  assert(readText('README.md').includes(version), `README.md missing ${version}`);
  return `v${version}, ${lines} lines, ${md.length} chars`;
});

// 2. Knowledge JSONL integrity (patterns, cases, sources)
check('knowledge/*.jsonl integrity', () => {
  const load = rel => readText(rel).split(/\r?\n/).filter(Boolean).map((l, i) => {
    try { return JSON.parse(l); } catch (e) { throw new Error(`${rel}:${i + 1} invalid JSON: ${e.message}`); }
  });
  const patterns = load('knowledge/patterns.jsonl');
  const cases = load('knowledge/cases.jsonl');
  const sources = load('knowledge/sources.jsonl');
  assert(patterns.length === 48, `Expected 48 patterns, got ${patterns.length}`);
  assert(new Set(patterns.map(p => p.id)).size === patterns.length, 'Duplicate pattern IDs');
  const srcIds = new Set(sources.map(s => s.id));
  assert(srcIds.size === sources.length && sources.length >= 31, `Unexpected sources count: ${sources.length}`);
  for (const p of patterns) {
    assert(p.source_ids?.length > 0 && p.source_ids.every(id => srcIds.has(id)), `Invalid source_ids in ${p.id}`);
    assert(p.example?.preview_html && p.example?.counter_html, `Missing example HTML in ${p.id}`);
  }
  assert(cases.length >= 16 && new Set(cases.map(c => c.id)).size === cases.length, `Unexpected cases count: ${cases.length}`);
  return `${patterns.length} patterns, ${cases.length} cases, ${sources.length} sources`;
});

// 3. Schemas valid JSON
check('schemas/*.json validity', () => {
  const files = fs.readdirSync(path.join(ROOT, 'schemas')).filter(f => f.endsWith('.json')).sort();
  assert(files.length >= 5, `Expected >=5 schemas, got ${files.length}`);
  for (const f of files) {
    const j = readJson(`schemas/${f}`);
    assert(j.$schema && Array.isArray(j.required) && j.required.length > 0, `Invalid schema: ${f}`);
  }
  return `${files.length} schemas valid`;
});

// 4. Required runtime files & reference headings
check('references/*.md structure', () => {
  const files = fs.readdirSync(path.join(ROOT, 'references')).filter(f => f.endsWith('.md')).sort();
  assert(files.length >= 18, `Expected >=18 references, got ${files.length}`);
  for (const f of files) {
    const t = readText(`references/${f}`);
    assert(/^#\s+/m.test(t) && t.length > 500, `Reference incomplete: ${f}`);
  }
  return `${files.length} references valid`;
});

// 5. Internal links across SKILL.md, README.md, index.html, docs/index.html
check('internal relative links', () => {
  let count = 0;
  const broken = [];
  for (const rel of ['README.md', 'SKILL.md']) {
    const t = readText(rel);
    for (const m of t.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
      const target = m[1];
      if (/^(https?:|mailto:|tel:|data:)/.test(target)) continue;
      const abs = path.resolve(ROOT, path.dirname(rel), target.replace(/^\.\//, ''));
      count++;
      if (!fs.existsSync(abs)) broken.push(`${rel} -> ${target}`);
    }
  }
  for (const rel of ['index.html', 'docs/index.html']) {
    const t = readText(rel);
    for (const m of t.matchAll(/(?:href|src)="([^"#]+)(?:#[^"]*)?"/g)) {
      const target = m[1];
      if (/^(https?:|mailto:|tel:|data:|javascript:)/.test(target)) continue;
      const abs = path.resolve(ROOT, path.dirname(rel), target.replace(/^\.\//, ''));
      count++;
      if (!fs.existsSync(abs)) broken.push(`${rel} -> ${target}`);
    }
    assert(/<html[^>]+lang=/i.test(t) && /<html[^>]+dir=/i.test(t), `${rel} missing lang/dir on <html>`);
    assert(/<meta[^>]+name=["']viewport["']/i.test(t), `${rel} missing viewport meta`);
  }
  assert(broken.length === 0, `Broken links: ${broken.join(', ')}`);
  return `${count} internal links resolved`;
});

// 6. Retrieve CLI positive & negative probes
check('scripts/retrieve.mjs positive + negative probes', () => {
  const run = q => {
    const r = spawnSync(process.execPath, ['scripts/retrieve.mjs', '--text', q, '--limit', '3', '--json'], { cwd: ROOT, encoding: 'utf8' });
    assert(r.status === 0, `retrieve exit ${r.status}: ${r.stderr}`);
    return JSON.parse(r.stdout);
  };
  const vp = run('التصميم محشور في نص الشاشة وفيه مساحات فاضية يمين وشمال ومحتاج كامل الشاشة');
  assert(vp.some(x => x.id === 'axis3-column-span' || x.id === 'axis1-whitespace-structure'), 'Arabic full-viewport cue missed');
  const wb = run('interactive map workbench without default landing page');
  assert(wb.some(x => x.id === 'axis2-data-over-decoration' || x.id === 'axis3-column-span'), 'English workbench cue missed');
  const neg = run('how to optimize a SQL database query');
  assert(neg.every(x => !x.why.some(w => w.includes('يشير إلى'))), 'Non-design query fired a design cue');
  return '2 positive + 1 negative probes passed';
});

// 7. No forbidden local user project / zip archives staged in git (if git repo)
check('hygiene: no user project or secrets tracked', () => {
  const inGit = spawnSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: ROOT, encoding: 'utf8' });
  if (inGit.status === 0) {
    const ls = spawnSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' });
    const files = (ls.stdout || '').split(/\r?\n/).filter(Boolean);
    const bad = files.filter(f =>
      f.startsWith('tests/Storm_Drainage_Calculation_dashboard/') ||
      /TAFi_VALIDATION_RESUME_.*\.zip$/i.test(f) ||
      /(^|\/)\.env($|\.)/.test(f) && !f.endsWith('.env.example')
    );
    assert(bad.length === 0, `Forbidden files tracked in git: ${bad.join(', ')}`);
    return `${files.length} tracked files clean`;
  }
  return 'skipped git ls-files (not initialized yet)';
});

for (const c of checks) console.log(`[${c.status}] ${c.name} — ${c.detail}`);
if (errors.length) {
  console.error(`\nFAILED (${errors.length} error(s))`);
  process.exit(1);
}
console.log(`\nPASS: all ${checks.length} repository checks succeeded.`);
