import assert from 'node:assert/strict';
import{PDP_LAYOUT as L,PDP_ROOMS,pdpAccess}from'../src/phandinhphung.js';
const p=(u,v)=>[L.X+L.FZ*u+L.FX*v,L.Z-L.FX*u+L.FZ*v];
for(const r of PDP_ROOMS)for(let k=0;k<2;k++) {
 const pts=[[r.door,-7.9],[r.rearA+1.5,-7.9],[r.rearA+1.5,-8.65],[r.rearA+1.15,-8.65],[r.rearA+1.15,-10.2]],y=L.FLOOR+k*L.RISE;
 for(let j=1;j<pts.length;j++) {
  const[a,b]=pts[j-1],[c,d]=pts[j];
  for(let t=0;t<=1;t+=.02)assert(!pdpAccess(...p(a+(c-a)*t,b+(d-b)*t),y,.27)?.blocked,'WC route blocked '+r.number+' '+j+' '+t);
 }
 const q=p(r.rearA+1.66,-10.5);assert(pdpAccess(...q,y,.27).blocked,'Missing bathroom wall');
}
console.log('16 private bathrooms: entry routes and walls PASS');
