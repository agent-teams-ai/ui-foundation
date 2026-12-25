// Checks the packed files themselves and the graphs that installed them.
// Usage: node package-checks.ts <adapter.tgz> <theme.tgz> <installed consumer>...
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, existsSync, lstatSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join, posix, resolve } from 'node:path';

interface Manifest { readonly name: string; readonly version: string; readonly peerDependencies?: Record<string, string>; readonly dependencies?: Record<string, string> }
const report = (check: string, result: Record<string, unknown>) => console.log(JSON.stringify({ check, ...result, result: 'PASS' }));

const forbidden: Record<string, RegExp> = {
  'external link': /\b(?:https?|wss?|ftp|git|ssh):\/\//iu,
  'local or workspace reference': /\b(?:workspace|link|portal|file):|sourceMappingURL/u,
  'machine path': /\/(?:Users|home|private|tmp|var)\/|\b[A-Za-z]:\\{1,2}\w/u,
  'email address': /[\w.+-]+@[\w-]+\.[a-z]{2,}/iu,
  secret: /-----BEGIN|\b(?:gh[pousr]_|npm_|AKIA)[A-Za-z0-9]{16,}|\b(?:github_pat_|sk-|xox[abpr]-)[\w-]{16,}|(?:api[_-]?key|password|secret|token)["']?\s*[:=]\s*["'][^"']+/iu,
};
function problems(text: string): string[] {
  return Object.entries(forbidden).filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
}
// The scan itself must notice what it looks for.
assert.deepEqual(problems('C:\\work\\project'), ['machine path']);
for (const [name, sample] of Object.entries({
  'external link': 'import "https://cdn.example/x.js"', 'local or workspace reference': '"a": "workspace:*"', 'machine path': '/Users/someone/project',
  'email address': 'someone@example.com', secret: `const apiKey = "${'x'.repeat(12)}"`,
})) assert.ok(problems(sample).includes(name), `the scan misses: ${name}`);

function scan(archive: string, target: string): Manifest {
  const entries = execFileSync('tar', ['tzf', archive], { encoding: 'utf8' }).trim().split('\n');
  for (const entry of entries) assert.match(entry, /^package\/(?:package\.json|README\.md|LICENSE|dist\/[\w/]+\.(?:js|d\.ts))$/u, `unexpected file ${entry}`);
  mkdirSync(target, { recursive: true });
  execFileSync('tar', ['xzf', archive, '-C', target, '--strip-components', '1']);
  const manifest = JSON.parse(readFileSync(join(target, 'package.json'), 'utf8')) as Manifest;
  const declared = Object.keys({ ...manifest.peerDependencies, ...manifest.dependencies });
  const files = entries.map(entry => entry.slice('package/'.length));
  for (const file of files) {
    assert.ok(lstatSync(join(target, file)).isFile(), `${file} is a link`);
    const text = readFileSync(join(target, file), 'utf8');
    assert.deepEqual(problems(text), [], file);
    if (file.endsWith('.md') || file.endsWith('.json')) continue;
    for (const [, specifier] of text.matchAll(/(?:from|import|require)\s*\(?\s*["']([^"']+)["']/gu)) {
      if (specifier!.startsWith('.')) assert.ok(files.includes(posix.join(posix.dirname(file), specifier!)), `${file} imports ${specifier} from outside the archive`);
      else assert.ok(declared.some(name => specifier === name || specifier!.startsWith(`${name}/`)), `${file} imports undeclared ${specifier}`);
    }
  }
  report('archive', { package: `${manifest.name}@${manifest.version}`, sha256: createHash('sha256').update(readFileSync(archive)).digest('hex'), files: files.length, externalLinks: 0, secrets: 0 });
  return manifest;
}

/** One copy on disk, and the adapter resolves the very files its host uses. */
function singleInstances(consumer: string): void {
  const root = resolve(consumer);
  const host = createRequire(join(root, 'package.json'));
  const from = (path: string) => createRequire(join(realpathSync(path), 'package.json'));
  const adapter = from(join(root, 'node_modules/ui-form-dialog-experiment'));
  for (const name of ['react', 'react-native', 'tamagui']) assert.equal(realpathSync(adapter.resolve(name)), realpathSync(host.resolve(name)), `the adapter loads another ${name}`);
  const store = join(root, 'node_modules/.pnpm');
  const copies = (name: string) => readdirSync(store).map(entry => join(store, entry, 'node_modules', name)).filter(path => existsSync(path) && !lstatSync(path).isSymbolicLink());
  // @tamagui/web owns the provider and theme contexts.
  const names = ['react', 'react-dom', 'react-native', 'react-native-web', 'tamagui', '@tamagui/core', '@tamagui/web', 'theme-contract-experiment', 'ui-form-dialog-experiment'];
  for (const name of names) assert.equal(copies(name).length, 1, `${name}: ${copies(name).length} copies`);
  report('single instance', { consumer: basename(root), packages: names });
}

const [adapterArchive, themeArchive, ...installed] = process.argv.slice(2);
assert.ok(adapterArchive && themeArchive, 'pass both archives');
const directory = mkdtempSync(join(tmpdir(), 'package-checks-'));
try {
  const modules = join(directory, 'node_modules');
  scan(adapterArchive, join(modules, 'ui-form-dialog-experiment'));
  scan(themeArchive, join(modules, 'theme-contract-experiment'));
  // Only the two archives exist here: no React, renderer or DOM.
  const load = (code: string) => spawnSync(process.execPath, ['--input-type=module', '--eval', code], { cwd: directory, encoding: 'utf8' });
  const theme = load(`
    const { createTheme, themeRoles } = await import('theme-contract-experiment');
    const { toTamaguiTheme } = await import('ui-form-dialog-experiment/theme');
    const theme = toTamaguiTheme(createTheme(Object.fromEntries(themeRoles.map(role => [role, '#123456']))));
    if (theme.color !== '#123456') throw new Error('theme');`);
  assert.equal(theme.status, 0, theme.stderr);
  const components = load(`await import('ui-form-dialog-experiment')`);
  assert.match(components.stderr, /Cannot find package 'react'/u, 'the component entry is the one that needs a renderer');
  report('theme entries without a renderer', { dependenciesInstalled: 0 });
} finally { rmSync(directory, { recursive: true, force: true }); }
installed.forEach(singleInstances);
