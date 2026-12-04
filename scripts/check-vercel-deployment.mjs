import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const problems = [];
const extensionCandidates = ['', '.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.json', '.css'];
const indexCandidates = ['index.js', 'index.jsx', 'index.mjs', 'index.ts', 'index.tsx'];
const requiredFiles = [
  'next.config.mjs', 'package.json', 'package-lock.json',
  'jsconfig.json', 'postcss.config.mjs',
  'src/components/AdminPublishSwitch.jsx',
  'src/components/CmsPageLayout.jsx',
  'src/lib/admin-dialogs.js',
  'src/lib/analytics-client.js',
  'src/server/public-seo-defaults.js',
  'src/server/seo-intelligence.js',
  'src/server/site-diagnostics.js',
];

async function fileExists(filepath) {
  try { return (await stat(filepath)).isFile(); } catch { return false; }
}
async function resolveLocal(origin, specifier) {
  let base;
  if (specifier.startsWith('@/')) base = path.join(root, 'src', specifier.slice(2));
  else if (specifier.startsWith('.')) base = path.resolve(path.dirname(origin), specifier);
  else return true;
  for (const ext of extensionCandidates) if (await fileExists(base + ext)) return true;
  for (const file of indexCandidates) if (await fileExists(path.join(base, file))) return true;
  return false;
}
async function walk(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name === '.next' || entry.name === 'node_modules') continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await walk(full));
    else if (/\.(?:js|jsx|mjs|cjs|ts|tsx)$/.test(entry.name)) result.push(full);
  }
  return result;
}

for (const relative of requiredFiles) {
  if (!(await fileExists(path.join(root, relative)))) problems.push(`Required file missing: ${relative}`);
}
const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const lockfile = JSON.parse(await readFile(path.join(root, 'package-lock.json'), 'utf8'));
const jsconfig = JSON.parse(await readFile(path.join(root, 'jsconfig.json'), 'utf8'));
if (manifest.engines?.node !== '24.x') problems.push('Set package.json engines.node to 24.x for Vercel runtime consistency.');
if (jsconfig.compilerOptions?.paths?.['@/*']?.[0] !== './src/*') problems.push('Configure @/* to resolve to ./src/* in jsconfig.json.');
for (const group of ['dependencies', 'devDependencies']) {
  for (const [name, range] of Object.entries(manifest[group] || {})) {
    if (lockfile.packages?.['']?.[group]?.[name] !== range) problems.push(`Lockfile mismatch for ${name}.`);
    if (!lockfile.packages?.[`node_modules/${name}`]) problems.push(`Lockfile missing installed package ${name}.`);
  }
}
const nextDeclared = String(manifest.dependencies?.next || '').replace(/^[\^~]/, '');
const nextResolved = String(lockfile.packages?.['node_modules/next']?.version || '');
if (nextDeclared && nextResolved && nextDeclared !== nextResolved) {
  problems.push('The resolved Next.js version does not match the pinned package.json version.');
}
const sources = await walk(path.join(root, 'src'));
let imports = 0;
const importPattern = /(?:\b(?:import|export)\s+(?:[^'";]*?\s+from\s+)?|\bimport\s*\(\s*|\brequire\s*\(\s*)['"]([^'"\r\n]+)['"]/g;
for (const file of sources) {
  const text = (await readFile(file, 'utf8'))
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  for (const match of text.matchAll(importPattern)) {
    const specifier = match[1];
    if (!(specifier.startsWith('@/') || specifier.startsWith('.'))) continue;
    imports++;
    if (!(await resolveLocal(file, specifier))) problems.push(`Missing import: ${path.relative(root, file)} -> ${specifier}`);
  }
}
if (problems.length) {
  console.error(`Vercel preflight FAILED with ${problems.length} issue(s):\n${problems.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`Vercel preflight PASSED (${sources.length} files, ${imports} local imports, required modules and lockfile verified).`);
}
