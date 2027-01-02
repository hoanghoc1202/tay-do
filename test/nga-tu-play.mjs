import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import puppeteer from 'puppeteer-core';
import {CORNER_STORES,cornerPoint,CATALOG,JUNCTION} from '../src/cornerdata.js';
import {LOCAL_VENUES,venuePoint} from '../src/localvenues.js';
import {SPORTS,sportPoint} from '../src/sports.js';
const touch=process.argv.includes('--touch'),browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox','--enable-gpu','--ignore-gpu-blocklist','--allow-file-access-from-files','--force_high_performance_gpu','--use-angle=d3d11']});
try{
  const p=await browser.newPage(),errors=[],wait=ms=>new Promise(r=>setTimeout(r,ms));p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await p.setViewport({width:touch?932:1440,height:touch?430:900,isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  await p.goto(pathToFileURL(path.resolve('build/game.html')).href+'#q=high');await p.waitForFunction(()=>window.GAME?.ready,{timeout:120000});
  await p.evaluate(()=>{GAME.start(true);GAME.flow=0;GAME.V.hour=10;});
  const put=async pos=>p.evaluate(([x,z])=>GAME.P.put(x,z,0,-.07,.06),pos);
  const walk=async pos=>{
    await p.evaluate(([x,z])=>{const h=GAME.hero;h.cy=h.yaw=Math.atan2(x-h.x,z-h.z);},pos);
    await p.keyboard.down('KeyW');await p.keyboard.down('ShiftLeft');
    try{await p.waitForFunction(([x,z])=>Math.hypot(GAME.hero.x-x,GAME.hero.z-z)<.6,{timeout:14000,polling:30},pos);}finally{await p.keyboard.up('KeyW');await p.keyboard.up('ShiftLeft');}
  };
  fs.mkdirSync('build/shots',{recursive:true});let shots=0;
  const shot=async name=>{await p.screenshot({path:`build/shots/corner-${touch?'touch-':''}${name}.jpg`,type:'jpeg',quality:90});shots++;};
  for(const s of CORNER_STORES){
    await put(cornerPoint(s,16,-2));await wait(900);await walk(cornerPoint(s,16,7));
    if(!touch){await put(cornerPoint(s,-2,18));await walk(cornerPoint(s,7,18));}
    await walk(cornerPoint(s,16,18));await walk(cornerPoint(s,16,30));await walk(cornerPoint(s,22,30));
    const[id,,price]=CATALOG[s.kind][0],before=await p.evaluate(()=>GAME.quest.s.money);
    await p.waitForFunction(()=>!!GAME.localCommerce.option());
    if(touch)await p.tap('#touch-interact');else await p.keyboard.press('KeyE');
    await p.waitForSelector('#p-corner:not([hidden])',{visible:true});
    const selector=`#p-corner button[data-item="${id}"]`;if(touch)await p.tap(selector);else await p.click(selector);
    assert.equal(await p.evaluate(()=>GAME.quest.s.money),before-price);
    assert.equal(await p.evaluate(key=>GAME.quest.s.localPurchases[key],s.id+':'+id),1);
    assert.equal(await p.evaluate(id=>[...GAME.localCommerce.staff.keys()].filter(k=>k.startsWith(id+'-customer-')).length,s.id),s.kind==='dental'?2:6);
    if(!touch)await shot(s.id+'-checkout');
    await p.keyboard.press('Escape');await p.waitForSelector('#p-corner[hidden]');
    if(!touch){
      const pos=cornerPoint(s,16,3),look=cornerPoint(s,16,26);
      await p.evaluate(({pos,look})=>{GAME.free=true;Object.assign(GAME.V,{pos:[pos[0],2.1,pos[1]],yaw:Math.atan2(look[0]-pos[0],look[1]-pos[1]),pitch:.06,fov:75/57.3});},{pos,look});await wait(700);await shot(s.id+'-interior');await p.evaluate(()=>GAME.free=false);
    }
    console.log('PASS two entrances and purchase',s.id);
  }
  const saved=await p.evaluate(()=>({...GAME.quest.s.localPurchases}));
  await p.reload();await p.waitForFunction(()=>window.GAME?.ready,{timeout:120000});await p.evaluate(()=>{GAME.start(false);GAME.flow=0;});
  assert.deepEqual(await p.evaluate(()=>GAME.quest.s.localPurchases),saved);
  const cafe=LOCAL_VENUES.find(s=>s.kind==='cafe');await put(venuePoint(cafe,0,-2));await walk(venuePoint(cafe,0,-14));
  await p.waitForFunction(()=>GAME.localCommerce.workers.length===2,{timeout:15000});
  if(touch)await p.tap('#touch-interact');else await p.keyboard.press('KeyE');
  await p.waitForFunction(()=>GAME.localCommerce.workers.some(w=>w.phase==='rack'),{timeout:15000});
  assert(await p.evaluate(()=>GAME.localCommerce.workers.every(w=>!w.m.dead&&w.m.job==='local-service')));
  if(!touch){
    const pos=venuePoint(cafe,-2.7,-12.8),look=venuePoint(cafe,-6.5,-16);
    await p.evaluate(({pos,look})=>{GAME.free=true;document.body.classList.add('bare');GAME.ui.toast=()=>{};Object.assign(GAME.V,{pos:[pos[0],2,pos[1]],yaw:Math.atan2(look[0]-pos[0],look[1]-pos[1]),pitch:-.1,fov:65/57.3,hour:20});},{pos,look});await wait(700);await shot('bida-rack');
    for(const[name,hour,weather]of [['sun',10,{cl:.2}],['cloud',11,{cl:1,gray:.6}],['rain',15,{rain:1,wet:1,gray:1}],['dusk',17.5,{cl:.3}],['night',21,{cl:.3}]]){
      const j=JUNCTION,pos=[j.x-j.bx*103,76,j.z-j.bz*103];
      await p.evaluate(({pos,j,hour,weather})=>{Object.assign(GAME.V,{pos,yaw:Math.atan2(j.x-pos[0],j.z-pos[2]),pitch:Math.atan2(-74,103),hour,fov:70/57.3});Object.assign(GAME.opt,{cl:.25,gray:0,rain:0,wet:0,mist:0},weather);},{pos,j,hour,weather});
      await wait(1500);await p.waitForFunction(()=>GAME.W.left===0&&!GAME.W.done.length,{timeout:45000}).catch(()=>0);await wait(300);await shot(name);
    }
    const s=SPORTS.find(s=>s.id==='san-quan-doi'),u=-s.width/2+15,v=-34;
    await p.evaluate(()=>{GAME.free=false;document.body.classList.remove('bare');});
    await put(sportPoint(s,u-13.4,v));await walk(sportPoint(s,u-10.5,v));
    await put(sportPoint(s,u-7.5,v-22));await walk(sportPoint(s,u-7.5,v-18));
    await put(sportPoint(s,u-7.5,v+22));await walk(sportPoint(s,u-7.5,v+18));
    const gatePos=sportPoint(s,u-8,v+3),gateLook=sportPoint(s,u-12,v);
    await p.evaluate(({pos,look})=>{GAME.free=true;Object.assign(GAME.V,{pos:[pos[0],2.3,pos[1]],yaw:Math.atan2(look[0]-pos[0],look[1]-pos[1]),pitch:0,hour:10});Object.assign(GAME.opt,{rain:0,wet:0,gray:0,cl:.2});},{pos:gatePos,look:gateLook});await wait(1500);await shot('cong-san');
  }
  assert.deepEqual(errors,[]);console.log(`PASS: ${touch?'touch':'PC'}, saved inventory survives reload, staff re-rack, ${shots} screenshots`);
}finally{await browser.close();}
