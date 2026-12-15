// Architecture test (NetArchTest FolderStructureTests analogue for this repo).
// Run via `node scripts/check-architecture.mjs` in CI and `npm run check`.
// Dependency direction between layers is enforced separately by
// eslint-plugin-boundaries (eslint.config.mjs); this script enforces the
// folder inventory itself: unclassified folders/files cannot sneak in,
// because boundaries only sees files under declared element directories.
// Evolving the structure means updating the allowlists below on purpose.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
// failures: {rule!, file!, detail!}
const failures = [];

function entries(relDir) {
  const abs = join(frontendRoot, relDir);
  return readdirSync(abs).map((name) => ({
    name,
    isDir: statSync(join(abs, name)).isDirectory(),
  }));
}

function expectExactDir(rule, relDir, expectedFiles, expectedDirs = []) {
  const got = entries(relDir);
  const files = got.filter((e) => !e.isDir).map((e) => e.name).sort();
  const dirs = got.filter((e) => e.isDir).map((e) => e.name).sort();
  const wantFiles = [...expectedFiles].sort();
  const wantDirs = [...expectedDirs].sort();
  if (JSON.stringify(files) !== JSON.stringify(wantFiles)) {
    failures.push(
      `${rule}: ${relDir}/ files must be exactly [${wantFiles.join(', ')}], got [${files.join(', ')}]`,
    );
  }
  if (JSON.stringify(dirs) !== JSON.stringify(wantDirs)) {
    failures.push(
      `${rule}: ${relDir}/ dirs must be exactly [${wantDirs.join(', ') || '(none)'}], got [${dirs.join(', ') || '(none)'}]`,
    );
  }
}

// R1: src/ holds only the three classified layers — nothing loose, nothing else.
expectExactDir('R1 src layers', 'src', [], ['app', 'components', 'data']);

// R2: data is a leaf: content pair + site SEO constants, nothing else.
expectExactDir('R2 data leaf', 'src/data', [
  'portfolio.json',
  'portfolio.ts',
  'site.ts',
]);

// R3: components are flat tsx/css-module files only (no subfolders, no plain .ts).
{
  const bad = entries('src/components').filter(
    (e) => e.isDir || !(e.name.endsWith('.tsx') || e.name.endsWith('.module.css')),
  );
  for (const e of bad) {
    failures.push(
      `R3 components flat: src/components/${e.name} must be a .tsx or .module.css file directly in src/components/`,
    );
  }
}

// R4: app/ is routes only — fixed file set, no subdirectories
// (a non-route folder here, e.g. app/components, is exactly what this forbids).
expectExactDir('R4 app routes only', 'src/app', [
  'favicon.ico',
  'globals.css',
  'layout.tsx',
  'opengraph-image.tsx',
  'page.module.css',
  'page.tsx',
  'robots.ts',
  'sitemap.ts',
]);

// R5: scripts hold only the two gate scripts.
expectExactDir('R5 scripts', 'scripts', [
  'check-architecture.mjs',
  'validate-portfolio.ts',
]);

// --- SEO rules (RULES.md §6) -----------------------------------------------

function readRel(rel) {
  return readFileSync(join(frontendRoot, rel), 'utf8');
}

function walkTsx(relDir) {
  const out = [];
  for (const e of entries(relDir)) {
    const rel = `${relDir}/${e.name}`;
    if (e.isDir) out.push(...walkTsx(rel));
    else if (e.name.endsWith('.tsx')) out.push(rel);
  }
  return out;
}

// R6: SEO metadata is declared once, in layout.tsx, driven by data/site.ts.
{
  const layout = readRel('src/app/layout.tsx');
  for (const needle of ['metadataBase', 'openGraph', 'twitter', 'canonical', '../data/site']) {
    if (!layout.includes(needle)) {
      failures.push(`R6 metadata: src/app/layout.tsx must contain "${needle}" (metadata from data/site.ts)`);
    }
  }
  const page = readRel('src/app/page.tsx');
  if (/export const metadata/.test(page)) {
    failures.push('R6 metadata: src/app/page.tsx must not redeclare metadata — layout.tsx owns it');
  }
}

