// npm run deploy          build and publish the existing tay-do Vercel project
// npm run deploy:check    build/validate only; no login or publishing
import { spawn } from 'node:child_process';
import { access, readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = fileURLToPath(new URL('../', import.meta.url));
const stage = path.join(root, 'build/vercel-online');
export const TARGET = { project: 'tay-do', scope: 'thien1pro1s-projects', url: 'https://tay-do.vercel.app' };
const CLI = 'vercel@69.12.0';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export function runCommand(command, args, { cwd, allowFailure = false } = {}) {
  return new Promise((resolve, reject) => {
    // Run Node/npm directly: no shell string, token interpolation or shell quoting.
    const child = spawn(command, args, { cwd, stdio: 'inherit', shell: false, windowsHide: true });
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0 || allowFailure && !signal) resolve(code ?? 1);
      else reject(new Error(signal ? `Lệnh bị dừng (${signal}).` : `Lệnh thất bại (mã ${code}).`));
    });
  });
}

export async function validateBuild(directory = stage) {
  const publicDir = path.join(directory, 'public');
  const html = await readFile(path.join(publicDir, 'index.html'));
  if (!html.includes('Tây Đô') || html.includes('__APP__') || html.includes('__FONTS__')) throw new Error('Trang web chưa được dựng đầy đủ.');
  const assets = await readdir(path.join(publicDir, 'assets'));
  const references = [html.toString()];
  for (const name of assets) {
    const match = /^[\w-]+-([0-9a-f]{16})\.(?:js|gz|bin|mp4|woff2?)$/.exec(name);
    if (!match) throw new Error('Tệp public không đúng định dạng: ' + name);
    const bytes = await readFile(path.join(publicDir, 'assets', name));
    if (digest(bytes).slice(0, 16) !== match[1]) throw new Error('Tệp public bị thiếu hoặc hỏng: ' + name);
    if (name.endsWith('.js')) references.push(bytes.toString());
  }
  const names = new Set(assets);
  for (const source of references) for (const [, name] of source.matchAll(/\/assets\/([\w-]+\.(?:js|gz|bin|mp4|woff2?))/g))
    if (!names.has(name)) throw new Error('Trang web tham chiếu tệp không tồn tại: ' + name);
  for (const prefix of ['game-', 'worker-', 'city-', 'people-'])
    if (!assets.some(name => name.startsWith(prefix))) throw new Error('Thiếu dữ liệu ' + prefix);
  const pending = [path.join(directory, 'api/online.mjs')], visited = new Set();
  while (pending.length) {
    const file = pending.pop();
    if (visited.has(file)) continue;
    visited.add(file);
    const source = await readFile(file, 'utf8');
    for (const [, relative] of source.matchAll(/(?:from\s*|import\s*(?:\(\s*)?)['"](\.{1,2}\/[^'"]+)['"]/g)) {
      const imported = path.resolve(path.dirname(file), relative);
      if (path.relative(path.resolve(directory), imported).startsWith('..')) throw new Error('Import API nằm ngoài thư mục build.');
      pending.push(imported);
    }
  }
  const config = JSON.parse(await readFile(path.join(directory, 'vercel.json'), 'utf8'));
  if (config.outputDirectory !== 'public') throw new Error('Thư mục xuất bản phải là public.');
  return html;
}

export async function verifyProduction(expected, { fetcher = fetch, wait = delay } = {}) {
  let last;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetcher(TARGET.url + '/?deploy-check=' + Date.now(), { signal: AbortSignal.timeout(20000), cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      if (digest(new Uint8Array(await response.arrayBuffer())) !== digest(expected)) throw new Error('Địa chỉ chính chưa trả đúng bản vừa build.');
      return;
    } catch (error) { last = error; }
    if (attempt < 3) await wait((attempt + 1) * 1500);
  }
  throw new Error('Đã gửi bản deploy nhưng chưa xác minh được trang chính: ' + last.message, { cause: last });
}

export async function deploy({ checkOnly = false, run = runCommand, validate = validateBuild, verify = verifyProduction, log = console.log,
  npmCli = process.env.npm_execpath || path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js') } = {}) {
  log('Dựng bản web mới nhất từ mã hiện tại…');
  await run(process.execPath, ['tools/prepare-online.mjs'], { cwd: root });
  const html = await validate(stage);
  if (checkOnly) { log('Build và dữ liệu hợp lệ. Chưa deploy.'); return { published: false }; }

  await access(npmCli).catch(() => { throw new Error('Không tìm được npm. Hãy chạy bằng npm run deploy.'); });
  const vercel = (args, options = {}) => run(process.execPath, [npmCli, 'exec', '--yes', '--package=' + CLI, '--', 'vercel', ...args], { cwd: stage, ...options });
  if (await vercel(['whoami'], { allowFailure: true }) !== 0) {
    log('Cần đăng nhập Vercel. Mở liên kết CLI hiển thị và duyệt đăng nhập.');
    await vercel(['login']);
  }
  // Inspect first so a typo/deleted project cannot silently create a new one.
  await vercel(['project', 'inspect', TARGET.project, '--scope', TARGET.scope]);
  await vercel(['link', '--yes', '--project', TARGET.project, '--scope', TARGET.scope]);
  await vercel(['deploy', '--prod', '--yes', '--scope', TARGET.scope]);
  log('Kiểm tra địa chỉ chính có đúng bản vừa build…');
  await verify(html);
  log('Đã deploy và xác minh: ' + TARGET.url);
  return { published: true };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const args = process.argv.slice(2);
    if (args.includes('--help')) console.log('npm run deploy: build, đăng nhập nếu cần, deploy production tay-do.\nnpm run deploy:check: chỉ build và kiểm tra, không xuất bản.');
    else {
      if (args.some(arg => arg !== '--check')) throw new Error('Chỉ hỗ trợ --check hoặc --help.');
      await deploy({ checkOnly: args.includes('--check') });
    }
  } catch (error) { console.error('Deploy dừng: ' + error.message); process.exitCode = 1; }
}
