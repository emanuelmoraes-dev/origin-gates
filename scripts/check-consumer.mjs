import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const temporaryRoot = resolve(tmpdir(), 'origin-gates-consumers');
mkdirSync(temporaryRoot, { recursive: true });
const session = mkdtempSync(resolve(temporaryRoot, 'consumer-'));
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Execute via npm run test:consumer');
const require = createRequire(import.meta.url);
const tsc = resolve(dirname(require.resolve('typescript/package.json')), 'bin/tsc');
const run = (args, cwd) => execFileSync(process.execPath, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
try {
  const workspace = resolve(root, 'packages/echoweave');
  const { name, version } = JSON.parse(readFileSync(resolve(workspace, 'package.json'), 'utf8'));
  const packed = JSON.parse(run([npm, 'pack', '--json', '--ignore-scripts', '--pack-destination', session], workspace))[0];
  if (packed.name !== name || packed.version !== version) throw new Error('Unexpected EchoWeave tarball identity');
  if (packed.files.some(f => /^(src|tests)\//.test(f.path))) throw new Error('Source/tests leaked into the package');
  const consumer = resolve(session, 'app'); mkdirSync(consumer);
  writeFileSync(resolve(consumer, 'package.json'), JSON.stringify({ name: 'independent-consumer', private: true, type: 'module', dependencies: { '@echoweave/engine': `file:${resolve(session, packed.filename).replaceAll('\\', '/')}` } }));
  writeFileSync(resolve(consumer, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'NodeNext', moduleResolution: 'NodeNext', lib: ['ES2022'], types: [], strict: true, outDir: 'out', skipLibCheck: false }, include: ['index.ts'] }));
  copyFileSync(resolve(root, 'scripts/consumer/index.ts'), resolve(consumer, 'index.ts'));
  run([npm, 'install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund'], consumer);
  run([tsc, '-p', 'tsconfig.json'], consumer);
  run([resolve(consumer, 'out/index.js')], consumer);
  const example = resolve(consumer, 'quick-start.ts');
  copyFileSync(resolve(consumer, 'node_modules/@echoweave/engine/examples/quick-start.ts'), example);
  const quickStart = run(['--experimental-strip-types', example], consumer);
  const expected = [
    'Estação pronta antes da entrega? false',
    'Peça entregue.',
    'Fato emitido partDelivered',
    'Estação pronta depois da entrega? true',
    'Segunda tentativa transferUnavailable',
  ];
  if (quickStart.trim().replaceAll('\r\n', '\n') !== expected.join('\n')) throw new Error(`Unexpected Quick Start output:\n${quickStart}`);
  const spaceExample = resolve(consumer, 'named-spaces.ts');
  copyFileSync(resolve(consumer, 'node_modules/@echoweave/engine/examples/named-spaces.ts'), spaceExample);
  const crossings = run(['--experimental-strip-types', spaceExample], consumer);
  if (crossings.trim().replaceAll('\r\n', '\n') !== 'island | tiles 3 | cordas 1\ndefault | tiles 2 | cordas 1') {
    throw new Error(`Unexpected named spaces output:\n${crossings}`);
  }
  const terrainExample = resolve(consumer, 'terrain-access.ts');
  copyFileSync(resolve(consumer, 'node_modules/@echoweave/engine/examples/terrain-access.ts'), terrainExample);
  const access = run(['--experimental-strip-types', terrainExample], consumer);
  const expectedAccess = ['Antes da credencial false', 'Credencial ativa. Selos restantes 0', 'Depois da credencial true'];
  if (access.trim().replaceAll('\r\n', '\n') !== expectedAccess.join('\n')) throw new Error(`Unexpected terrain access output:\n${access}`);
  console.log(`Independent packed consumer passed: ${packed.filename}; ESM, declarations, compositions, interaction, queries, TypeScript authorship, scoped bindings, narrative state and blocked deep imports.`);
  console.log('Quick Start, named spaces and terrain access passed from the installed package.');
} catch (error) {
  if (error.stdout) process.stderr.write(error.stdout);
  if (error.stderr) process.stderr.write(error.stderr);
  throw error;
} finally {
  const target = relative(temporaryRoot, session);
  if (!target || target.startsWith('..') || isAbsolute(target)) throw new Error('Refusing cleanup outside the task temporary directory');
  rmSync(session, { recursive: true, force: true });
}
