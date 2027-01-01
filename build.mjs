// node build.mjs          dựng bản thử, còn đọc được mã
// node build.mjs --nen    dựng bản nén để gửi người chơi
// node build.mjs --canh   canh thư mục src, hễ lưu tệp là dựng lại
import fs from 'node:fs';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import * as es from 'esbuild';

const minify = process.argv.includes('--nen');
const base = { bundle: true, minify, write: false, format: 'iife', target: 'es2022', charset: 'utf8' };
const data = {
  city: fs.readFileSync('data/city.gz'),
  people: zlib.gzipSync(fs.readFileSync('data/people.bin'), { level: 9 }),
  a350: fs.readFileSync('data/a350.gz'),
  vietjet: fs.readFileSync('data/vietjet.gz'),
  airport: fs.readFileSync('data/airport.gz'),
  film: fs.readFileSync('data/phim.mp4'),
  sound: JSON.parse(fs.readFileSync('data/sound.json', 'utf8')),
  fonts: fs.readFileSync('data/fonts.css', 'utf8')
};
const publicDir = 'build/vercel-online/public';

async function bundle(assets, entry = 'src/main.js') {
  const virtual = {
    name: 'virtual',
    setup(b) {
      b.onResolve({ filter: /^virtual:/ }, a => ({ path: a.path, namespace: 'v' }));
      b.onLoad({ filter: /.*/, namespace: 'v' }, a => {
        const k = a.path.slice(8);
        return { contents: 'export default ' + JSON.stringify(assets[k]), loader: 'js' };
      });
    }
  };
  return (await es.build({ ...base, entryPoints: [entry], plugins: [virtual] })).outputFiles[0].text;
}

async function build() {
  const t = Date.now();
  const worker = (await es.build({ ...base, entryPoints: ['src/worker.js'] })).outputFiles[0].text;
  const html = fs.readFileSync('index.html', 'utf8')
    .replace('__FONTS__', () => data.fonts);
  const app = await bundle({
    worker, sound: data.sound, city: data.city.toString('base64'),
    people: data.people.toString('base64'), a350: data.a350.toString('base64'), vietjet: data.vietjet.toString('base64'),
    airport: data.airport.toString('base64'), film: data.film.toString('base64')
  });
  const standalone = html.replace('__APP__', () => `<script>${app.replace(/<\/script/g, '<\\/script')}</script>`);
  fs.mkdirSync('build/shots', { recursive: true });
  fs.writeFileSync('build/game.html', standalone);
  console.log(`build/game.html  ${(standalone.length / 1e6).toFixed(1)} MB  ${((Date.now() - t) / 1000).toFixed(1)} giây`);

  if (!process.argv.includes('--online')) return;
  const filenames = new Set();
  fs.mkdirSync(`${publicDir}/assets`, { recursive: true });
  const asset = (name, ext, bytes) => {
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    const filename = `${name}-${hash}.${ext}`;
    filenames.add(filename);
    fs.writeFileSync(`${publicDir}/assets/${filename}`, bytes);
    return `/assets/${filename}`;
  };
  const onlineApp = await bundle({
    worker: asset('worker', 'js', worker), city: asset('city', 'gz', data.city),
    people: asset('people', 'gz', data.people), a350: asset('a350', 'gz', data.a350), vietjet: asset('vietjet', 'gz', data.vietjet),
    airport: asset('airport', 'gz', data.airport), film: asset('film', 'mp4', data.film),
    sound: Object.fromEntries(Object.entries(data.sound).map(([key, clip]) => [key, asset('sound', 'bin', Buffer.from(clip, 'base64'))]))
  });
  const script = asset('game', 'js', onlineApp);
  const boot = await bundle({ app: script }, 'src/boot.js');
  const fonts = data.fonts.replace(/url\(data:font\/([^;]+);base64,([A-Za-z0-9+/=]+)\)/g,
    (_, type, encoded) => `url(${asset('font', type, Buffer.from(encoded, 'base64'))})`);
  const onlineHtml = fs.readFileSync('index.html', 'utf8').replace('__FONTS__', () => fonts);
  fs.writeFileSync(`${publicDir}/index.html`, onlineHtml.replace('__APP__', () => `<script>${boot.replace(/<\/script/g, '<\\/script')}</script>`));
  for (const filename of fs.readdirSync(`${publicDir}/assets`)) {
    if (/^(city|people|a350|vietjet|airport|worker|film|sound|game|font)-[0-9a-f]{16}\.(gz|js|mp4|bin|woff2?)$/.test(filename) && !filenames.has(filename))
      fs.unlinkSync(`${publicDir}/assets/${filename}`);
  }
}

await build();

if (process.argv.includes('--canh')) {
  console.log('Đang canh thư mục src. Lưu tệp xong thì tải lại trang game. Ctrl+C để dừng.');
  let timer = null;
  const again = () => {
    clearTimeout(timer);
    timer = setTimeout(() => build().catch(e => console.log(e.message)), 150);
  };
  fs.watch('src', again);
  fs.watch('index.html', again);
}
