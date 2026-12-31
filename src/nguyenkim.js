// Two-storey electronics centre beside Luu Huu Phuoc park.
// Sources/estimated exterior proportions: docs/NGUYEN-KIM.md.
import {MB,Frame,F} from './mesh.js';
import {L} from './layers.js';
const a=.7446,fx=Math.sin(a),fz=Math.cos(a);
export const NGUYEN_KIM={x:-700,z:240.8,fx,fz};
export const nguyenKimPoint=(u,v)=>[-700+fz*u+fx*v,240.8-fx*u+fz*v];
export const NGUYEN_KIM_PLOT=[[-11,-18.5],[11,-18.5],[11,0],[-11,0]].flatMap(p=>nguyenKimPoint(...p));
export function nguyenKimMesh({solid,lamp}){
  const m=new MB(-706,233,100,9000),H=new Frame(m,-700,240.8,fx,fz);
  m.mat(L.WHITE,[234,235,229]);H.box(-11,11,0,10.6,-18.5,0);
  m.mat(L.METAL,[175,28,35]);H.box(-11.15,11.15,4.3,6.05,-18.6,.08);H.box(-11.15,11.15,8.45,10.55,-18.6,.08);
  const sign=(T,w,y)=>{m.mat(L.NGUYENKIM,[255,255,255],F.SIGN,90);T.front(-w/2,w/2,y,y+1.6,.095,0,.5,1,1)};
  sign(H,18,8.7);
  const S=new Frame(m,H.X(11,-9.25),H.Z(11,-9.25),H.rx,H.rz);sign(S,15,8.7);
  m.mat(L.NGUYENKIM,[255,255,255],F.SIGN,75);H.front(-10.4,10.4,4.5,5.85,.10,0,0,1,.5);
  m.mat(L.BANKGLASS,[156,194,202],F.SHINY);H.front(-10.6,10.6,.15,4.25,.015,0,0,8,1);H.front(-10.6,10.6,6.1,8.4,.015,0,0,8,1);
  m.mat(L.METAL,[199,209,211]);for(let u=-10.5;u<11;u+=2.6)H.box(u,u+.07,.1,8.45,.02,.06);
  m.mat(L.WHITE,[247,241,219],F.SIGN,110);for(let u=-9;u<11;u+=4.5){H.box(u-.8,u+.8,4.12,4.17,.05,.7);lamp(H.X(u,.8),3.8,H.Z(u,.8),6,[1,.87,.7]);}
  m.mat(L.METAL,[66,77,81]);H.box(-2.6,2.6,.1,3.5,.07,.11);m.mat(L.BANKGLASS,[195,215,215],F.SHINY);H.front(-2.5,2.5,.15,3.4,.12,0,0,2,1);
  m.mat(L.WHITE,[215,220,216]);H.box(-11.1,11.1,10.55,10.8,-18.6,.1);
  m.mat(L.METAL,[169,183,185]);for(let u=-9;u<10;u+=5)H.box(u,u+2,10.8,11.3,-15,-13);
  solid(H,-11,11,-18.5,0);
  return m;
}
