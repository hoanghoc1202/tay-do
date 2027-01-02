import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { City } from '../src/city.js';
import { adorn } from '../src/places.js';
import { World } from '../src/world.js';
import { SPORTS, sportPoint } from '../src/sports.js';
import { LOCAL_VENUES, venuePoint } from '../src/localvenues.js';
import { sportsMeshes } from '../src/sportsbuild.js';
import { localVenueMeshes } from '../src/localvenuebuild.js';
import { segDist } from '../src/util.js';
import { SPOTS } from '../src/spots.js';
import { ROOMS } from '../src/rooms.js';

const b=gunzipSync(fs.readFileSync('data/city.gz')),city=new City(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
adorn(city);
const solids=[],ctx={solid(H,a,b,c,d){solids.push(H.X((a+b)/2,(c+d)/2),H.Z((a+b)/2,(c+d)/2),H.fx,H.fz,(b-a)/2,(d-c)/2);},lamp(){},fin(m){m.orient();return m.out();}};
const meshes=[...sportsMeshes(ctx),...localVenueMeshes(ctx)];
const W=Object.assign(Object.create(World.prototype),{city,solids:new Float32Array(solids),T:new Map()});

test('Đúng 2 sân 116 và 6 sân Quận Đội; kích thước sân nhỏ, dữ liệu hữu hạn',()=>{
  assert.equal(SPORTS.find(s=>s.id==='san-116').count,2);
  assert.equal(SPORTS.find(s=>s.id==='san-quan-doi').count,6);
  assert.equal(SPOTS[0].id,ROOMS[3].id,'Giữ điểm xuất phát và nhiệm vụ đầu game');
  for(const s of SPORTS){assert.equal(s.count,s.rows*s.cols);assert(s.width<130&&s.depth<210);assert(Math.abs(s.fx*s.fx+s.fz*s.fz-1)<1e-6);}
  for(const m of meshes){assert(m.nv>500);assert(Number.isFinite(m.y1)&&m.y1<12);assert(m.nv<200000);}
});

test('Đi từ cổng tới cửa từng sân qua hành lang chung, không xuyên lưới',()=>{
  for(const s of SPORTS){
    for(const[u,v]of [[0,-2],[0,-9],[-s.width/2+1.5,-12]]){
      const p=sportPoint(s,u,v);assert.equal(W.hit(...p,.25,.06),false,`${s.id} lối vào ${u},${v}`);assert.equal(W.floor(...p,.06),.06);
    }
    for(let row=0;row<s.rows;row++)for(let col=0;col<s.cols;col++){
      const stepW=(s.pitchWidth||20)+4,stepD=(s.pitchLength||40)+4,hw=(s.pitchWidth||20)/2,hl=(s.pitchLength||40)/2;
      const u=-s.width/2+3+col*stepW+stepW/2,v=-12-row*stepD-stepD/2;
      // From the side passage along the gap between rows, through a 2m gate.
      for(let x=-s.width/2+1.5;x<u-7.5;x+=.5)assert.equal(W.hit(...sportPoint(s,x,v+hl+2),.25,.06),false,`${s.id} hành lang hàng ${row}`);
      for(let z=v+hl+2;z>v+hl-3;z-=.3)assert.equal(W.hit(...sportPoint(s,u-7.5,z),.25,.06),false,`${s.id} cửa sân ${row},${col}`);
      assert.equal(W.hit(...sportPoint(s,u,v),.25,.06),false);
      assert.equal(W.hit(...sportPoint(s,u+hw+1.99,v+4),.25,.06),true);
      for(const side of [-1,1])for(let a=side*(hw+3);Math.abs(a)>hw+.5;a-=side*.2)
        assert.equal(W.hit(...sportPoint(s,u+a,v),.3,.06),false,`${s.id} cửa hông ${row},${col}`);
      for(let z=v-hl-2;z<v-hl+1;z+=.25)assert.equal(W.hit(...sportPoint(s,u-7.5,z),.3,.06),false,`${s.id} cửa sau ${row},${col}`);
      for(let a=-hw+1;a<hw;a+=3)for(let b=-hl+1;b<hl;b+=3)
        assert.equal(W.hit(...sportPoint(s,u+a,v+b),.25,.06),false,`${s.id} vật cản trong mặt sân ${row},${col}`);
    }
  }
});

test('Các cụm sân không đặt mặt cỏ, hành lang hoặc cột xuống sông/kênh',()=>{
  for(const s of SPORTS)for(let u=-s.width/2;u<=s.width/2;u+=2)for(let v=-s.depth;v<=0;v+=2)assert.equal(W.wet0(...sportPoint(s,u,v)),false,`${s.id} mặt bằng nằm trên nước tại ${u},${v}`);
});

test('Vào quán Hoàng Tử 1 và đi giữa hai dãy bàn bida; sân bơm xăng thông xe',()=>{
  const s=LOCAL_VENUES.find(s=>s.kind==='cafe');
  for(let v=-1;v>-s.depth+3;v-=.3)assert.equal(W.hit(...venuePoint(s,0,v),.25,.06),false,`Quán: ${v}`);
  assert.equal(W.hit(...venuePoint(s,5,-20),.25,.06),true,'Bàn bida phải có va chạm');
  for(const s of LOCAL_VENUES.filter(s=>s.kind==='petrol'))for(let v=-1;v>-s.depth+5;v-=.3)assert.equal(W.hit(...venuePoint(s,s.width*.14,v),.5,.06),false,s.id);
});

test('Cột, tường, lưới, bồn bơm mới không nằm trong lòng đường',()=>{
  for(let i=0;i<solids.length;i+=6){
    const[x,z,fx,fz,w,d]=solids.slice(i,i+6);
    for(const[u,v]of [[-w,-d],[w,-d],[-w,d],[w,d]]){
      const px=x+fz*u+fx*v,pz=z-fx*u+fz*v;
      for(const e of city.E){if(Math.abs(e.x[0]-px)>e.len+150||Math.abs(e.z[0]-pz)>e.len+150)continue;
        for(let k=1;k<e.n;k++)if(Math.abs(e.x[k]-px)<200&&Math.abs(e.z[k]-pz)<200)assert(segDist(px,pz,e.x[k-1],e.z[k-1],e.x[k],e.z[k])>e.hw+.3,`Lấn ${city.names[e.name]} tại ${px},${pz}`);
      }
    }
  }
});
