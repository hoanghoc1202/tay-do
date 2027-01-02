import { MB } from './mesh.js';
import { headM } from './anim.js';
import { L } from './layers.js';
import { CORNER_STORES, CORNER_CUSTOMERS, CATALOG, POOL_TABLES, SHOWROOM_CEILING, cornerPoint, cornerLocal } from './cornerdata.js';
import { LOCAL_VENUES, venuePoint, venueLocal } from './localvenues.js';
import { vnd } from './money.js';

const CAFE=LOCAL_VENUES.find(s=>s.kind==='cafe'), BALL_COLORS=[[235,230,207],[226,181,37],[48,93,188],[192,46,39],[101,61,145],[219,125,35],[39,123,83],[105,43,33],[28,31,31]];
const dist=(h,p)=>Math.hypot(h.x-p[0],h.z-p[1]);
const BALL_TRANSFORM=headM(0,0,0,[0,0,0],new Float32Array(12));
export class LocalCommerce {
  constructor(G){
    this.G=G;this.staff=new Map();this.workers=[];this.racks=POOL_TABLES.map(()=>({from:0,start:-100,end:-100}));this.active=null;
    if(typeof document!=='undefined'){
      this.panel=document.createElement('section');this.panel.id='p-corner';this.panel.hidden=true;this.panel.setAttribute('role','dialog');this.panel.setAttribute('aria-modal','true');
      Object.assign(this.panel.style,{position:'fixed',zIndex:100,top:'max(14px, env(safe-area-inset-top))',right:'max(14px, env(safe-area-inset-right))',width:'min(430px, calc(100vw - 28px))',maxHeight:'calc(100dvh - 90px)',overflowY:'auto',padding:'20px',boxSizing:'border-box',borderRadius:'14px',background:'#14232af5',color:'#fff3db',boxShadow:'0 12px 40px #0008'});
      document.body.append(this.panel);
    }
  }
  get owned(){const s=this.G.quest.s;return s.localPurchases&&typeof s.localPurchases==='object'&&!Array.isArray(s.localPurchases)?s.localPurchases:(s.localPurchases={});}
  option(){
    const G=this.G,h=G.hero;
    if(G.intro||G.online.active||G.mall.on||G.P.mode!=='walk'||h.st!=='foot'||h.air||Math.abs(h.y-.06)>.8)return null;
    for(const s of CORNER_STORES)if(dist(h,cornerPoint(s,22,30))<4.8)return{id:s.id,label:'Mua hàng · '+s.name,store:s};
    const[u,v]=venueLocal(CAFE,h.x,h.z);
    if(Math.abs(u)<8&&v<-13&&v>-31)return{id:'rack',label:'Nhờ nhân viên xếp bi'};
    return null;
  }
  interact(){
    const o=this.option();if(!o)return false;
    if(o.id==='rack'){
      this.ensureCafe();const h=this.G.hero;
      const id=POOL_TABLES.map((t,i)=>[dist(h,venuePoint(CAFE,t.u,t.v)),i]).sort((a,b)=>a[0]-b[0])[0][1];
      const w=this.workers.find(w=>Math.sign(w.side)===Math.sign(POOL_TABLES[id].u));
      if(w){w.target=id;w.phase='go';w.m.b.act=null;this.route(w);this.G.town.say(w.m,'Dạ, để em xếp bi lại cho mình nha!',3);}
      this.G.ui.toast('Nhân viên đang tới bàn để xếp bi.',2600);return true;
    }
    this.active=o.id;this.G.ui.panel('corner');this.render();return true;
  }
  buy(storeId,itemId){
    const o=this.option();if(this.active!==storeId||o?.id!==storeId||this.G.ui.open!=='corner')return false;
    const item=CATALOG[o.store.kind].find(i=>i[0]===itemId);if(!item)return false;
    const[id,name,price]=item,key=storeId+':'+id,G=this.G,q=G.quest.s,n=this.owned[key]||0,limit=o.store.kind==='dental'?20:1;
    if(n>=limit){G.ui.toast('Bạn đã có món này rồi.');return false;}
    if(!Number.isFinite(q.money)||q.money<price){G.ui.toast('Chưa đủ tiền, cần '+vnd(price));return false;}
    q.money-=price;this.owned[key]=n+1;G.quest.save();G.snd?.('money');G.ui.sync();this.render();
    G.ui.toast('Đã mua '+name+' · '+vnd(price)+'. Món đã lưu trong đồ sở hữu.',3300);return true;
  }
  render(){
    if(!this.panel)return;
    const s=CORNER_STORES.find(s=>s.id===this.active);if(!s)return;
    const el=this.panel;el.replaceChildren();
    const add=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;el.append(e);return e;};
    const close=add('button','Đóng ✕');close.style.cssText='float:right;padding:8px 12px;border:0;border-radius:8px;background:#e8bd52;color:#182329';close.onclick=()=>this.G.ui.panel(null);
    add('h2',s.name);add('p','Quầy thanh toán · Giá trong game');add('p','Trong ví: '+vnd(this.G.quest.s.money));
    for(const[id,name,price]of CATALOG[s.kind]){
      const owned=this.owned[s.id+':'+id]||0,b=add('button',name+' · '+vnd(price)+(owned?' · Đã có '+owned:''));
      b.dataset.item=id;b.disabled=owned>=(s.kind==='dental'?20:1);b.style.cssText='display:block;width:100%;text-align:left;margin:10px 0;padding:13px;border:1px solid #58696e;border-radius:8px;background:#28424b;color:#fff2cf;font:inherit;opacity:'+(b.disabled ? .55 : 1);
      b.onclick=()=>this.buy(s.id,id);
    }
    add('p','Món đã mua được lưu theo nhân vật. Esc hoặc nút Đóng để tiếp tục đi lại.');
    close.focus({preventScroll:true});
  }
  make(key,kind,p,yaw,color){
    const G=this.G,old=this.staff.get(key);
    if(old&&!old.dead&&G.town.men.includes(old))return old;
    const m=G.town.make(kind,...p,yaw);m.y=.06;m.st='stay';m.keep=true;m.clerk=1;m.job='local-service';m.jog=true;m.mask=0;m.P[1]=color;m.P[2]=[.08,.09,.1];
    this.staff.set(key,m);return m;
  }
  route(w){
    const t=POOL_TABLES[w.target],p=venuePoint(CAFE,w.side*7.05,t.v);
    w.m.q=[p];w.m.st='walk';w.m.plan=null;w.m.b.act=null;
  }
  ensureCafe(){
    const base=Math.atan2(CAFE.fx,CAFE.fz);
    this.make('cafe-counter','nu1',venuePoint(CAFE,-7,-6.2),base,[.045,.045,.055]);
    for(const side of [-1,1]){
      const key='rack-'+side,old=this.staff.get(key),m=this.make(key,side<0?'nu4':'nu5',venuePoint(CAFE,side*7.1,-14),base,[.045,.045,.055]);
      if(old!==m||!this.workers.some(w=>w.m===m)){
        this.workers=this.workers.filter(w=>w.side!==side);const w={m,side,target:side<0?0:4,phase:'go',until:0};this.workers.push(w);this.route(w);
      }
    }
  }
  step(dt){
    const G=this.G,h=G.hero;
    if(this.active&&(G.ui.open!=='corner'||this.option()?.id!==this.active)){if(G.ui.open==='corner')G.ui.panel(null);this.active=null;}
    if(G.intro||G.mall.on||G.online.active)return;
    for(const s of CORNER_STORES)if(dist(h,cornerPoint(s,16,18))<85){
      const p=cornerPoint(s,27.8,31),f=cornerPoint(s,20,30),uniform=s.kind==='dental'?[.9,.92,.88]:s.color.map(c=>c/300);
      this.make(s.id,s.row%2?'nam3':'nu1',p,Math.atan2(f[0]-p[0],f[1]-p[1]),uniform);
      const people=s.kind==='dental'?CORNER_CUSTOMERS.slice(0,2):CORNER_CUSTOMERS;
      for(const[i,[u,v]]of people.entries()){
        const p=cornerPoint(s,u,v),look=cornerPoint(s,u+2,v),m=this.make(s.id+'-customer-'+i,['nam3','nu1','nam2','nu4','nam1','nu5'][i],p,Math.atan2(look[0]-p[0],look[1]-p[1]),[[.25,.46,.65],[.75,.53,.35],[.67,.72,.67],[.65,.32,.38],[.25,.3,.32],[.72,.67,.45]][i]);
        if(!m.b.act)m.b.play(i%2?'talk':'photo',7+i,{loop:1});
      }
      for(const[i,[u,v]]of [[4,14],[25,20]].entries()){
        const p=cornerPoint(s,u,v),look=cornerPoint(s,u-1,v-2),m=this.make(s.id+'-advisor-'+i,i?'nam3':'nu1',p,Math.atan2(look[0]-p[0],look[1]-p[1]),uniform);
        if(!m.b.act)m.b.play('sell',9,{loop:1});
      }
    }
    if(dist(h,venuePoint(CAFE,0,-20))<85)this.ensureCafe();
    for(const[key,m]of this.staff)if(dist(h,[m.x,m.z])>155||!G.town.men.includes(m)){m.dead=true;this.staff.delete(key);}
    for(const w of this.workers){
      if(w.m.dead||!G.town.men.includes(w.m))continue;
      const t=POOL_TABLES[w.target],p=venuePoint(CAFE,w.side*7.05,t.v),toward=venuePoint(CAFE,t.u,t.v);
      if(w.phase==='go'&&dist(w.m,p)<.6){
        w.m.st='stay';w.m.q=[];w.m.x+=(p[0]-w.m.x)*Math.min(1,dt*7);w.m.z+=(p[1]-w.m.z)*Math.min(1,dt*7);
        if(dist(w.m,p)>.08)continue;
        w.m.yaw=Math.atan2(toward[0]-w.m.x,toward[1]-w.m.z);w.m.b.play('rack',5.5);
        const r=this.racks[w.target];r.from=r.end>-99?1:0;r.start=G.clock;r.end=G.clock+5.5;w.phase='rack';w.until=r.end;
      }else if(w.phase==='rack'&&G.clock>=w.until){w.phase='pause';w.until=G.clock+6;w.m.b.act=null;}
      else if(w.phase==='pause'&&G.clock>=w.until){w.target=(w.target%4+1)%4+(w.side>0?4:0);w.phase='go';this.route(w);}
    }
  }
  status(){const o=this.option();return o?(this.G.touchy?'Chạm Tương tác':'E')+' · '+o.label:'';}
  light(env){
    const G=this.G;if(G.mall.on)return;
    const p=G.V.pos;
    for(const s of CORNER_STORES){
      const[u,v]=cornerLocal(s,p[0],p[2]);
      if(u< -2||u>34||v< -2||v>38||p[1]>SHOWROOM_CEILING+.3)continue;
      const a=cornerPoint(s,0,18);
      G.R.room=[a[0],a[1],-.759*s.su,-.651*s.su,24,36,SHOWROOM_CEILING,1.75/Math.max(.6,env.exp)];
      env.rain=0;env.sign=Math.max(env.sign,1);return;
    }
  }
  draw(A){
    const G=this.G;if(G.intro||G.mall.on||Math.hypot(G.V.pos[0]-CAFE.x,G.V.pos[2]-CAFE.z)>100)return;
    for(let k=0;k<BALL_COLORS.length;k++)if(!A.rides['pool-ball-'+k]){const m=new MB(0,0,12000,256);m.mat(L.WHITE,BALL_COLORS[k]);m.ball(0,0,0,.034,8,5);m.orient();A.addRide('pool-ball-'+k,[m.out()],1);}
    for(const[t,table]of POOL_TABLES.entries()){
      const r=this.racks[t],f=Math.max(0,Math.min(1,(G.clock-r.start)/5.5)),arranged=r.end>-99;
      for(let k=0;k<16;k++){
        let a,b;if(k===0){a=table.u-.8*Math.sign(table.u);b=table.v;}
        else{let row=0,base=0;while(k-1>=base+row+1){base+=++row;}a=table.u+Math.sign(table.u)*(.55+row*.06);b=table.v+(k-1-base-row/2)*.068;}
        const looseU=r.from?a:table.u+Math.sin(k*2.3+t)*1.05,looseV=r.from?b:table.v+Math.cos(k*1.7+t)*.49,p=venuePoint(CAFE,arranged?looseU+(a-looseU)*f:looseU,arranged?looseV+(b-looseV)*f:looseV);
        const at=A.put(A.rides['pool-ball-'+(k<9?k:k-8)],p[0],1.078,p[1],1);
        if(at>=0)A.D.set(BALL_TRANSFORM,at);
      }
    }
  }
}