// R7: site constants stay within SERP-friendly bounds.
{
  const site = readRel('src/data/site.ts');
  const grab = (name) => site.match(new RegExp(`${name}\\s*=\\s*'([^']*)'`))?.[1] ?? '';
  const url = grab('SITE_URL');
  const title = grab('SITE_TITLE');
  const description = grab('SITE_DESCRIPTION');
  if (!/^https:\/\/[^/\s]+$/.test(url)) {
    failures.push(`R7 site constants: SITE_URL must be an absolute https origin without path, got "${url}"`);
  }
  if (title.length < 10 || title.length > 60) {
    failures.push(`R7 site constants: SITE_TITLE length ${title.length} outside 10..60`);
  }
  if (description.length < 50 || description.length > 160) {
    failures.push(`R7 site constants: SITE_DESCRIPTION length ${description.length} outside 50..160`);
  }
}

// R8: heading discipline — exactly one h1 in src/, levels never skip in a file.
{
  let h1Total = 0;
  for (const rel of walkTsx('src')) {
    const levels = [...readRel(rel).matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    h1Total += levels.filter((l) => l === 1).length;
    let prev = 0;
    for (const lvl of levels) {
      if (lvl > prev + 1) {
        failures.push(`R8 headings: ${rel} jumps h${prev} -> h${lvl} (levels must not skip)`);
        break;
      }
      prev = lvl;
    }
  }
  if (h1Total !== 1) {
    failures.push(`R8 headings: exactly one <h1> allowed in src/, found ${h1Total}`);
  }
}

// R9: JSON-LD Person structured data is rendered by the home page.
{
  const page = readRel('src/app/page.tsx');
  for (const needle of ['application/ld+json', 'sameAs']) {
    if (!page.includes(needle)) {
      failures.push(`R9 structured data: src/app/page.tsx must render JSON-LD containing "${needle}"`);
    }
  }
}

// R10: every target="_blank" anchor carries rel with noopener.
{
  for (const rel of walkTsx('src')) {
    const text = readRel(rel);
    for (const m of text.matchAll(/<a\b[\s\S]*?>/g)) {
      const tag = m[0];
      if (tag.includes('target="_blank"') && !tag.includes('noopener')) {
        failures.push(`R10 links: ${rel} has target="_blank" without rel noopener: ${tag.slice(0, 80)}...`);
      }
    }
  }
}

// R11: theme toggle wiring — pre-paint init in layout + persisted toggle.
{
  const layout = readRel('src/app/layout.tsx');
  for (const needle of ['beforeInteractive', 'hieuninhcv-theme']) {
    if (!layout.includes(needle)) {
      failures.push(`R11 theme: src/app/layout.tsx must contain "${needle}" (pre-paint theme init)`);
    }
  }
  const togglePath = 'src/components/ThemeToggle.tsx';
  let toggle = '';
  try {
    toggle = readRel(togglePath);
  } catch {
    failures.push(`R11 theme: ${togglePath} must exist (theme toggle component)`);
  }
  if (toggle && !toggle.includes('localStorage')) {
    failures.push(`R11 theme: ${togglePath} must persist the choice via localStorage`);
  }
}

// R12: CV PDF is a static frontend asset — /cv.pdf from public/, no proxying
// to a storage backend and no storage URL anywhere in the frontend.
{
  const data = JSON.parse(readRel('src/data/portfolio.json'));
  if (data?.bio?.cv_url !== '/cv.pdf') {
    failures.push(`R12 cv pdf: bio.cv_url must be exactly "/cv.pdf", got "${data?.bio?.cv_url}"`);
  }
  try {
    statSync(join(frontendRoot, 'public/cv.pdf'));
  } catch {
    failures.push('R12 cv pdf: frontend/public/cv.pdf must exist');
  }
  const nginx = readRel('nginx.conf');
  if (nginx.includes('proxy_pass')) {
    failures.push('R12 cv pdf: nginx.conf must not proxy (static export only, no storage backend)');
  }
}

if (failures.length > 0) {
  console.error('❌ architecture invalid:');
  for (const f of failures) console.error(`  - ${f}`);
  console.error('Update the structure or the allowlists in this script (rules first, on purpose).');
  process.exit(1);
}

console.log('✅ architecture + SEO valid — layer/feature inventory OK, metadata/JSON-LD/headings/links rules OK');
