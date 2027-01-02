// Small community artificial-turf complexes, not stadium-sized pitches.
import { MB, Frame, F, G } from './mesh.js';
import { L } from './layers.js';
import { SPORTS, sportPoint } from './sports.js';

export function sportsMeshes({ fin, solid, lamp }) {
  return SPORTS.map((s, index) => {
    const m = new MB(...sportPoint(s, 0, -s.depth / 2), 100, 16000), H = new Frame(m, s.x, s.z, s.fx, s.fz), w = s.width / 2;
    const box = (a, b, y0, y1, c, d, col, block = false, layer = L.METAL, glow = 0) => {
      m.mat(layer, col, glow ? F.SIGN : 0, glow); H.box(a, b, y0, y1, c, d);
      if (block) solid(H, a, b, c, d);
    };
    const sign = (row, a, b, y, v, h) => {
      m.mat(row < 8 ? L.SPORTSIGNS0 : L.SPORTSIGNS1, [255, 255, 255], F.SIGN, 30);
      const r = row % 8, mid=(a+b)/2, half=Math.min((b-a)/2,h*4);
      H.front(mid-half, mid+half, y, y + h, v, 0, 1 - (r + 1) / 8, 1, 1 - r / 8);
    };
    const net = (a, b, y0, y1, c, d, goal = false) => {
      m.g = G.CUT; m.mat(L.SPORTNET, goal ? [235, 237, 219] : [48, 63, 50]);
      // CUT surfaces are already drawn from both sides by the renderer.
      if (c === d) H.front(a, b, y0, y1, c, 0, 0, (b-a)*2, (y1-y0)*2);
      else if (a === b) H.left(a, y0, y1, c, d, 0, 0, (d-c)*2, (y1-y0)*2);
      else H.top(a,b,y1,c,d,0,0,(b-a)*2,(d-c)*2);
      m.g = G.SOLID;
    };
    box(-w,w,-.06,.06,-s.depth,0,[178,179,157],false,L.CONCRETE);
    // Shared entrance remains open; service canopy and bicycle/motorcycle forecourt.
    for (const u of [-3,3]) box(u-.1,u+.1,.06,4,-7,-6.8,[53,111,71],true);
    box(-3.25,3.25,3.3,4.1,-7.1,-6.8,[32,85,67]); sign(index,-3,3,3.42,-6.77,.55);
    const canopy = index === 5 ? [234,183,32] : index === 8 ? [142,53,40] : [58,114,78];
    box(-w+1,-3,2.8,2.98,-5.8,-.5,canopy,false,L.TIN);
    m.mat(L.PLASTER,[220,218,199]); H.under(-w+1,-3,2.8,-5.8,-.5);
    for(let u=-w+1;u<-3;u+=5) for(const v of [-1,-5.7]) box(u,u+.1,.06,2.8,v,v+.15,[72,91,77],true);
    sign(9,-w+2,-4,1.7,-.48,.55);
    for(let u=-w+3;u<-5;u+=3){
      box(u-.85,u+.85,.45,.55,-4.5,-3.9,[index===8?195:51,54,index===8?46:151],true);
      box(u-.85,u+.85,.55,1.05,-4.5,-4.4,[index===8?195:51,54,index===8?46:151]);
      for(const dx of [-.7,.7]) box(u+dx-.04,u+dx+.04,.06,.45,-4.4,-4,[85,93,83]);
    }
    // Parked motorcycles reuse the city's detailed instanced models in sites.js.
    const pw=s.pitchWidth || 20, pl=s.pitchLength || 40, hw=pw/2, hl=pl/2, nw=hw+2, nl=hl+1.5, stepW=pw+4, stepD=pl+4;
    // Small five-a-side courts; dimensions are estimated per site, not surveyed.
    // A separate passage outside the nets links the gates of all small pitches.
    for(let row=0;row<s.rows;row++) for(let col=0;col<s.cols;col++) {
      const n=row*s.cols+col;if(n>=s.count)continue;
      const u=-w+3+col*stepW+stepW/2, v=-12-row*stepD-stepD/2;
      for(let k=0;k<10;k++) box(u-hw,u+hw,.06,.068,v-hl+k*pl/10,v-hl+(k+1)*pl/10,k%2?[78,143,57]:[55,117,45],false,L.SPORTTURF);
      const line=(a,b,c,d)=>box(a,b,.073,.083,c,d,[235,235,215],false,L.WHITE);
      for(const a of [-hw,hw])line(u+a-.045,u+a+.045,v-hl,v+hl);
      for(const b of [-hl,0,hl])line(u-hw,u+hw,v+b-.045,v+b+.045);
      const arc=(cu,cv,r,a,b)=>{m.mat(L.WHITE,[235,235,215]);for(let k=0;k<48;k++){
        const t=a+(b-a)*k/48,t1=a+(b-a)*(k+1)/48;
        H.q([cu+(r-.045)*Math.cos(t1),.086,cv+(r-.045)*Math.sin(t1)],[cu+(r+.045)*Math.cos(t1),.086,cv+(r+.045)*Math.sin(t1)],[cu+(r+.045)*Math.cos(t),.086,cv+(r+.045)*Math.sin(t)],[cu+(r-.045)*Math.cos(t),.086,cv+(r-.045)*Math.sin(t)],0,0,1,1);
      }};
      arc(u,v,3,0,Math.PI*2);
      for(const end of [-1,1]){
        arc(u,v+end*hl,5,end>0?Math.PI:0,end>0?Math.PI*2:Math.PI);
        const gv=v+end*hl,back=gv+end*1.3;
        for(const a of [-1.5,1.5]){
          box(u+a-.045,u+a+.045,.06,2.06,gv-.045,gv+.045,[231,234,225]);
          box(u+a-.035,u+a+.035,.06,2.06,back-.035,back+.035,[231,234,225]);
          for(const y of [.08,2])box(u+a-.035,u+a+.035,y,y+.065,Math.min(gv,back),Math.max(gv,back),[231,234,225]);
          solid(H,u+a-.06,u+a+.06,gv-.06,gv+.06);
        }
        box(u-1.55,u+1.55,2,2.09,gv-.045,gv+.045,[231,234,225]);
        box(u-1.53,u+1.53,2,2.065,back-.035,back+.035,[231,234,225]);
        net(u-1.5,u+1.5,.06,2.05,back,back,true);net(u-1.5,u-1.5,.06,2.05,Math.min(gv,back),Math.max(gv,back),true);net(u+1.5,u+1.5,.06,2.05,Math.min(gv,back),Math.max(gv,back),true);
      }
      const gateColor=[242,181,45];
      const endGate=(gv)=>{
        for(const [a,b]of [[u-nw,u-8.7],[u-6.3,u+nw]]){net(a,b,.08,6,gv,gv);solid(H,a,b,gv-.03,gv+.03);}
        net(u-8.7,u-6.3,2.45,6,gv,gv);
        for(const x of [u-8.7,u-6.3])box(x-.055,x+.055,.06,2.5,gv-.055,gv+.055,gateColor,true);
        box(u-8.76,u-6.24,2.45,2.56,gv-.065,gv+.065,gateColor);
        sign(10,u-8.65,u-6.35,2.6,gv+.07,.3);
        H.back(u-8.65,u-6.35,2.6,2.9,gv-.07,0,.625,1,.75);
        box(u-8.5,u-6.5,.09,.1,gv-.9,gv+.9,[224,188,65],false,L.WHITE);
      };
      endGate(v+nl);endGate(v-nl);
      for(const side of [-1,1])if(side<0||col===s.cols-1){
        const a=side*nw;
        for(const[c,d]of [[v-nl,v-1.3],[v+1.3,v+nl]]){net(u+a,u+a,.08,6,c,d);solid(H,u+a-.03,u+a+.03,c,d);}
        net(u+a,u+a,2.45,6,v-1.3,v+1.3);
        for(const b of [-1.3,1.3])box(u+a-.055,u+a+.055,.06,2.5,v+b-.055,v+b+.055,gateColor,true);
        box(u+a-.065,u+a+.065,2.45,2.56,v-1.35,v+1.35,gateColor);
        m.mat(L.SPORTSIGNS1,[255,255,255],F.SIGN,30);H.right(u+a+.07,2.6,2.9,v-1.15,v+1.15,0,.625,1,.75);H.left(u+a-.07,2.6,2.9,v-1.15,v+1.15,0,.625,1,.75);
        box(u+a-.8,u+a+.8,.09,.1,v-1,v+1,[224,188,65],false,L.WHITE);
      }
      net(u-nw,u+nw,6,6,v-nl,v+nl);
      for(const a of [-nw,nw])for(const b of [-nl,-4,nl]){
        box(u+a-.07,u+a+.07,.06,7.7,v+b-.07,v+b+.07,[74,126,85],true);
        box(u+a-.5,u+a+.5,7.2,7.6,v+b-.15,v+b+.15,[64,70,66]);
        box(u+a-.43,u+a+.43,7.24,7.52,v+b+.16,v+b+.2,[231,244,221],false,L.WHITE,210);
      }
      // Four pools of light per venue, rather than one expensive point light per bulb.
      if(n<2)for(const a of [-hw,hw])lamp(H.X(u+a,v),7,H.Z(u+a,v),24,[.89,1,.9]);
      m.mat(L.WHITE,[233,234,219]);m.ball(H.X(u-2,v+2),.19,H.Z(u-2,v+2),.12,8,6);
      m.mat(L.WHITE,[34,40,33]);m.ball(H.X(u-2.02,v+2.07),.25,H.Z(u-2.02,v+2.07),.035,6,4);
    }
    return fin(m,s.id,900);
  });
}
