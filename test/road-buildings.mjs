import assert from 'node:assert/strict';
import fs from 'node:fs';
import {City} from '../src/city.js';
import {adorn} from '../src/places.js';
import {segDist} from '../src/util.js';
import {nguyenKimMesh} from '../src/nguyenkim.js';
const bytes=fs.readFileSync('data/city.bin'),c=new City(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
adorn(c);
let checked=0;
for(let i=0;i<c.nb;i++) {
  if(c.skip.has(i)||c.bk[i*4]>>4)continue;
  const x=c.bx[i],z=c.bz[i],fx=Math.sin(c.ba[i]),fz=Math.cos(c.ba[i]),w=c.bw[i]/2,d=c.bd[i]/2,R=Math.hypot(w,d);
  for(const e of c.tE[c.tileOf(x,z)]||[]) {
    if(!e.name||e.cls>6||e.hw<2.5||e.br)continue;
    for(let j=1;j<e.n;j++) {
      if(segDist(x,z,e.x[j-1],e.z[j-1],e.x[j],e.z[j])>R+e.hw+1)continue;
      for(const[u,v]of[[-w,-d],[-w,d],[w,-d],[w,d],[0,0]])
        assert(e.hw+.3-segDist(x+fz*u+fx*v,z-fx*u+fz*v,e.x[j-1],e.z[j-1],e.x[j],e.z[j])<=.51,'House '+i+' crosses '+c.names[e.name]);
    }
  }checked++;
}
for(const b of c.cmp) for(const w of b.W) for(let u=0;u<=w.L;u+=.5) for(const v of[-w.w/2,0,w.w/2]) {
  const x=w.X0+w.ux*u-w.uz*v,z=w.Z0+w.uz*u+w.ux*v;
  for(const e of c.tE[c.tileOf(x,z)]||[]) {
    if(!e.name||e.cls>6||e.hw<2.5||e.br)continue;
    for(let j=1;j<e.n;j++)assert(segDist(x,z,e.x[j-1],e.z[j-1],e.x[j],e.z[j])>=e.hw+.55,'Landmark '+b.id+' crosses '+c.names[e.name]);
  }
}
assert(c.cmp.some(b=>b.id==='toa-an-cu'));
assert(c.skip.has(132303),'Imaginary park tower remains');
const nk=nguyenKimMesh({solid(){},lamp(){}});
for(let i=0;i<nk.n;i++) {
 const x=nk.cx+nk.i16[i*12]/nk.sc,z=nk.cz+nk.i16[i*12+2]/nk.sc;
 for(const e of c.tE[c.tileOf(x,z)]||[])if(e.name&&e.hw>=2.5&&e.cls<=6)for(let j=1;j<e.n;j++)assert(segDist(x,z,e.x[j-1],e.z[j-1],e.x[j],e.z[j])>=e.hw+1,'Nguyen Kim crosses road');
}
for(const id of['goc','goc2']) {
  const w=c.cmp.find(b=>b.id===id).W[0];
  assert(Math.abs(w.ux*66.55+w.uz*8.95)<.25,'Corner not parallel to Phan Dinh Phung');
}
console.log({checked,repairs:c.roadFits.length,removed:c.roadFits.filter(q=>q.removed).length,handmadeBuildings:c.cmp.length,result:'PASS'});
