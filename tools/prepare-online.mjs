import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

// Vercel only receives the built game, its room endpoint, and runtime dependencies.
process.argv.push('--nen', '--online');
await import('../build.mjs');
const out = new URL('../build/vercel-online/', import.meta.url);
for (const dir of ['api', 'public', 'src']) await mkdir(new URL(dir, out), { recursive: true });
for (const [source, target] of [
  ['api/online.mjs', 'api/online.mjs'],
  ['src/airframes.mjs', 'src/airframes.mjs'],
  ['src/profile.js', 'src/profile.js'],
  ...['appearance', 'combatmoves', 'ninhkieu', 'mesh', 'layers'].map(name => [`src/${name}.js`, `src/${name}.js`])
]) await copyFile(new URL('../' + source, import.meta.url), new URL(target, out));
const { dependencies } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
await writeFile(new URL('package.json', out), JSON.stringify({
  name: 'tay-do-online', private: true, type: 'module', engines: { node: '24.x' },
  dependencies: { ws: dependencies.ws, redis: dependencies.redis }
}, null, 2));
await writeFile(new URL('vercel.json', out), JSON.stringify({
  framework: null, outputDirectory: 'public', buildCommand: '', regions: ['sin1'],
  functions: { 'api/online.mjs': { maxDuration: 300 } },
  headers: [{ source: '/assets/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] }]
}, null, 2));
console.log('Vercel: build/vercel-online');
