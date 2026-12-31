// Optional test tool, outside application dependencies:
// PLAYWRIGHT_MODULE=/path/to/playwright node test/ios-webkit.mjs [origin]
// WebKit on a computer is useful coverage, not a physical iPhone memory test.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {once} from 'node:events';
const {webkit,devices}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
let server;
const origin=process.argv[2]||await(async()=>{
  const root=new URL('../build/vercel-online/public/',import.meta.url);
  server=createServer(async(req,res)=>{
    const file=req.url==='/'?'index.html':req.url.slice(1);
    if(file!=='index.html'&&!/^assets\/[\w-]+\.(js|gz|bin|mp4|woff2?)$/.test(file))return res.writeHead(404).end();
    try{const data=await readFile(new URL(file,root));res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(data);}catch{res.writeHead(404).end();}
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');return `http://127.0.0.1:${server.address().port}`;
})();
const browser=await webkit.launch({headless:true});
try{
  const page=await browser.newPage({...devices['iPhone 14 Pro Max']}),errors=[],audio=[];
  // A native audio startup promise can stall without rejecting on a mobile browser.
  await page.addInitScript(()=>{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio)Audio.prototype.resume=()=>new Promise(()=>{});});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/assets/sound-'))audio.push(r.url());});
  await page.goto(origin,{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.GAME?.ready,null,{timeout:120000});
  await page.waitForSelector('#load',{state:'hidden'});
  await page.locator('#player-name').fill('Thử WebKit');await page.locator('#go-in').tap();
  await page.waitForFunction(()=>!GAME.intro&&GAME.clock>2);
  assert.equal(await page.evaluate(()=>GAME.sound.ctx),undefined);
  assert.equal(audio.length,0,'No audio decoding during iPhone entry');
  await page.setViewportSize({width:932,height:430});
  await page.waitForFunction(()=>GAME.R.W>GAME.R.H);
  await page.evaluate(()=>GAME.ui.panel('set'));await page.locator('#enable-audio').tap();
  await page.waitForFunction(()=>document.querySelector('#enable-audio').textContent==='Thử bật lại âm thanh',null,{timeout:15000});
  assert.equal(await page.locator('#enable-audio').isEnabled(),true);
  assert.equal(audio.length,0,'Stalled audio device must not start decoding assets');
  await page.evaluate(()=>GAME.ui.panel(null));
  const clock=await page.evaluate(()=>GAME.clock);
  await page.waitForFunction(clock=>GAME.clock>clock+2,clock);
  await page.screenshot({path:'build/shots/ios-webkit-play.png'});
  await page.evaluate(()=>localStorage.setItem('taydo.ios-starting','true'));
  await page.reload();await page.waitForFunction(()=>window.GAME?.ready,null,{timeout:120000});
  await page.waitForSelector('#load',{state:'hidden'});
  assert.equal(await page.evaluate(()=>GAME.recovered&&GAME.safe),true);
  await page.locator('#go-in').tap();
  await page.waitForFunction(()=>!GAME.intro&&GAME.clock>2);
  assert.equal(await page.evaluate(()=>GAME.sound.ctx),undefined);
  assert.equal(await page.locator('#sorry').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('WebKit iPhone profile: silent entry, rotation, unavailable/stalled audio and interrupted-session recovery PASS');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
