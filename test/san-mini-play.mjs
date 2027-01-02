import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { SPORTS, sportPoint } from '../src/sports.js';
import { LOCAL_VENUES, venuePoint } from '../src/localvenues.js';

const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox','--enable-gpu','--ignore-gpu-blocklist','--allow-file-access-from-files','--force_high_performance_gpu','--use-angle=d3d11']});
try{
  const p=await browser.newPage(),errors=[],wait=ms=>new Promise(r=>setTimeout(r,ms));
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await p.setViewport({width:1440,height:900});
  await p.goto(pathToFileURL(path.resolve('build/game.html')).href+'#q=high');
  await p.waitForFunction(()=>window.GAME?.ready,{timeout:120000});
  await p.evaluate(()=>{GAME.start(true);GAME.flow=0;GAME.ui.act('spots');GAME.V.hour=10;});
  const search=async text=>{
    await p.click('#spot-search');await p.keyboard.down('Control');await p.keyboard.press('KeyA');await p.keyboard.up('Control');await p.keyboard.press('Backspace');
    await p.type('#spot-search',text);await wait(120);
  };
  await search('cay xang');
  assert.equal(await p.$$eval('#spots .spot:not([hidden])',els=>els.length),4);
  await search('hoang tu');
  assert.match(await p.$eval('#spots .spot:not([hidden])',e=>e.textContent),/Hoàng Tử 1/);
  await search('');
  await p.type('#spot-search','quan doi');
  await p.waitForSelector('#spots .spot:not([hidden])',{visible:true});
  assert.match(await p.$eval('#spots .spot:not([hidden])',e=>e.textContent),/Quận Đội/);
  await p.click('#spots .spot:not([hidden])');await wait(4000);
  const target=sportPoint(SPORTS.find(s=>s.id==='san-quan-doi'),0,-10);
  await p.evaluate(([x,z])=>{const h=GAME.hero;h.cy=h.yaw=Math.atan2(x-h.x,z-h.z);},target);
  await p.keyboard.down('KeyW');
  try{await p.waitForFunction(([x,z])=>Math.hypot(GAME.hero.x-x,GAME.hero.z-z)<1,{timeout:8000,polling:40},target);}finally{await p.keyboard.up('KeyW');}
  await p.evaluate(()=>{GAME.free=true;GAME.ui.toast=()=>{};document.body.classList.add('bare');});
  let shots=0;
  const selected=process.env.MINI_IDS?.split(',');
  const shot=async(name,s,u,v,y,hour=10,weather={})=>{
    const P=s.kind?venuePoint:sportPoint,pos=P(s,u,v),look=P(s,0,-s.depth*.55);
    await p.evaluate(({pos,look,y,hour,weather})=>{
      Object.assign(GAME.V,{pos:[pos[0],y,pos[1]],yaw:Math.atan2(look[0]-pos[0],look[1]-pos[1]),pitch:Math.atan2(1.2-y,Math.hypot(look[0]-pos[0],look[1]-pos[1])),hour,fov:65/57.3});
      Object.assign(GAME.opt,{cl:.25,gray:0,rain:0,wet:0,mist:0},weather);
    },{pos,look,y,hour,weather});
    await wait(1500);await p.waitForFunction(()=>GAME.W.left===0&&!GAME.W.done.length,{timeout:45000}).catch(()=>0);await wait(500);
    const f=`build/shots/mini-${name}.jpg`;await p.screenshot({path:f,type:'jpeg',quality:90});console.log(f);shots++;
  };
  fs.mkdirSync('build/shots',{recursive:true});
  for(const s of SPORTS)if(!selected||selected.includes(s.id))await shot(s.id,s,s.width*.4,23,26);
  for(const s of LOCAL_VENUES)if(!selected||selected.includes(s.id))await shot(s.id,s,s.width*.25,13,8);
  const cafe=LOCAL_VENUES.find(s=>s.kind==='cafe');
  await shot('hoang-tu-interior',cafe,0,-13,1.7,20);
  const q=SPORTS.find(s=>s.id==='san-quan-doi');
  for(const[name,h,weather]of [['cloud',11,{cl:1,gray:.5}],['rain',15,{rain:1,wet:1,gray:1}],['dusk',17.5,{cl:.3}],['night',21,{cl:.2}]])await shot(name,q,0,-9,2,h,weather);
  assert.deepEqual(errors,[]);console.log(`PASS: tìm địa điểm, đi vào sân Quận Đội, ${shots} góc nhìn và không lỗi JavaScript`);
}finally{await browser.close();}
