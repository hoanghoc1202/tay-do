import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {City} from '../src/city.js';
import {adorn} from '../src/places.js';
import {World} from '../src/world.js';
import {cornerMeshes} from '../src/cornerbuild.js';
import {CORNER_STORES,cornerPoint,cornerLocal,CATALOG,CU,CV} from '../src/cornerdata.js';
import {LocalCommerce} from '../src/localcommerce.js';
import {Town} from '../src/town.js';
import {segDist} from '../src/util.js';
import {LOCAL_VENUES,venuePoint} from '../src/localvenues.js';
const b=gunzipSync(fs.readFileSync('data/city.gz')),city=new City(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));adorn(city);
const solids=[],meshes=cornerMeshes({solid(H,a,b,c,d){solids.push(H.X((a+b)/2,(c+d)/2),H.Z((a+b)/2,(c+d)/2),H.fx,H.fz,(b-a)/2,(d-c)/2);},lamp(){},fin(m){m.orient();return m.out();}}),W=Object.assign(Object.create(World.prototype),{city,solids:new Float32Array(solids),T:new Map()});
test('Bốn góc đúng phía; mỗi cửa hàng có hai lối vào thông tới quầy',()=>{
  assert.equal(CORNER_STORES.length,4);assert.equal(new Set(CORNER_STORES.map(s=>s.su+','+s.sv)).size,4);
  for(const s of CORNER_STORES){
    for(const[u,v]of [[1,1],[16,18],[30,34]]){const p=cornerPoint(s,u,v),r=cornerLocal(s,...p);assert(Math.hypot(r[0]-u,r[1]-v)<1e-8);assert.equal(W.floor(...p,.06),.06);}
    for(let u=-2;u<23;u+=.25)assert.equal(W.hit(...cornerPoint(s,u,CV/2),.28,.06),false,`${s.id} cửa 3/2 u=${u}`);
    for(let v=-2;v<31;v+=.25)assert.equal(W.hit(...cornerPoint(s,CU/2,v),.28,.06),false,`${s.id} cửa Nguyễn Văn Linh v=${v}`);
    for(let u=16;u<22;u+=.25)assert.equal(W.hit(...cornerPoint(s,u,30),.28,.06),false,`${s.id} quầy`);
  }
  assert(meshes.every(m=>m.nv>1000&&m.y1<16));
});
test('Mặt tiền và đồ đạc không lấn lòng đường',()=>{
  for(let i=0;i<solids.length;i+=6){const[x,z,fx,fz,w,d]=solids.slice(i,i+6);for(const[u,v]of [[-w,-d],[w,-d],[-w,d],[w,d]]){
    const px=x+fz*u+fx*v,pz=z-fx*u+fz*v;
    for(const e of city.E)for(let k=1;k<e.n;k++)if(Math.abs(e.x[k]-px)<200&&Math.abs(e.z[k]-pz)<200)assert(segDist(px,pz,e.x[k-1],e.z[k-1],e.x[k],e.z[k])>e.hw+.3,`Lấn đường ${city.names[e.name]}`);
  }}
});
function game(s){const p=cornerPoint(s,22,30),G={intro:false,online:{active:false},mall:{on:false},P:{mode:'walk'},hero:{x:p[0],z:p[1],y:.06,st:'foot'},quest:{s:{money:1e8},save(){G.saved=JSON.parse(JSON.stringify(this.s));}},ui:{open:'corner',toast(){},sync(){}}};G.localCommerce=new LocalCommerce(G);G.localCommerce.active=s.id;return G;}
test('Cả bốn quầy trừ đúng tiền, lưu hàng, chặn mua từ xa và mua trùng',()=>{
  for(const s of CORNER_STORES){const G=game(s),C=G.localCommerce,[id,,price]=CATALOG[s.kind][0];assert(C.buy(s.id,id));assert.equal(G.quest.s.money,1e8-price);assert.equal(G.saved.localPurchases[s.id+':'+id],1);
    const money=G.quest.s.money;if(s.kind!=='dental'){assert.equal(C.buy(s.id,id),false);assert.equal(G.quest.s.money,money);}
    G.hero.x+=100;assert.equal(C.buy(s.id,CATALOG[s.kind][1][0]),false);assert.equal(G.quest.s.money,money);
  }
});
test('Thiếu tiền, mã hàng không hợp lệ và online không làm thay đổi tiền/đồ',()=>{
  const s=CORNER_STORES[0],G=game(s),C=G.localCommerce,id=CATALOG[s.kind][0][0];G.quest.s.money=1000;
  assert.equal(C.buy(s.id,id),false);assert.equal(C.buy(s.id,'unknown'),false);G.online.active=true;G.quest.s.money=1e8;assert.equal(C.buy(s.id,id),false);assert.equal(G.quest.s.money,1e8);assert.deepEqual(C.owned,{});
});
test('Nhân viên đang làm việc không tự chặn bước chân của chính mình',()=>{
  const m={x:0,z:0,y:.06,job:'local-service',st:'walk'},T=Object.assign(Object.create(Town.prototype),{G:{planes:[]},rides:[],men:[m]});
  assert.equal(T.block(.02,0,.22,.06,m),false);
  assert.equal(T.block(.02,0,.22,.06,{}),true);
});
test('Bi bida có ma trận hiển thị hữu hạn, không bị co về điểm không',()=>{
  const cafe=LOCAL_VENUES.find(s=>s.kind==='cafe'),p=venuePoint(cafe,0,-20),G={intro:false,mall:{on:false},V:{pos:[p[0],2,p[1]]},clock:10},C=new LocalCommerce(G);
  const A={rides:{},D:new Float32Array(128*12),n:0,addRide(id){this.rides[id]={};},put(){return this.n++*12;}};
  C.draw(A);assert.equal(A.n,128);
  for(let i=0;i<A.n;i++){const m=Array.from(A.D.slice(i*12,i*12+12));assert(m.every(Number.isFinite));assert.equal(m[0],1);assert.equal(m[5],1);assert.equal(m[10],1);}
});
