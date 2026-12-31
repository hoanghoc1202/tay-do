// Original reconstruction inspired by public hotel photos, not a floor plan.
// See docs/MUONG-THANH.md. All room doors have actual collision-free openings.
import { L } from './layers.js';
import { F } from './mesh.js';
const CREAM = [234, 224, 201], GOLD = [185, 144, 69], WOOD = [111, 71, 48], WHITE = [248, 244, 229];
export function hotelInterior(b) {
  const {H,m,s,k}=b, h=b.height=k===0?5.7:2.85, w=s.w, d=s.d;
  const box=(a,c,v,z,y,t,col=CREAM,ly=L.WHITE,solid=true,flags=0)=>b.block(a,c,v,z,y,t,col,ly,solid,flags);
  b.mat(CREAM,L.MARBLE,F.SHINY);H.top(-w,w,0,-d,-1,0,0,w,d/2);
  b.mat([245,239,220]);H.under(-w,w,h,-d,-1);
  box(-w-.1,-w,-d,-1,0,h);box(w,w+.1,-d,-1,0,h);box(-w,w,-d-.1,-d,0,h);
  box(-w,-3,-1.2,-1,0,h);box(3,w,-1.2,-1,0,h);
  if(k)box(-3,3,-1.2,-1,0,h);
  else b.text(48,0,3.7,9,-d+.18,.8);
  // Coffered ceiling, gold cornices and warm recessed lighting.
  for(const u of[-w+.2,w-.2,-2.8,2.8])box(u-.05,u+.05,-d,-1,h-.12,h,GOLD,L.METAL,false);
  for(let v=-4;v>-d;v-=4){
    box(-w,w,v-.06,v+.06,h-.13,h,WHITE,L.WHITE,false);
    b.mat([255,231,172],L.WHITE,F.SIGN,165);H.box(-.25,.25,h-.18,h-.14,v-.11,v+.11);
  }
  b.text(1,0,2.1,3,-1.24,.4);
  if(k===0)lobby(b,box);
  else if(k===1||k===2)publicFloor(b,box);
  else bedrooms(b,box);
}
function lobby(b,box){
  const{H,m}=b;
  // Reception in warm stone with fluted golden backdrop.
  box(-8.8,-4.3,-17,-9,0,.95,WOOD,L.WOOD);
  box(-4.45,-4.2,-17,-9,0,1.15,CREAM,L.MARBLE);
  box(-8.9,-4.1,-17.1,-8.9,1.15,1.22,WHITE,L.MARBLE,false,F.SHINY);
  box(-9.45,-9.2,-18,-7,0,4.8,WOOD,L.WOOD);
  for(let v=-17.8;v<-7;v+=.28)box(-9.18,-9.1,v,v+.045,.3,4.7,GOLD,L.METAL,false);
  b.text(49,-6.6,2.1,4,-8.85,.65); b.monitor(-5.6,-12);b.monitor(-5.6,-15);
  b.person(-6.2,-12.2,'nu4',true,Math.PI/2);b.person(-6.2,-15,'nam3',true,Math.PI/2);
  b.point('hotel',-3,-12,'E · Hỏi lễ tân khách sạn');
  // Two lounge groups keep the central route to the lifts clear.
  for(const v of[-9,-19]){
    box(4.3,8.5,v-1.4,v+1.4,0,.06,[132,99,72],L.PAVE,false);
    box(7.5,8.4,v-1.25,v+1.25,.15,.48,[166,133,92]);box(8.1,8.45,v-1.3,v+1.3,.45,1.1,[166,133,92]);
    b.chair(4.7,v-1,Math.PI/2,[147,119,88]);b.chair(4.7,v+1,Math.PI/2,[147,119,88]);
    box(5.7,6.8,v-.7,v+.7,.45,.51,WOOD,L.WOOD);
    box(6.1,6.4,v-.3,v+.3,0,.45,GOLD,L.METAL,false);
  }
  // Tiered crystal chandelier, built from small lit prisms.
  for(let j=0;j<3;j++)for(let i=0;i<16;i++){
    const a=i*Math.PI/8,r=1.2-j*.3,u=Math.cos(a)*r,v=-12+Math.sin(a)*r;
    b.mat([255,232,185],L.WHITE,F.SIGN,110);H.box(u-.045,u+.045,4.1+j*.25,4.75+j*.25,v-.045,v+.045);
  }
  for(const v of[-4,-25])for(const u of[-8.7,8.7]){
    b.mat(GOLD,L.METAL);m.cyl(H.X(u,v),b.y,H.Z(u,v),.24,b.y+.65,.34,12,true);
    b.mat([74,121,72],L.HEDGE);m.ball(H.X(u,v),b.y+1.1,H.Z(u,v),.62,10,7,1.2);
  }
}
function publicFloor(b,box){
  b.text(b.k===1?53:54,0,1.9,7,-b.s.d+.18,.65);
  if(b.k===1){
    for(const side of[-1,1])for(const v of[-6,-13,-20]){
      const u=side*6;b.table(u,v);
      for(const dx of[-1.25,1.25])b.chair(u+dx,v,dx>0?-Math.PI/2:Math.PI/2,[162,117,75]);
    }
  }else{
    for(const side of[-1,1])for(let v=-6;v>-24;v-=2.2)for(const u of[4.3,6,7.7])b.chair(side*u,v,0,[126,83,61]);
    box(-8.5,8.5,-3.6,-1.8,0,.25,WOOD,L.WOOD);
  }
}
function bedrooms(b,box){
  const {H,m,k}=b;let number=0;
  for(let row=0;row<3;row++)for(const side of[-1,1]){
    const lo=-9.5-row*8,hi=lo+5.8,door=hi-1.5,room=number++;
    const B=(a,c,v,z,y,t,col,ly,solid=true,flags=0)=>box(side<0?-c:a,side<0?-a:c,v,z,y,t,col,ly,solid,flags);
    // Carpet, timber skirtings and acoustic wall panels.
    B(3.05,9.4,lo,hi,0,.025,[236,226,207],L.HOTELCARPET,false);
    B(3,9.5,lo-.08,lo+.08,0,2.85,CREAM);B(3,9.5,hi-.08,hi+.08,0,2.85,CREAM);
    for(const[v,z]of[[lo,door-.6],[door+.6,hi]])B(2.94,3.06,v,z,0,2.85,CREAM);
    B(2.94,3.06,door-.6,door+.6,2.25,2.85,CREAM);
    B(3.08,4.18,door+.61,door+.67,.05,2.21,WOOD,L.WOOD); // door held open into room
    B(9.30,9.4,lo,hi,0,.15,WOOD,L.WOOD,false);
    const sign=side>0?H.sub(3.08,door+.95,0,-1):H.sub(-3.08,door+.95);
    sign.fx=-side*H.rx;sign.fz=-side*H.rz;sign.rx=sign.fz;sign.rz=-sign.fx;
    b.text(56+room,0,1.5,.75,0,.20,sign);
    b.point('hotel-room',side*4.5,door,'E · Thông tin phòng '+String(room+1).padStart(2,'0'));
    // Padded headboard and either a king bed or twin beds.
    B(5,9.1,lo+.2,lo+.35,0,1.3,[160,126,87],L.WOOD);
    const twin=k<24&&room%2===1;
    for(const[a,c]of twin?[[5.1,6.4],[7.2,8.5]]:[[5.5,8.2]]){
      B(a,c,lo+.4,lo+2.5,0,.34,WOOD,L.WOOD);B(a-.04,c+.04,lo+.38,lo+2.55,.34,.61,WHITE);
      B(a+.1,c-.1,lo+.5,lo+.94,.61,.76,WHITE);
      B(a-.02,c+.02,lo+1.95,lo+2.35,.615,.64,[144,103,60]);
    }
    B(8.6,9.15,lo+.5,lo+1.15,0,.65,WOOD,L.WOOD);
    b.mat([255,228,170],L.WHITE,F.SIGN,90);H.box(side*8.85-.13,side*8.85+.13,.9,1.2,lo+.65,lo+.95);
    // Desk, flat-screen TV, minibar and lounge chair.
    B(3.15,3.75,lo+.6,lo+2.25,.76,.84,WOOD,L.WOOD);
    b.chair(side*4.25,lo+1.4,side*Math.PI/2,[135,106,78]);
    B(3.10,3.17,lo+.65,lo+2.2,1.25,2.1,[32,42,47]);
    B(3.18,3.21,lo+.7,lo+2.15,1.3,2.05,[35,75,91],L.WHITE,false,F.SIGN);
    B(4,5.7,lo+2.9,lo+3.5,.1,.48,[174,142,104]);B(4,5.7,lo+3.35,lo+3.6,.45,.95,[174,142,104]);
    B(3.2,4,hi-.55,hi-.15,0,1.25,WOOD,L.WOOD);
    B(3.26,3.94,hi-.565,hi-.55,.05,.8,[76,86,88],L.METAL);
    // Large window and pleated blackout curtains.
    b.mat([139,178,190],L.WHITE,F.SHINY|F.SIGN,25);
    const Win=H.sub(side*9.39,(lo+hi)/2);Win.fx=-side*H.rx;Win.fz=-side*H.rz;Win.rx=Win.fz;Win.rz=-Win.fx;
    Win.front(-2.3,2.3,.55,2.65,.01);
    for(const v of[lo+.2,hi-.6])for(let i=0;i<5;i++)B(9.1+i%2*.05,9.32+i%2*.05,v+i*.07,v+i*.07+.06,.15,2.8,[153,125,89],L.AWNING,false);
    // Ensuite: open doorway, walk-in shower, basin, mirror and toilet.
    const bv=hi-2.35;
    B(6.8,9.4,bv-.06,bv+.06,0,2.7,CREAM);
    for(const[v,z]of[[bv,door-.5],[door+.5,hi]])B(6.74,6.86,v,z,0,2.7,CREAM);
    B(6.74,6.86,door-.5,door+.5,2.2,2.7,CREAM);
    B(6.86,9.35,bv,hi,0,.035,[224,223,210],L.MARBLE,false);
    B(8.65,9.25,hi-1.15,hi-.65,0,.4,WHITE,L.WHITE);
    B(8.75,9.15,hi-.65,hi-.4,.4,.85,WHITE,L.WHITE);
    B(7.2,8.05,bv+.13,bv+.65,.78,.9,WHITE,L.MARBLE);
    B(7.15,8.1,bv+.1,bv+.15,1.1,2.1,GOLD,L.METAL,false);
    B(7.2,8.05,bv+.16,bv+.17,1.15,2.05,[205,224,229],L.WHITE,false,F.ATLAS|F.SHINY);
    B(8.8,8.85,bv+.1,bv+.5,1.8,2.15,[172,188,188],L.METAL,false);
  }
}
