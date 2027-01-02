// Original procedural models based on public exterior/interior reference photos.
import { MB, Frame, F } from './mesh.js';
import { L } from './layers.js';
import { LOCAL_VENUES, venuePoint } from './localvenues.js';

export function localVenueMeshes({ fin, solid, lamp }) {
  return LOCAL_VENUES.map((s, index) => {
    const m = new MB(...venuePoint(s,0,-s.depth/2),100,10000), H = new Frame(m,s.x,s.z,s.fx,s.fz), w=s.width/2, D=s.depth;
    const box=(a,b,y0,y1,c,d,col,block=false,layer=L.PLASTER,glow=0)=>{
      m.mat(layer,col,glow?F.SIGN:0,glow);H.box(a,b,y0,y1,c,d);
      if(block)solid(H,a,b,c,d);
    };
    const sign=(row,a,b,y,v,h)=>{
      m.mat(L.LOCALSIGNS,[255,255,255],F.SIGN,45);
      const mid=(a+b)/2,half=Math.min((b-a)/2,h*4);
      H.front(mid-half,mid+half,y,y+h,v,0,1-(row+1)/8,1,1-row/8);
    };
    const ceiling=(a,b,y,c,d,col)=>{m.mat(L.PLASTER,col);H.under(a,b,y,c,d);};
    const light=(u,v,y,r=10,c=[1,.89,.7])=>lamp(H.X(u,v),y,H.Z(u,v),r,c);
    const chair=(u,v,back)=>{
      box(u-.23,u+.23,.46,.53,v-.24,v+.24,[149,107,70],true,L.WOOD);
      box(u-.23,u+.23,.53,1.05,v+Math.min(back*.18,back*.24),v+Math.max(back*.18,back*.24),[149,107,70],false,L.WOOD);
      for(const a of [-.18,.18])for(const b of [-.18,.18])box(u+a-.025,u+a+.025,.06,.46,v+b-.025,v+b+.025,[79,66,49]);
    };
    box(-w,w,-.06,.06,-D,0,[187,187,168],false,L.CONCRETE);
    if(s.kind==='cafe'){
      box(-w,w,.06,.075,-D,-5,[199,197,180],false,L.MARBLE);
      for(const[a,b,c,d]of [[-w,-w+.22,-D,-5],[w-.22,w,-D,-5],[-w,w,-D,-D+.22],[-w,-2,-5.2,-5],[2,w,-5.2,-5]])box(a,b,.06,4.1,c,d,[139,118,102],true);
      box(-w,w,4.1,4.35,-D,-4.5,[79,77,71],false,L.TIN);
      ceiling(-w,w,4.1,-13,-4.5,[223,215,194]);ceiling(-w,w,4.1,-D,-13,[36,38,40]);
      box(-w,w,2.9,4.15,-5.25,-4.7,[56,51,44]);sign(0,-w+.5,w-.5,3.15,-4.68,.72);
      // Warm coffee lounge in front, with counter, shelves, bottles and wood seats.
      for(const u of [-6,5])for(const v of [-8,-11]){
        box(u-1.2,u+1.2,.74,.84,v-.5,v+.5,[171,130,84],true,L.WOOD);
        for(const a of [-.9,.9])box(u+a-.05,u+a+.05,.06,.74,v-.35,v+.35,[77,66,51]);
        for(const a of [-.7,.7]){chair(u+a,v+.9,1);chair(u+a,v-.9,-1);}
        for(const a of [-.7,.7]){m.mat(L.WHITE,[221,217,195]);m.cyl(H.X(u+a,v),.84,H.Z(u+a,v),.07,1,.065,8);}
      }
      box(-w+.5,-w+2.2,.06,1.05,-12,-6,[131,86,56],true,L.WOOD);
      box(-w+.3,-w+2.35,1.05,1.16,-12.1,-5.9,[210,199,165]);
      // Pool hall: eight pocket tables, access around both banks and centre aisle.
      for(const u of [-5,5])for(const v of [-16,-20,-24,-28]){
        box(u-1.5,u+1.5,.56,.95,v-.85,v+.85,[47,48,49],true,L.WOOD);
        box(u-1.42,u+1.42,.95,1.03,v-.77,v+.77,[110,113,108],false,L.WOOD);
        box(u-1.28,u+1.28,1.03,1.04,v-.63,v+.63,[61,123,147],false,L.WHITE);
        for(const a of [-1.05,1.05])for(const b of [-.55,.55])box(u+a-.1,u+a+.1,.06,.56,v+b-.1,v+b+.1,[67,68,65]);
        for(const a of [-1.3,0,1.3])for(const b of [-.65,.65]){m.mat(L.WHITE,[12,17,19]);m.cyl(H.X(u+a,v+b),1.038,H.Z(u+a,v+b),.083,1.053,.083,10);}
        for(let k=0;k<7;k++){
          m.mat(L.WHITE,[[236,226,197],[208,45,35],[236,189,43],[47,81,180],[94,54,138],[40,116,73],[38,40,39]][k]);
          m.ball(H.X(u-.4+k*.15,v+(k%3-1)*.17),1.08,H.Z(u-.4+k*.15,v+(k%3-1)*.17),.034,8,5);
        }
        box(u-1.1,u+1.1,2.8,2.92,v-.12,v+.12,[45,48,47]);
        box(u-1.05,u+1.05,2.78,2.8,v-.09,v+.09,[232,241,222],false,L.WHITE,200);
        const c=u<0?[51,131,240]:[72,208,118];
        for(const a of [-1.7,1.7])box(u+a-.025,u+a+.025,3.97,4,v-1.2,v+1.2,c,false,L.WHITE,190);
        for(const b of [-1.2,1.2])box(u-1.7,u+1.7,3.97,4,v+b-.025,v+b+.025,c,false,L.WHITE,190);
      }
      // Leather sofas, cue rack and drinks fridge along the hall walls.
      for(const u of [-w+1,w-1])for(const v of [-17,-24,-30]){
        box(u-.45,u+.45,.12,.58,v-1,v+1,[102,63,43],true,L.WOOD);
        const side=Math.sign(u);
        box(u+Math.min(side*.35,side*.5),u+Math.max(side*.35,side*.5),.58,1.05,v-1,v+1,[102,63,43],false,L.WOOD);
      }
      box(-1.4,1.4,.06,.2,-D+.5,-D+1.15,[79,68,48],true,L.WOOD);
      for(let u=-1;u<=1;u+=.25)box(u-.012,u+.012,.2,1.85,-D+.67,-D+.7,[187,153,92],false,L.WOOD);
      box(w-1.8,w-.5,.06,2,-12,-11,[193,200,191],true,L.METAL);
      box(w-1.7,w-.6,.35,1.85,-10.99,-10.94,[70,123,131],false,L.BANKGLASS);
      for(const v of [-8,-19,-28])light(0,v,3.5,12,v<-13?[.7,.85,1]:[1,.9,.75]);
    }else if(s.kind==='electronics'){
      const orange=[240,157,27],blue=[24,83,158];
      box(-w,w,.06,8.5,-D,-5,[201,204,185],true);
      for(const y of [1,5]){
        box(-w+.5,w-.5,y,y+2.9,-4.99,-4.94,[62,113,141],false,L.BANKGLASS);
        for(let u=-w+1;u<w;u+=4)box(u-.08,u+.08,y,y+2.9,-4.9,-4.8,[172,185,188],false,L.METAL);
      }
      for(const u of [-w,-w/3,w/3,w-.5])box(u,u+.5,.06,8.6,-5.2,-4.65,orange);
      for(const y of [4.1,8.1])box(-w-.2,w+.2,y,y+.45,-5.35,-4.6,orange);
      box(-w-.3,w+.3,8.55,10.1,-D-.2,-4.5,blue);sign(1,-w+.5,w-.5,8.88,-4.47,.9);
      for(const u of [-8,-4,0,4,8]){
        box(u-.9,u+.9,5.25,5.95,-4.82,-4.35,[218,220,204],false,L.METAL);
        for(let y=5.35;y<5.85;y+=.1)box(u-.75,u+.75,y,y+.025,-4.34,-4.31,[115,130,131]);
      }
      for(const u of [-7,-3,3,7]){
        box(u-.4,u+.4,.06,.12,-3.9,-1.4,[215,207,159],false,L.WHITE);
        box(u-.28,u+.28,.45,.85,-3.5,-2,[36,57,74],true,L.METAL);
      }
      light(0,-4,4,19,[1,.94,.8]);
    }else{
      const green=index===3||index===5,main=green?[31,127,86]:[31,83,166],trim=green?[225,192,47]:[239,133,39];
      const roofFront=-2.5,roofBack=-Math.min(D-6,18);
      // Open forecourt: columns and pump islands only; no invisible building collider.
      box(-w+.4,w-.4,4.9,5.4,roofBack,roofFront,main,false,L.METAL);
      box(-w+.35,w-.35,5.35,5.55,roofBack-.05,roofFront+.05,trim,false,L.METAL);
      ceiling(-w+.4,w-.4,4.9,roofBack,roofFront,[224,226,216]);
      sign(index,-w+1,w-1,4.99,roofFront+.02,.35);
      for(const u of [-w+2,w-2])for(const v of [roofBack+1,roofFront-1])box(u-.18,u+.18,.06,4.9,v-.18,v+.18,main,true,L.METAL);
      for(const u of [-w*.55,0,w*.55]){
        box(u-1,u+1,.06,.23,-10.5,-7,[188,186,161],true,L.CONCRETE);
        box(u-.45,u+.45,.23,1.65,-9.8,-8.8,[222,224,207],true,L.METAL);
        box(u-.46,u+.46,.23,.67,-9.81,-8.79,main);
        box(u-.31,u+.31,1.05,1.45,-8.78,-8.75,[32,44,41],false,L.WHITE);
        for(let k=0;k<5;k++)box(u-.25+k*.1,u-.21+k*.1,1.21,1.3,-8.74,-8.73,[154,213,131],false,L.WHITE,70);
        // Hanging fuel hose and nozzle, modeled as a curve instead of a flat sign.
        m.mat(L.WHITE,[29,33,30]);m.tube([[H.X(u+.5,-9),1.4,H.Z(u+.5,-9)],[H.X(u+.85,-8.8),.8,H.Z(u+.85,-8.8)],[H.X(u+.75,-9.8),.48,H.Z(u+.75,-9.8)],[H.X(u+.48,-9.8),1.22,H.Z(u+.48,-9.8)]],.025,5);
        box(u+.45,u+.55,1.17,1.45,-9.86,-9.78,[37,113,73]);
      }
      box(-w+.3,w-.3,.06,3.1,-D,-D+4,[212,213,193],true);
      for(const u of [-w+2,w-4])box(u,u+2,1,2.4,-D+4.01,-D+4.05,[75,116,122],false,L.BANKGLASS);
      sign(6,-4,4,2.1,-D+4.08,.45);
      sign(7,-w+.6,w-.6,3.15,-D+4.08,.5);
      for(const u of [-w+1,w-1])box(u-.16,u+.16,.06,.8,-D+5,-D+5.4,[180,48,39],true,L.METAL);
      for(const u of [-w*.5,w*.5])light(u,-8,4.7,17,[.95,1,.92]);
    }
    return fin(m,s.id,850);
  });
}
