// Architecture test (NetArchTest FolderStructureTests analogue for this repo).
// Run via `node scripts/check-architecture.mjs` in CI and `npm run check`.
// Dependency direction between layers is enforced separately by
// eslint-plugin-boundaries (eslint.config.mjs); this script enforces the
// folder inventory itself: unclassified folders/files cannot sneak in,
// because boundaries only sees files under declared element directories.
// Evolving the structure means updating the allowlists below on purpose.

import { readdirSync, statSync } from 'node:fs';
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

// R2: data is a leaf with a single source of truth pair.
expectExactDir('R2 data leaf', 'src/data', ['portfolio.json', 'portfolio.ts']);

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
  'page.module.css',
  'page.tsx',
]);

// R5: scripts hold only the two gate scripts.
expectExactDir('R5 scripts', 'scripts', [
  'check-architecture.mjs',
  'validate-portfolio.ts',
]);

if (failures.length > 0) {
  console.error('❌ architecture invalid:');
  for (const f of failures) console.error(`  - ${f}`);
  console.error('Update the structure or the allowlists in this script (rules first, on purpose).');
  process.exit(1);
}

console.log('✅ architecture valid — src layers (app/components/data), flat components, routes-only app/, scripts inventory OK');
