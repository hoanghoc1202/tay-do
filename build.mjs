// node build.mjs          dựng bản thử, còn đọc được mã
// node build.mjs --nen    dựng bản nén để gửi người chơi
// node build.mjs --canh   canh thư mục src, hễ lưu tệp là dựng lại
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as es from 'esbuild';

const minify = process.argv.includes('--nen');
const base = { bundle: true, minify, write: false, format: 'iife', target: 'es2022', charset: 'utf8' };
const b64 = f => fs.readFileSync(f).toString('base64');
const data = {
  city: b64('data/city.gz'),
  people: zlib.gzipSync(fs.readFileSync('data/people.bin'), { level: 9 }).toString('base64'),
  film: b64('data/phim.mp4'),
  sound: fs.readFileSync('data/sound.json', 'utf8'),
  fonts: fs.readFileSync('data/fonts.css', 'utf8')
};

async function build() {
  const t = Date.now();
  const worker = (await es.build({ ...base, entryPoints: ['src/worker.js'] })).outputFiles[0].text;
  const virtual = {
    name: 'virtual',
    setup(b) {
      b.onResolve({ filter: /^virtual:/ }, a => ({ path: a.path, namespace: 'v' }));
      b.onLoad({ filter: /.*/, namespace: 'v' }, a => {
        const k = a.path.slice(8);
        const text = k === 'city' || k === 'people' || k === 'film' ? '"' + data[k] + '"' : k === 'sound' ? data.sound : JSON.stringify(worker);
        return { contents: 'export default ' + text, loader: 'js' };
      });
    }
  };
  const app = (await es.build({ ...base, entryPoints: ['src/main.js'], plugins: [virtual] })).outputFiles[0].text;
  const html = fs.readFileSync('index.html', 'utf8')
    .replace('__FONTS__', () => data.fonts)
    .replace('__APP__', () => app.replace(/<\/script/g, '<\\/script'));
  fs.mkdirSync('build/shots', { recursive: true });
  fs.writeFileSync('build/game.html', html);
  console.log(`build/game.html  ${(html.length / 1e6).toFixed(1)} MB  ${((Date.now() - t) / 1000).toFixed(1)} giây`);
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
