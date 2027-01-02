import DATA from '../data/local-venues.json' with { type: 'json' };
export const LOCAL_VENUES = DATA;
export const venuePoint = (s,u,v) => [s.x+s.fz*u+s.fx*v,s.z-s.fx*u+s.fz*v];
export const venueLocal = (s,x,z) => [(x-s.x)*s.fz-(z-s.z)*s.fx,(x-s.x)*s.fx+(z-s.z)*s.fz];
export const VENUE_SITES = DATA.filter(s=>s.kind!=='electronics').map(s => {
  const p=[[-s.width/2,0],[s.width/2,0],[s.width/2,-s.depth],[-s.width/2,-s.depth]].flatMap(p=>venuePoint(s,...p));
  return {clear:[p,.2],bare:[p,.3],replaceShapes:true};
});
export const VENUE_SPOTS = DATA.filter(s=>s.kind!=='electronics').map(s=>({id:s.id,name:s.name,sub:s.address,at:[...venuePoint(s,0,-2),...venuePoint(s,0,-12),1],m:venuePoint(s,0,-s.depth/2)}));
export const VENUE_SIGNS = ['COFFEE · BILLIARDS HOÀNG TỬ 1','ĐIỆN MÁY XANH','XĂNG DẦU NGUYỄN TRÃI','XĂNG DẦU TRẦN VĂN HOÀI','XĂNG DẦU 3 THÁNG 2','XĂNG DẦU MẬU THÂN','RON 95 · E5 · DẦU DO','KHU VỰC KHÔNG HÚT THUỐC'];
export function venueFloor(x,z) {
  for(const s of DATA){
    if(s.kind==='electronics')continue;
    if(Math.abs(x-s.x)+Math.abs(z-s.z)>s.width+s.depth)continue;
    const[u,v]=venueLocal(s,x,z);
    if(Math.abs(u)<s.width/2&&v<0&&v>-s.depth)return .06;
  }
  return null;
}
