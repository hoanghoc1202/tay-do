// Tự chơi lại các nhiệm vụ, tiệm và xe trong trình duyệt ẩn. Có lỗi thì báo ra.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

let bad = 0;
fs.mkdirSync('build/shots', { recursive: true });
const list = process.argv.slice(2), all = fs.readdirSync('test/nhiem-vu').map(f => f.replace('.json', ''));
for (const k of list.length ? list : all) {
  const r = spawnSync(process.execPath, ['test/play.mjs', k, `test/nhiem-vu/${k}.json`], { encoding: 'utf8', env: { ...process.env, RTX: '1' } });
  const err = (r.stdout + r.stderr).split('\n').filter(l => /PAGE ERR|^error /.test(l)), ok = r.status === 0 && !err.length;
  if (!ok) bad++;
  console.log(k, ok ? 'ổn' : 'LỖI', err.slice(0, 3).join(' | ') || (ok ? '' : `mã ${r.status ?? r.signal}: ` + (r.stderr || r.stdout).trim().split('\n').slice(-4).join(' | ').slice(0, 400)));
}
process.exit(bad ? 1 : 0);
