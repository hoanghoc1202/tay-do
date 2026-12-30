import assert from 'node:assert/strict';
import fs from 'node:fs';
import {City} from '../src/city.js';
import {adorn} from '../src/places.js';
import {tile} from '../src/tilegen.js';
import {M} from '../src/models.js';
import {segDist} from '../src/util.js';
const bytes=fs.readFileSync('data/city.bin'), city=new City(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
adorn(city);
const count={};
function check(id,x,z,rot,scale,source) {
  if(x < -780 || x > -625 || z < 65 || z > 215) return;
  // Full horizontal footprint of furniture; trunk/base for trees and utility
  // poles (tree crowns and streetlight arms may shade the road intentionally).
  const half=id===M.BENCH?[.8,.28]:id===M.PLANTER?[.95,.5]:id===M.LAMPB?[.75,.75]:
    [M.POLE,M.POLET,M.LAMPA].includes(id)?[.2,.2]:id<16?[.4,.4]:null;
  if(!half)return;
  count[id]=(count[id]||0)+1;
  for(const [u,v]of[[-half[0],-half[1]],[-half[0],half[1]],[half[0],-half[1]],[half[0],half[1]]]) {
    const px=x+(u*Math.cos(rot)+v*Math.sin(rot))*scale,pz=z+(-u*Math.sin(rot)+v*Math.cos(rot))*scale;
    for(const e of city.tE[city.tileOf(px,pz)]||[]) {
      if(e.cls>6||e.hw<2.5||!e.name)continue;
      for(let j=1;j<e.n;j++)assert(segDist(px,pz,e.x[j-1],e.z[j-1],e.x[j],e.z[j])>=e.hw+.1,
        `${source}: prop ${id} at ${x},${z} intrudes into ${city.names[e.name]}`);
    }
  }
}
const tiles=new Set([[-640,170],[-677,130],[-710,90],[-677,199],[-716,158],[-751,120]].map(p=>city.tileOf(...p)));
for(const t of tiles) {
  const result=tile(city,t,0),a=result.inst;
  for(let i=0;i<a.length;i+=8)check(a[i],a[i+1],a[i+3],a[i+4],a[i+5],'rendered tile');
}
assert(count[M.BENCH]>0&&count[M.PLANTER]>0&&count[M.LAMPB]>0);
console.log({tiles:tiles.size,props:count,result:'Park furniture, tree trunks and utility-pole bases stay outside roads: PASS'});
