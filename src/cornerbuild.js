import { MB,Frame,F } from './mesh.js';
import { L } from './layers.js';
import { CORNER_STORES,CORNER_DISPLAYS,cornerPoint,CU,CV,SHOWROOM_CEILING as CEIL } from './cornerdata.js';

export function cornerMeshes({fin,solid,lamp}){
  return CORNER_STORES.map(s=>{
    const m=new MB(...cornerPoint(s,CU/2,CV/2),100,20000),P=(u,v)=>cornerPoint(s,u,v);
    const frame=(u,v)=>new Frame(m,...P(u,v),-.759*s.su,-.651*s.su);
    const box=(H,a,b,y0,y1,c,d,col,block=false,layer=L.CLEANWALL)=>{m.mat(layer,col,layer===L.CLEANWALL?F.SHINY:0);H.box(a,b,y0,y1,c,d);if(block)solid(H,a,b,c,d);};
    const top=(y,col,under=false)=>{m.mat(y<.1?L.CLEANFLOOR:L.CLEANWALL,col,F.SHINY);const p=[[0,0],[CU,0],[CU,CV],[0,CV]].map(q=>P(...q));if(under)p.reverse();m.quad(p[0][0],y,p[0][1],p[1][0],y,p[1][1],p[2][0],y,p[2][1],p[3][0],y,p[3][1],0,0,8,9);};
    // Choose upward winding for the floor regardless of the corner's handedness.
    top(.06,[241,242,237],s.su*s.sv>0);top(CEIL,[248,249,245],s.su*s.sv<0);top(s.height,[223,228,228],s.su*s.sv>0);
    const wall=(a,b,front)=>{
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2,inside=P(CU/2,CV/2);
      let fx=-dz/len,fz=dx/len;if((inside[0]-cx)*fx+(inside[1]-cz)*fz>0){fx=-fx;fz=-fz;}
      const H=new Frame(m,cx,cz,fx,fz),w=len/2;
      if(front){
        // Clear central automatic-door opening. Transparent shopfront bays retain sills.
        for(const[x0,x1]of [[-w,-2.2],[2.2,w]])box(H,x0,x1,.06,.7,-.14,.14,[197,205,199],true);
        for(let x=-w;x<=w+.1;x+=4)if(Math.abs(x)>2.3)box(H,x-.07,x+.07,.7,CEIL,-.12,.12,[177,190,194],true,L.METAL);
        for(const x of [-2.2,2.2])box(H,x-.07,x+.07,.06,CEIL,-.15,.15,s.color,true,L.METAL);
        box(H,-w,w,CEIL-.65,CEIL,-.14,.14,s.color);
      }else box(H,-w,w,.06,CEIL,-.16,.16,[243,246,243],true);
      const board=s.row===3?[28,39,48]:s.color,trim=s.row===1?[247,207,43]:s.color;
      box(H,-w,w,CEIL,CEIL+1.85,-.2,.2,board);
      for(const y of [CEIL,CEIL+1.7])box(H,-w,w,y,y+.15,-.23,.24,trim);
      if(front){
        m.mat(L.CORNERSIGNS,[255,255,255],F.SIGN,75);H.front(-6.2,6.2,CEIL+.12,CEIL+1.67,.255,0,1-(s.row+1)/8,1,1-s.row/8);
        m.mat(L.CORNERSIGNS,[255,255,255],F.SIGN,35);const row=s.kind==='dental'?6:s.kind==='appliance'?5:4;H.front(-2.2,2.2,CEIL-.61,CEIL-.06,.17,0,1-(row+1)/8,1,1-row/8);
        for(let x=-w+2;x<w;x+=4){box(H,x-.06,x+.06,CEIL+1.85,CEIL+2.4,-.15,.3,[72,80,82],false,L.METAL);box(H,x-.35,x+.35,CEIL+2.3,CEIL+2.5,.22,.5,[204,212,211],false,L.METAL);m.mat(L.WHITE,[246,249,239],F.SIGN,180);H.under(x-.29,x+.29,CEIL+2.29,.24,.48);}
      }
      box(H,-w,w,CEIL+1.85,s.height,-.18,.18,[237,240,238]);
      for(let y=CEIL+2.3;y<s.height-1;y+=3.2)for(let x=-w+1;x<w-2;x+=4.7)box(H,x,x+3.5,y,y+2.1,.19,.23,[59,107,125],false,L.BANKGLASS);
      box(H,-w-.15,w+.15,s.height-.25,s.height+.12,-.3,.3,s.color);
      return H;
    };
    wall(P(0,0),P(0,CV),true);wall(P(0,0),P(CU,0),true);wall(P(CU,0),P(CU,CV),false);wall(P(0,CV),P(CU,CV),false);
    const table=(u,v)=>{const H=frame(u,v);box(H,-2,2,.06,.8,-.7,.7,[234,239,237],true);box(H,-2.1,2.1,.8,.9,-.8,.8,[224,231,231]);box(H,-2,2,.7,.75,.71,.75,s.color);return H;};
    if(s.kind==='dental'){
      for(const v of [9,27]){
        const H=frame(9,v);box(H,-.5,.5,.06,.45,-.8,.8,[188,200,197],true,L.METAL);box(H,-.48,.48,.45,.65,-1,1,[80,169,184]);box(H,-.48,.48,.65,1.35,-1,-.8,[80,169,184]);
        box(H,.9,1,.06,2.2,-.2,-.1,[188,199,194],true,L.METAL);box(H,.4,1,2.1,2.2,-.2,-.1,[188,199,194],false,L.METAL);box(H,.3,.65,2,2.18,-.35,.05,[235,239,223]);
      }
      for(const v of [9,15,23,29]){const H=frame(29,v);box(H,-.5,.5,.06,1,-1,1,[94,145,155],true);}
    }else{
      for(const {u,v} of CORNER_DISPLAYS){
        const H=table(u,v);
        if(s.kind==='appliance'){
          for(const x of [-.98,.98]){box(H,x-.72,x+.72,.95,1.93,-.12,-.02,[31,39,42],false,L.METAL);m.mat(L.SHOWSCREEN,[255,255,255],F.SIGN,55);H.front(x-.66,x+.66,1.01,1.87,-.015,0,0,1,1);box(H,x-.24,x+.24,.9,.96,-.25,.2,[72,80,83],false,L.METAL);}
          continue;
        }
        for(const x of [-1.3,0,1.3]){
          if(s.kind==='computer'&&v>6||s.kind==='phone'&&v>15){box(H,x-.45,x+.45,.91,.96,-.3,.3,[73,77,80],false,L.METAL);box(H,x-.45,x+.45,.96,1.6,-.32,-.27,[46,67,81],false,L.METAL);box(H,x-.39,x+.39,1.01,1.54,-.265,-.25,[56,151,180],false,L.WHITE);}
          else{box(H,x-.12,x+.12,.91,.94,-.22,.22,[43,47,47],false,L.METAL);box(H,x-.105,x+.105,.94,.945,-.2,.2,[83,166,190],false,L.WHITE);}
        }
      }
      if(s.kind==='appliance')for(const v of [5,9,13,23,27]){
        const H=frame(29,v);box(H,-.5,.5,.06,1.95,-.45,.45,[188,199,197],true,L.METAL);box(H,-.47,.47,1.1,1.13,.46,.48,[65,75,77]);box(H,.34,.39,.9,1.6,.46,.5,[65,75,77]);
        box(H,-2.6,-1.4,.06,.95,-.5,.5,[220,221,209],true,L.METAL);box(H,-2.4,-1.6,.2,.7,.51,.55,[43,66,74]);
        m.mat(L.BANKGLASS,[61,95,112]);m.ball(H.X(-2,.48),.48,H.Z(-2,.48),.3,12,7);
        box(H,-2.48,-1.52,.79,.88,.51,.56,[44,57,65]);
      }
      // Stocked wall shelving and appliance bays leave the central cross aisle open.
      for(const v of [5,11,25]){
        const H=frame(30.5,v);
        if(s.kind==='appliance'){
          box(H,-1.1,1.1,2.9,3.6,-.28,.28,[233,238,238],false,L.METAL);
          for(let y=3.02;y<3.3;y+=.065)box(H,-.94,.94,y,y+.025,.29,.31,[90,108,115]);
        }else{
          box(H,-2,2,.06,2.5,-.35,.35,[223,231,233],true);
          for(const y of [.55,1.15,1.75,2.35]){
            box(H,-2.1,2.1,y-.06,y,-.45,.45,[183,200,205]);
            for(let x=-1.7;x<1.8;x+=.42){box(H,x,x+.28,y,y+.38,-.2,.12,[(x+2)*28+90,135+(y*20),172]);box(H,x+.055,x+.225,y+.06,y+.29,.13,.15,[57,80,98],false,L.WHITE);}
          }
        }
      }
    }
    const counter=frame(25,31);box(counter,-2.2,2.2,.06,1.12,-.7,.7,s.color,true);box(counter,-2.3,2.3,1.12,1.2,-.8,.8,[221,211,181]);
    const brand=frame(31.6,25);box(brand,-4.4,4.4,3.2,5,-.08,.08,s.row===3?[28,39,48]:s.color);
    m.mat(L.CORNERSIGNS,[255,255,255],F.SIGN,50);brand.front(-4.2,4.2,3.3,4.9,.09,0,1-(s.row+1)/8,1,1-s.row/8);
    m.mat(L.CORNERSIGNS,[255,255,255],F.SIGN,20);counter.front(-1.8,1.8,.5,.95,.72,0,0,1,1/8);
    for(const u of [4,10,16,22,28])for(const v of [4,11,18,25,32]){
      const H=frame(u,v);box(H,-.62,.62,CEIL-.12,CEIL-.06,-.34,.34,[159,174,177],false,L.METAL);
      m.mat(L.WHITE,[246,251,248],F.SIGN,215);H.under(-.57,.57,CEIL-.13,-.29,.29);
    }
    for(const u of [8,24])for(const v of [8,26]){const[x,z]=P(u,v);lamp(x,CEIL-.3,z,18,[1,.98,.95]);}
    return fin(m,s.id,950);
  });
}
