// Checks the links between specs, tests and code. Declared under "## LID Tooling" in AGENTS.md.
//   1. every @spec citation names a spec that exists;
//   2. every spec marked [x] is cited by a test;
//   3. every one of this project's spec IDs named in a doc exists. Change orders (CO-NNN-*.md) are left out: they name
//      specs before they are written and after they are deleted.
import { globSync, readFileSync } from 'node:fs';

const cwd = new URL('..', import.meta.url).pathname;
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const specs = new Map();
for (const path of globSync('docs/intent/**/*-specs.md', { cwd }))
  for (const [, mark, id] of read(path).matchAll(/^- \[([ xD])\] \*\*([A-Z]+-\d+)\*\*:/gm)) specs.set(id, mark);
const ours = new Set([...specs.keys()].map((id) => id.replace(/-\d+$/, '')));
const problems = [];
const tested = new Set();
for (const path of globSync(['src/**/*.ts', 'e2e/**/*.ts', 'deploy/**/*.ts', '*.ts'], { cwd }))
  for (const [, ids] of read(path).matchAll(/@spec ([A-Z0-9, -]+)/g))
    for (const [id] of ids.matchAll(/[A-Z]+-\d+/g)) {
      if (!specs.has(id)) problems.push(`${path} cites ${id}, which no spec file defines`);
      if (/\.(test|spec)\.ts$/.test(path)) tested.add(id);
    }
for (const [id, mark] of specs) if (mark === 'x' && !tested.has(id)) problems.push(`${id} is marked implemented, but no test cites it`);
for (const path of globSync('docs/**/*.md', { cwd }).filter((p) => !/^docs\/change-orders\/CO-[^/]*\.md$/.test(p)))
  for (const [id] of read(path).matchAll(/\b[A-Z]+-\d+\b/g)) if (ours.has(id.replace(/-\d+$/, '')) && !specs.has(id)) problems.push(`${path} names ${id}, which no spec file defines`);
for (const p of problems) console.error(p);
if (process.argv.includes('--untested')) console.log([...specs.keys()].filter((id) => !tested.has(id)).join('\n'));
console.log(`${specs.size} specs, ${tested.size} cited by a test, ${problems.length} problems`);
process.exitCode = problems.length > 0 ? 1 : 0;
