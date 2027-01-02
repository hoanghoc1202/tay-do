import { L } from './layers.js';
import { PEOPLE } from './peoplefx.js';
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DArrayShadow;
layout(std140) uniform Frame{mat4 uVP;mat4 uSh[4];vec4 uCam;vec4 uSun;vec4 uSunC;vec4 uTop;vec4 uBot;vec4 uFog;vec4 uTexel;vec4 uLR;vec4 uWind;vec4 uMisc;vec4 uZen;vec4 uHor;vec4 uGlow;vec4 uW0;vec4 uClip;mat4 uShD;vec4 uDyn;vec4 uRmA;vec4 uRmB;vec4 uPa;vec4 uPc;};
#define NIGHT uTop.w
#define TIME uCam.w
#define SEED (uLR.w*5.588238)
#define IND (uRmB.w<-.5)
vec3 rmP(vec3 p){vec2 d=p.xz+uCam.xz-uRmA.xy;return vec3(d.x*uRmA.w-d.y*uRmA.z,p.y+uCam.y,d.x*uRmA.z+d.y*uRmA.w);}
float inRm(vec3 p){if(uRmB.w<=0.)return 0.;vec3 q=rmP(p);return abs(q.x)<uRmB.x&&q.z>-uRmB.y&&q.y<uRmB.z+.02&&q.y>-.05?smoothstep(.1,-.1,q.z):0.;}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;
const SKY = `
vec3 skyBase(vec3 d){float y=max(d.y,0.);float t=exp(-y*4.2);vec3 c=mix(uZen.rgb,uHor.rgb,t);float s=max(dot(d,uSun.xyz),0.);c+=uGlow.rgb*(pow(s,5.)*.22*(t+.12)+pow(s,48.)*.4);return c;}
vec3 fogCol(vec3 d){return skyBase(normalize(vec3(d.x,max(d.y,0.)*.4+.015,d.z)));}
vec3 haze(vec3 c,vec3 p){float D=length(p);vec3 d=p/max(D,.01);float hy=max(uCam.y+p.y*.5,0.);float f=1.-exp(-D*uFog.x*exp(-hy*uFog.y));f=min(f,1.);return mix(c,fogCol(d),f);}
`;
const VS_WORLD = HEAD + `
layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aU;layout(location=3) in vec4 aC;layout(location=4) in uvec4 aD;
#ifdef INST
layout(location=5) in vec4 iA;layout(location=6) in vec4 iB;
#endif
#ifdef PARTS
layout(location=5) in vec4 iA;uniform sampler2D uBone;
#endif
uniform vec4 uOrg;
#ifdef DEPTH
uniform mat4 uLVP;
#endif
out vec2 vUV;out vec3 vN;out vec3 vP;out vec4 vC;flat out uvec4 vD;flat out vec3 vT;
void main(){vec3 p=aP.xyz*uOrg.w;vec3 n=aN.xyz;vT=vec3(1.);
#ifdef INST
 float c=cos(iB.x),s=sin(iB.x);p*=iB.y;p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);if(iA.w>0.){float T=floor(iA.w)*.001,F=fract(iA.w)*6.28947,q=cos(T),r=sin(T);vec3 k=vec3(cos(F),0.,sin(F));p=p*q+cross(k,p)*r+k*dot(k,p)*(1.-q);n=n*q+cross(k,n)*r+k*dot(k,n)*(1.-q);}vec3 w=p+iA.xyz-uCam.xyz;float k=iB.z;vT=vec3(floor(k/65536.),mod(floor(k/256.),256.),mod(k,256.))/255.;vT*=vT;float ph=iA.x*.13+iA.z*.17;
#elif defined(PARTS)
 int row=int(iA.w+.5),k=int(aN.w*127.+.5)*3;vec4 ma=texelFetch(uBone,ivec2(k,row),0),mb=texelFetch(uBone,ivec2(k+1,row),0),mc=texelFetch(uBone,ivec2(k+2,row),0),q4=vec4(p,1.);p=vec3(dot(ma,q4),dot(mb,q4),dot(mc,q4));n=vec3(dot(ma.xyz,n),dot(mb.xyz,n),dot(mc.xyz,n));vec3 w=p+iA.xyz-uCam.xyz;vT=texelFetch(uBone,ivec2(78,row),0).rgb;float ph=0.;
#else
 vec3 w=p+uOrg.xyz;float ph=(w.x+uCam.x)*.13+(w.z+uCam.z)*.17;
#endif
 if(aP.w>0.){float gs=.5+.5*sin(dot(w.xz+uCam.xz,uWind.xy)*.06-TIME*.62+sin(TIME*.21)*2.),a=aP.w*.01*uWind.z*(.55+1.15*gs*gs);vec2 g=vec2(sin(TIME*1.3+ph)+.6*sin(TIME*2.9+ph*2.3+aP.x*.002),cos(TIME*1.1+ph*1.4)+.5*sin(TIME*3.7+aP.z*.003+ph));w.xz+=(uWind.xy*.6+g*.55)*a;w.y+=sin(TIME*2.3+ph*3.+aP.x*.004)*a*.25;}
 vP=w;vN=n;vUV=aU/256.;vC=vec4(pow(aC.rgb,vec3(2.2)),aC.a);vD=aD;
#ifdef PARTS
 {vec4 li=texelFetch(uBone,ivec2(79,row),0);if(aD.w>=1u&&aD.w<=4u)vD.z=uint(clamp(float(aD.z)*(aD.w==1u?li.x:aD.w==2u?li.y:aD.w==3u?li.z:li.w),0.,255.));}
#endif
#ifdef INST
 vD.w=uint(iB.w);
#endif
#ifdef DEPTH
 gl_Position=uLVP*vec4(w,1.);
#else
 gl_Position=uVP*vec4(w,1.);
#endif
}`;
const LIGHT = `
uniform sampler2DArrayShadow uShT;uniform sampler2D uLampT;
#if defined(HQ)&&!defined(NOSHADOW)
uniform highp sampler2DArray uShR;
#endif
uniform sampler2D uHgtT;uniform sampler2D uNoi;
float ign(vec2 p){p+=SEED;return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
#ifndef NOSHADOW
uniform highp sampler2DShadow uShDT;
float shadowDyn(vec3 p,vec3 N){if(uDyn.x<.5)return 1.;vec3 q=(uShD*vec4(p+N*uDyn.y*2.8,1.)).xyz;vec2 e=abs(q.xy-.5);float m=max(e.x,e.y);if(m>.495||q.z>=1.)return 1.;
#ifdef SOFT
 float a=ign(gl_FragCoord.xy+17.)*6.2832,c=cos(a),s=sin(a);mat2 k=mat2(c,s,-s,c)*(1.5/float(textureSize(uShDT,0).x));float t=texture(uShDT,vec3(q.xy+k*vec2(-.94,-.35),q.z))+texture(uShDT,vec3(q.xy+k*vec2(.95,-.4),q.z))+texture(uShDT,vec3(q.xy+k*vec2(-.2,.95),q.z))+texture(uShDT,vec3(q.xy+k*vec2(.3,.25),q.z));t*=.25;
#else
 float t=texture(uShDT,q);
#endif
 return mix(t,1.,smoothstep(.44,.495,m));}
#else
float shadowDyn(vec3 p,vec3 N){return 1.;}
#endif
float shadow(vec3 p,vec3 N){
#ifdef NOSHADOW
 return 1.;
#else
 for(int i=0;i<4;i++){vec3 q=(uSh[i]*vec4(p+N*uTexel[i]*1.6,1.)).xyz;vec2 e=abs(q.xy-.5);if(max(e.x,e.y)<.492&&q.z<1.){float l=i<2?float(i):i==2?uClip.z:uClip.w;
#ifdef HQ
  if(i<2){float n=float(textureSize(uShR,0).x),sp=uTexel[i]*n,a=ign(gl_FragCoord.xy)*6.2832,zb=0.,nb=0.,sr=(i==0?.34:.5)/sp;
   vec2 o=vec2(cos(a),sin(a));for(int k=0;k<5;k++){float f=float(k)+.5;o=mat2(-.7374,.6755,-.6755,-.7374)*o;float z=textureLod(uShR,vec3(q.xy+o*sr*sqrt(f*.2),l),0.).r;if(z<q.z-.00006){zb+=z;nb+=1.;}}
   if(nb<.5)return 1.;if(nb>4.5)return 0.;
   float dm=(q.z-zb/nb)*(sp+380.),r=clamp(dm*.021,uTexel[i]*1.15,i==0?.34:.5)/sp,t=0.;
   for(int k=0;k<8;k++){float f=float(k)+.5;o=mat2(-.7374,.6755,-.6755,-.7374)*o;t+=texture(uShT,vec4(q.xy+o*r*sqrt(f*.125),l,q.z-r*sp*.00025));}
   return t*.125;}
#endif
#ifdef SOFT
  float a=ign(gl_FragCoord.xy)*6.2832,c=cos(a),s=sin(a);float r=(i==0?1.9:i==1?1.35:1.)/float(textureSize(uShT,0).x);mat2 m=mat2(c,s,-s,c)*r;float t=0.;
  t+=texture(uShT,vec4(q.xy+m*vec2(-.94,-.35),l,q.z));t+=texture(uShT,vec4(q.xy+m*vec2(.95,-.4),l,q.z));t+=texture(uShT,vec4(q.xy+m*vec2(-.2,.95),l,q.z));t+=texture(uShT,vec4(q.xy+m*vec2(.34,.3),l,q.z));t+=texture(uShT,vec4(q.xy+m*vec2(-.3,-.3),l,q.z));
#ifdef HQ
  m*=1.9;t+=texture(uShT,vec4(q.xy+m*vec2(.1,-.95),l,q.z))+texture(uShT,vec4(q.xy+m*vec2(-.85,.45),l,q.z))+texture(uShT,vec4(q.xy+m*vec2(.7,.62),l,q.z));t*=.125;
#else
  t*=.2;
#endif
#else
  float t=texture(uShT,vec4(q.xy,l,q.z));
#endif
  if(i==3){float f=smoothstep(.4,.49,max(e.x,e.y));t=mix(t,1.,f);}return t;}}
 return 1.;
#endif
}
// shade of clouds drifting over the town, soft edged
float cloudSh(vec3 p){if(IND||NIGHT>.5||uGlow.w<.1)return 1.;vec2 w=p.xz+uCam.xz-uSun.xz/max(uSun.y,.25)*420.-uWind.xy*TIME*7.;float n=textureLod(uNoi,w*.00047,0.).r*.68+textureLod(uNoi,w*.0017+.37,0.).g*.32;return 1.-.58*smoothstep(.52,.66,n)*(1.-NIGHT*2.);}
// real leaves are more olive than paint, and no two trees are the same green. Blossoms keep their colour
vec3 leafy(vec3 a,vec2 w){float k=smoothstep(.02,.18,(a.g-a.r)/max(a.g,.01));vec3 g=mix(a,vec3(dot(a,vec3(.35,.5,.15))),.10)*mix(vec3(.82,.84,.70),vec3(1.08,.97,.62),smoothstep(.3,.7,texture(uNoi,w*.011).r));return mix(a,g,k);}
vec2 lampUV(vec3 p){return (p.xz-uLR.xy)*uLR.z;}
// warm tubes on the ceiling of the shop or house we are at, spilling a little onto the pavement
vec3 roomL(vec3 p,vec3 N){if(uRmB.w<=0.)return vec3(0.);vec3 q=rmP(p);if(abs(q.x)>uRmB.x+3.||q.z<-uRmB.y-.02||q.z>5.||q.y>uRmB.z+.02)return vec3(0.);vec3 n=vec3(N.x*uRmA.w-N.z*uRmA.z,N.y,N.x*uRmA.z+N.z*uRmA.w);float s=0.;for(int i=0;i<4;i++){vec3 l=vec3((i&1)==0?-.46:.46,uRmB.z-.12,i<2?-.26:-.72)*vec3(uRmB.x,1.,uRmB.y)-q;float r2=dot(l,l);s+=(max(dot(n,l)/sqrt(r2),0.)*.85+.22)/(1.+r2*.16);}s=s*.62+.30;float o=q.z>-.1?smoothstep(5.,-.1,q.z)*smoothstep(uRmB.x+3.,uRmB.x-1.,abs(q.x))*.30*step(q.y,uRmB.z):1.;return vec3(1.,.93,.80)*uRmB.w*s*o;}
vec3 lamps0(vec3 p,vec3 N);
vec3 lamps(vec3 p,vec3 N){return lamps0(p,N)*(1.-.7*inRm(p))+roomL(p,N);}
vec3 lamps0(vec3 p,vec3 N){vec2 u=lampUV(p);if(uFog.z<.001||max(abs(u.x-.5),abs(u.y-.5))>.495)return vec3(0.);float y=p.y+uCam.y;vec3 a=texture(uLampT,u+N.xz*2.2*uLR.z).rgb;a*=uFog.z;a/=1.+.30*max(a.r,max(a.g,a.b));return a*(N.y>.7?1.:mix(.85,.62,clamp(N.y+.5,0.,1.)))*exp(-max(y-4.,0.)*.17);}
float canyon(vec3 p,vec3 N){if(inRm(p)>.5){float z=-rmP(p).z;return mix(.62,.16,smoothstep(0.,uRmB.y*.8,z));}vec2 u=lampUV(p)+N.xz*3.*uLR.z;if(max(abs(u.x-.5),abs(u.y-.5))>.49)return 1.;float y=p.y+uCam.y;float a=textureLod(uHgtT,u,4.).r*64.,b=textureLod(uHgtT,u,5.6).r*64.;float o=clamp((a-y)/24.,0.,.32)+clamp((b-y)/30.,0.,.26);return 1.-o;}
`;
const FS_WORLD = HEAD + SKY + LIGHT + `
uniform sampler2DArray uTex;uniform sampler2D uLand;
#ifdef MATS
uniform highp sampler2DArray uDet;uniform highp sampler2D uMat;
// light coming off a surface that is neither mirror nor chalk
vec3 envF(vec3 F0,float ro,float nv){vec4 r=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;return F0*(-1.04*a+r.z)+(1.04*a+r.w);}
float ggx(float nh,float nl,float nv,float ro){float a=max(ro*ro,.012),b=a*a,d=nh*nh*(b-1.)+1.;float k=a*.5;return b/(d*d)*.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}
#endif
#ifdef HQ
uniform samplerCube uPb0;uniform samplerCube uPb1;
// the street really seen from where we stand, painted all round into a small cube. Walls are taken to be about a street's width away
vec3 probe(samplerCube m,vec3 o,vec3 R,float l){float a=dot(R.xz,R.xz)+1e-4,b=dot(o.xz,R.xz),c=dot(o.xz,o.xz)-max(100.,dot(o.xz,o.xz)*1.6);float t=(-b+sqrt(max(b*b-a*c,0.)))/a;if(R.y<0.)t=min(t,max(o.y+2.6,.3)/-R.y);return textureLod(m,o+R*min(t,60.),l).rgb;}
vec3 cityRef0(vec3 p,vec3 R,float cn);
vec3 cityRef(vec3 p,vec3 R,float cn,float ro){float k=uPa.w*smoothstep(70.,38.,length(p-uPc.xyz));if(k<.01)return cityRef0(p,R,cn);float l=ro*7.;vec3 a=probe(uPb1,p-uPc.xyz,R,l);if(uPc.w<.99)a=mix(probe(uPb0,p-uPa.xyz,R,l),a,uPc.w);return k>.99?a:mix(cityRef0(p,R,cn),a,k);}
// what a shiny thing sees further off: sky, the houses around it and the street lamps gliding past
vec3 cityRef0(vec3 p,vec3 R,float cn){float y0=p.y+uCam.y,oc=0.;vec3 li=vec3(0.);for(int i=0;i<3;i++){float t=i==0?5.:i==1?12.:26.;vec3 q=p+R*t;vec2 u=lampUV(q);if(max(abs(u.x-.5),abs(u.y-.5))>.49)break;float h=textureLod(uHgtT,u,2.6).r*64.;oc=max(oc,smoothstep(-1.2,1.6,h-(y0+R.y*t)));if(i<2)li+=textureLod(uLampT,u,0.).rgb*(i==0?.6:.4);}float gr=smoothstep(.04,-.05,R.y);vec3 hs=(uBot.rgb*.42+uTop.rgb*.2+uSunC.rgb*.05*max(uSun.y,0.))*(.75+.5*textureLod(uNoi,vec2(atan(R.z,R.x)*2.2,R.y*3.),2.).r);vec3 c=mix(skyBase(R)*(cn*.4+.6),hs,oc*.9);c=mix(c,uBot.rgb*.2,gr);return c+li*uFog.z*(.10+.30*exp(-abs(R.y)*5.));}
#endif
#if !defined(CLIP)&&!defined(CUT)
uniform sampler2D uRef;
#endif
in vec2 vUV;in vec3 vN;in vec3 vP;in vec4 vC;flat in uvec4 vD;flat in vec3 vT;
layout(location=0) out vec4 o;
const int LL[8]=int[8](${[L.GRASS, L.CONCRETE, L.GRASS, L.RICE, L.LITTER, L.DIRT, L.PLAZA, L.DIRT].join(',')});
int land(vec2 w,vec2 n){return int(texelFetch(uLand,ivec2(floor((w-uW0.xy)/8.+n)),0).r*255.+.5);}
void main(){bool ins=IND||inRm(vP)>.5;
#ifdef CLIP
 if(vP.y+uCam.y<uClip.x)discard;
#endif
 vec3 Px=dFdx(vP),Py=dFdy(vP);vec2 Ux=dFdx(vUV),Uy=dFdy(vUV);float D=length(vP);vec3 V=-vP/D;vec3 N=normalize(vN);vec3 W=vP+uCam.xyz;uint fl=vD.y;vec4 t;vec3 alb;float gls=0.;
#ifdef LANDM
 vec2 w=W.xz;vec4 n1=texture(uNoi,w*.019),n2=texture(uNoi,w*.083),n3=texture(uNoi,w*.0047+.13);vec2 q=(n1.rg-.5)*1.5+(n2.rg-.5)*.6;int a=land(w,q),b=land(w,q*.35+(n2.ba-.5)*.7);
 // two turned copies of the picture woven together, then its plain colour far away, so the 4 m repeat never shows
 vec2 wr=vec2(w.x*.819-w.y*.574,w.x*.574+w.y*.819);float wv=smoothstep(.40,.60,n2.g*.6+n1.b*.4),fr=smoothstep(12.,65.,D);
 vec3 ca=mix(texture(uTex,vec3(w*.25,float(LL[a]))).rgb,texture(uTex,vec3(wr*.21+.37,float(LL[a]))).rgb,wv);ca=mix(ca,textureLod(uTex,vec3(w*.25,float(LL[a])),7.).rgb*(.80+.40*n2.r),fr*.92);
 if(a!=b){vec3 cb=mix(texture(uTex,vec3(w*.25,float(LL[b]))).rgb,textureLod(uTex,vec3(w*.25,float(LL[b])),7.).rgb,fr);ca=mix(ca,cb,.5);}
 vec3 gg=mix(texture(uTex,vec3(wr*.23,${L.GRASS}.)).rgb,textureLod(uTex,vec3(w*.25,${L.GRASS}.),7.).rgb*(.80+.40*n2.b),fr*.92);vec3 gk=vec3(.35,.5,.15);
 if(a==0||a==4)ca=mix(ca,gg,smoothstep(.35,.65,n1.b*.4+n2.r*.6));
 if(a==2||a==0||a==4){float g=dot(ca,gk);ca=mix(ca,vec3(g),.16)*vec3(.82,.78,.58);float dry=smoothstep(.48,.72,n3.r*.65+n1.g*.35);ca=mix(ca,vec3(dot(ca,gk))*vec3(1.28,1.08,.52),dry*(a==2?.22:.42));ca*=.86+.28*n3.g;}
 if(a==1)ca*=vec3(.86,.82,.76);
 if(a==5||a==7){float g=dot(ca,gk);ca=mix(vec3(g),vec3(.27,.205,.14),.5)*vec3(1.02,.92,.78);ca*=.78+.44*n1.r;gg=mix(gg,vec3(dot(gg,gk)),.18)*vec3(.88,.80,.54);float gw=n1.r*.5+n2.g*.3+n3.b*.2;ca=mix(ca,gg,a==7?smoothstep(.40,.54,gw):smoothstep(.50,.62,gw)*.85);}
 alb=ca*(.8+.4*n1.a);t=vec4(alb,1.);
#else
 t=texture(uTex,vec3(vUV,float(vD.x)));
 #ifdef CUT
  float tz=float(textureSize(uTex,0).x);vec2 dx=dFdx(vUV)*tz,dy=dFdy(vUV)*tz;float lod=.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1.));float al=t.a*(1.+clamp(lod,0.,5.)*.2);
  if((fl&64u)!=0u&&D<90.){vec3 gn=cross(dFdx(vP),dFdy(vP));al*=smoothstep(.10,.36,abs(dot(gn,V))/max(length(gn),1e-9));}
  #ifdef A2C
   al=clamp((al-.5)/max(fwidth(al),.02)+.5,0.,1.);if(al<.02)discard;
  #else
   if(al<.5)discard;al=1.;
  #endif
  alb=t.rgb*vC.rgb;
 #else
  // Bespoke curtain-wall panels use their vertex tint for gold glass, dark
  // opening panes and the shaded lobby while retaining the glass reflection.
  if(vD.x==${L.BANKGLASS}u)t.rgb*=vC.rgb;
  gls=clamp(1.-t.a*2.,0.,1.);float tn=clamp(t.a*2.-1.,0.,1.);alb=t.rgb*mix(vec3(1.),vC.rgb,tn);
 #endif
 if((fl&16u)!=0u)alb*=vT;
 bool gnd=(fl&1u)!=0u;if((gnd||N.y>.9)&&!ins){vec4 n=texture(uNoi,W.xz*.017);alb*=.86+.28*n.r;if(gnd&&vD.x!=${L.ASPHALT}u&&gls<.5&&(fl&4u)==0u){float k=texture(uNoi,W.xz*.047).g*.6+texture(uNoi,W.xz*.21).r*.4;alb*=mix(vec3(.93),vec3(.60,.575,.53),smoothstep(.44,.72,k)*.8);}}
#ifdef HQ
 if((vD.x==${L.HEDGE}u||vD.x==${L.HEDGER}u)&&D<70.){vec3 ng=normalize(vN);bool tp=abs(ng.y)>.7;vec3 Tw=tp?vec3(1.,0.,0.):normalize(vec3(ng.z,0.,-ng.x)),Bw=tp?vec3(0.,0.,1.):vec3(0.,1.,0.);vec2 q=vec2(dot(W,Tw),dot(W,Bw))*.92,vt=vec2(dot(V,Tw),dot(V,Bw))/max(dot(V,ng),.25);float fa=smoothstep(70.,30.,D);vec3 k3=vec3(.3,.6,.1);
  vec3 a0=texture(uTex,vec3(q,float(vD.x))).rgb,a1=texture(uTex,vec3(q*1.13+.37-vt*.045,float(vD.x))).rgb,a2=texture(uTex,vec3(q*.94+.71-vt*.10,float(vD.x))).rgb;float th=.060,g0=smoothstep(th*.8,th*1.5,dot(a0,k3)),g1=smoothstep(th*.7,th*1.4,dot(a1,k3));vec3 h=mix(mix(a2*.16,a1*.48,g1),a0*1.18,g0);h*=vC.rgb*(.72+.56*texture(uNoi,W.xz*.23+W.y*.1).r);vec3 yg=h*vec3(1.35,1.12,.5);h=mix(h,yg,g0*smoothstep(.5,.75,texture(uNoi,q*1.7).b)*.6);alb=mix(alb,h,fa);}
 // asphalt: sun-bleached and patched, hair cracks filled with dirt, oil drips, grit that shows up close
 if(gnd&&vD.x==${L.ASPHALT}u&&D<140.){float fa=smoothstep(140.,50.,D);vec4 a0=texture(uNoi,W.xz*.0137),a1=texture(uNoi,W.xz*.061+.3),a2=texture(uNoi,W.xz*.43);alb*=mix(1.,.84+.34*smoothstep(.3,.7,a0.g*.6+a1.b*.4),fa);
  vec2 cw=W.xz+(a2.rg-.5)*.9+(a1.rg-.5)*3.;float r1=abs(texture(uNoi,cw*.031).r-.5),fw=max(fwidth(W.x),fwidth(W.z));float ck=(1.-smoothstep(.0012,.0034+fw*.02,r1))*smoothstep(.52,.62,a0.b)*smoothstep(40.,14.,D);alb=mix(alb,vec3(.028,.026,.024),ck*.75);
  float ol=smoothstep(.70,.80,a2.b*.55+a1.g*.45);alb*=1.-.38*ol*fa;float gr=texture(uNoi,W.xz*6.3).r;alb*=1.+(gr-.5)*.55*smoothstep(16.,3.,D);alb*=mix(vec3(1.),vec3(1.045,1.01,.95),fa);}
 // every paving stone its own shade, joints dark with dirt and a little moss, corners chipped
 if(N.y>.9&&gls<.5&&D<110.&&(vD.x==${L.PAVE}u||vD.x==${L.PLAZA}u||vD.x==${L.PCHECK}u||vD.x==${L.PBRICK}u||vD.x==${L.PGREY}u)){vec2 g=vUV*(vD.x==${L.PGREY}u?vec2(4.,8.):vec2(vD.x==${L.PBRICK}u?6.:5.));vec2 gw=fwidth(g);if(vD.x==${L.PGREY}u&&mod(floor(g.y),2.)<.5)g.x-=.5;vec2 id=floor(g),f=fract(g);float h=h21(id+.5),h2=h21(id*1.7+9.3),fa=smoothstep(110.,50.,D);float big=vD.x==${L.PLAZA}u?1.:.8;
  vec3 k=mix(vec3(1.05,.985,.90),vec3(.93,.99,.985),h2);k=mix(k,vec3(1.06,.93,.88),step(.80,h2)*.8);k*=.80+.36*h;k*=mix(1.,.74,step(.90,h));alb*=mix(vec3(1.),k,fa*big);
  vec4 q=texture(uNoi,W.xz*.9);vec2 e2=min(f,1.-f)*(vD.x==${L.PGREY}u?vec2(1.,.5):vec2(1.));float e=min(e2.x,e2.y),fw=max(gw.x,gw.y);float ch=.010+.020*smoothstep(.55,.8,q.r)+.06*smoothstep(.72,.9,q.g)*step(e2.x+e2.y,.12);float jt=1.-smoothstep(ch,ch+max(.016,fw),e);jt*=smoothstep(.09,.02,fw);
  float ms=smoothstep(.56,.72,texture(uNoi,W.xz*.083+.4).g);alb=mix(alb,mix(vec3(.105,.092,.075),vec3(.088,.105,.045),ms),jt*.78);float ed=1.-smoothstep(.0,.16,e);alb*=1.-.16*ed*fa*q.b;
  alb*=1.-.35*smoothstep(.80,.9,texture(uNoi,W.xz*3.1).r)*smoothstep(26.,8.,D);}
#endif
#endif
 float ao=vC.a;vec3 L=uSun.xyz;float wt=0.;
#if !defined(CUT)&&!defined(LANDM)
 if(uMisc.y>.01){float up=smoothstep(.3,.95,N.y);wt=uMisc.y*(gnd?1.:up*.6)*(1.-inRm(vP));
#ifdef HQ
  if(gls<.5)alb*=1.-.58*wt-.12*uMisc.y*(1.-up);
#else
  if(gls<.5)alb*=1.-.42*wt-.12*uMisc.y*(1.-up);
#endif
}
#endif
#if defined(BUMP)&&!defined(LANDM)&&!defined(CUT)
 if(D<30.&&gls<.5&&(fl&6u)==0u&&!IND){vec3 px=Px,py=Py;vec2 ux=Ux,uy=Uy;float dt=ux.x*uy.y-ux.y*uy.x;if(abs(dt)>1e-12){vec3 T=(px*uy.y-py*ux.y)/dt,B=(py*ux.x-px*uy.x)/dt;vec3 k=vec3(.33);float e=.8/float(textureSize(uTex,0).x);float h0=dot(t.rgb,k),hu=dot(textureGrad(uTex,vec3(vUV+vec2(e,0.),float(vD.x)),Ux,Uy).rgb,k),hv=dot(textureGrad(uTex,vec3(vUV+vec2(0.,e),float(vD.x)),Ux,Uy).rgb,k);float am=.012*(1.-D/30.);N=normalize(N-(normalize(T)*(hu-h0)/length(T)+normalize(B)*(hv-h0)/length(B))*am/e);}}
#endif
 float ro=.8,me=0.;
#ifdef MATS
 {vec4 m0=texelFetch(uMat,ivec2(int(vD.x),0),0),m1=texelFetch(uMat,ivec2(int(vD.x),1),0);ro=m0.r;me=m0.g;if((fl&128u)!=0u)ro=min(ro,.32);bool lacq=(fl&144u)==144u&&vD.x==${L.WHITE}u;if(lacq){float nv0=max(dot(normalize(vN),V),0.);alb=alb*mix(.62,1.12,smoothstep(.1,.95,nv0));alb=mix(vec3(dot(alb,vec3(.3,.59,.11))),alb,1.12);me=.34;ro=.34;if(D<9.){float sp=h21(floor(vUV*900.+vP.yy*700.)+floor(vP.xz*500.));alb*=1.+.35*step(.965,sp)*smoothstep(9.,3.,D);}}
  if(gls<.5&&D<120.){vec3 ng=normalize(vN),Tw,Bw;vec2 q;float k=m0.b,s=m1.r*4.;bool up=abs(ng.y)>.7;if(ins)k*=vD.x==${L.WOOD}u&&!up?.5:0.;
   #ifdef INSTF
   q=vUV*1.7+float(vD.w)*.37;Tw=normalize(vec3(ng.z,0.,-ng.x)+1e-4);Bw=cross(ng,Tw);k*=.6;
   #else
   vec3 dn=fwidth(vN);if(dot(dn,dn)>1e-8){q=vUV*1.5;Tw=normalize(vec3(ng.z,0.,-ng.x)+1e-4);Bw=cross(ng,Tw);k*=ins?0.:.5;}
   else if(up){Tw=vec3(1.,0.,0.);Bw=vec3(0.,0.,1.);q=W.xz*s;}else{Tw=normalize(vec3(ng.z,0.,-ng.x));Bw=vec3(0.,1.,0.);q=vec2(dot(W,Tw)+float(vD.w)*.37,W.y)*s;}
   #endif
   vec4 d=texture(uDet,vec3(q,m0.a*255.));float fa=smoothstep(120.,40.,D);
   N=normalize(N+(Tw*(d.r*2.-1.)+Bw*(d.g*2.-1.))*k*fa*.9);
   alb*=mix(1.,d.a*2.,min(k*1.25,1.)*fa);ro=clamp(ro+(d.b-.5)*(ins?0.:.42)*fa,.10,1.);if(ins&&ng.y<-.7)ro=.95;
   if(ins||vD.x==${L.CLEANWALL}u||vD.x==${L.CLEANFLOOR}u){}
   else if(m1.g>.5){float w=texture(uNoi,vec2(dot(W,vec3(ng.z,0.,-ng.x))*.11,W.y*.07)).g,h=fract(float(vD.w)*.618+.13);float g=dot(alb,vec3(.3,.55,.15));alb=mix(alb,vec3(g*1.04+.012),.10+.22*h*w);alb*=.74+.26*smoothstep(.2,.7,w);ro+=.16*w;}
   else if(up){float g1=texture(uNoi,W.xz*.043).g,g2=texture(uNoi,W.xz*.19+.3).r;float st=smoothstep(.42,.78,g1*.6+g2*.4);float g=dot(alb,vec3(.3,.55,.15));alb=mix(alb,vec3(g)*vec3(1.02,1.,.96),.18+.25*st);alb*=mix(1.07,.70,st);if(D<70.&&vD.x!=${L.ASPHALT}u&&vD.x!=${L.WHITE}u){float mq=smoothstep(.60,.80,texture(uNoi,W.xz*.57+.2).g*.6+g1*.5);alb=mix(alb,alb*vec3(.66,.80,.42),mq*.55*smoothstep(70.,30.,D));}ro=clamp(ro+.12*st-.05,.1,1.);}
   #if !defined(INSTF)&&!defined(PARTS)&&!defined(CUT)
   if(gnd&&vD.x==${L.WHITE}u&&min(vC.r,vC.b)>.45){float w1=texture(uNoi,W.xz*.37).r*.5+texture(uNoi,W.xz*.071+.2).g*.5,w2=texture(uNoi,W.xz*2.9).b;float w=smoothstep(.50,.66,w1*.72+w2*.36);alb=mix(alb*vec3(.80,.79,.755),vec3(.085,.083,.082),w*.78);ro=.75;}
   if(!ins&&!up&&(fl&134u)==0u&&(vD.x==${L.PARTY}u||vD.x==${L.CEMENT}u||vD.x==${L.PEEL}u||vD.x==${L.PLASTER}u)){
    // old side walls: slab lines, repaired panels, bare brick where the render has come off
    float s0=dot(W,Tw)+float(vD.w)*3.7,a0=vD.x==${L.PLASTER}u?.35:vD.x==${L.PEEL}u?.6:1.;vec2 cl=vec2(s0*.29,W.y*.31+.4*h21(vec2(floor(s0*.29),float(vD.w))));vec2 fc=fract(cl);float hc=h21(floor(cl)+float(vD.w)*.13);
    vec2 ed=min(fc,1.-fc)/max(fwidth(cl),1e-4);float in1=step(.62,hc)*smoothstep(0.,1.5,min(ed.x,ed.y));alb*=1.+in1*(fract(hc*37.)-.55)*.34*a0;
    float fy=fract((W.y-.35)/3.35)*3.35,sl=smoothstep(.30,.26,fy)*smoothstep(-.02,.02,fy);alb*=1.-.13*a0*sl;alb*=1.-.30*a0*smoothstep(.035,.0,abs(fy-.30));
    vec4 m2=texture(uNoi,vec2(s0*.043,W.y*.047)+float(vD.w)*.17),m3=texture(uNoi,vec2(s0,W.y)*.31);float st0=texture(uNoi,vec2(s0*.33,W.y*.012+float(vD.w)*.31)).g,st1=texture(uNoi,vec2(s0*.045,W.y*.030+float(vD.w)*.53)).r;alb*=mix(vec3(1.),vec3(.52,.50,.455),a0*clamp(smoothstep(.50,.78,st0)*.55+smoothstep(.45,.85,st1)*.6,0.,1.));alb*=1.+.10*a0*(m2.r-.5);float hole=m2.g*.80+m3.r*.20;float bw=smoothstep(.69,.705,hole)*step(.5,a0)*smoothstep(8.5,6.,W.y);if(bw>.01){vec3 bk=texture(uTex,vec3(s0*.5,W.y*.5,${L.BRICK}.)).rgb;bk=mix(vec3(dot(bk,vec3(.33))),bk,.6)*vec3(.80,.56,.45);alb=mix(alb,bk,bw);ro=mix(ro,.9,bw);}
    alb*=1.-.35*a0*smoothstep(.67,.69,hole)*(1.-smoothstep(.695,.71,hole))*smoothstep(8.5,6.,W.y);
#ifdef HQ
    if(vD.x!=${L.PLASTER}u&&D<120.){float hv=fract(float(vD.w)*.7548+.11),mo=smoothstep(.45,.75,m3.g+.45*smoothstep(1.1,.1,W.y)-.12);alb=mix(alb,alb*vec3(.62,.82,.36),mo*.75*smoothstep(2.6,.3,W.y));
     if(hv>.40){float c0=texture(uNoi,vec2(s0*.031+hv*7.,.37)).r,c1=texture(uNoi,vec2(s0*.13+hv*3.,W.y*.09)).g,tp=(c0-.36)*30.+(c1-.5)*5.;vec2 q=vec2(s0,W.y)*.86;vec4 e4=texture(uNoi,vec2(s0,W.y)*.52);float cv=clamp((tp-W.y)*.55+(e4.r-.5)*3.2,0.,1.);
      if(cv>.01){vec3 vt=V/max(dot(V,normalize(vN)),.3);vec2 v2=vec2(dot(vt,Tw),vt.y);vec3 a0c=texture(uTex,vec3(q,${L.HEDGE}.)).rgb,a1c=texture(uTex,vec3(q*1.17+.4-v2*.05,${L.HEDGE}.)).rgb;float g0=smoothstep(.05,.09,dot(a0c,vec3(.3,.6,.1))),g1=smoothstep(.04,.08,dot(a1c,vec3(.3,.6,.1)));vec3 iv=mix(a1c*.34*g1+vec3(.004,.008,.002),a0c*1.15,g0)*vec3(.95,1.,.75)*(.75+.5*e4.b);float cov=smoothstep(.25,.6,cv+(max(g0*.8,g1*.5)-.5)*.75);alb=mix(alb,iv,cov);ro=mix(ro,.62,cov);N=normalize(N+(Tw*(e4.g-.5)+vec3(0.,1.,0.)*(.35+(e4.a-.5)))*.8*cov);}}}
#endif
    }
   #endif
   else if(!ins){float dirt=(1.-smoothstep(.45,.95,vC.a))*(.45+.55*texture(uNoi,vec2(q.x*.23,W.y*.31)).r);alb*=mix(vec3(1.),vec3(.62,.575,.50),dirt*.75);ro=min(1.,ro+dirt*.3);}
  }}
#endif
 float nl=dot(N,L);float sh=1.;bool leaf=(fl&64u)!=0u;if(nl>0.||leaf){sh=shadow(vP,leaf?L*.6:normalize(vN));if(sh>.02)sh=min(sh,shadowDyn(vP,normalize(vN)));}sh=mix(1.,sh,uSunC.w)*cloudSh(vP);
 float cn=canyon(vP,normalize(vN));
#if !defined(INSTF)&&!defined(PARTS)
 if(abs(N.y)<.5&&!ins){float b=W.y+(texture(uNoi,vec2(W.x+W.z,W.y)*.11).g-.5)*.9;alb*=mix(.66,1.,smoothstep(-.1,1.1,b));
  if(gls<.5&&(fl&134u)==0u&&vD.x!=${L.WHITE}u&&D<260.&&inRm(vP)<.5){float s=W.x*N.z-W.z*N.x,hd=fract(float(vD.w)*.381);vec4 n0=texture(uNoi,vec2(s*.19,W.y*.013+hd));float rn=n0.b,k=n0.r*.55+texture(uNoi,vec2(s*.027+hd,W.y*.034)).g*.45;float g=smoothstep(.47,.70,k)*(.6+.4*hd);g=max(g*(.55+.45*rn),0.);alb*=mix(vec3(1.),vec3(.50,.485,.44),g*.85*smoothstep(260.,160.,D));}}
#endif
 vec3 amb=mix(uBot.rgb,uTop.rgb,N.y*.5+.5)*ao*cn;if(uHor.w>.5)amb=max(amb,mix(uBot.rgb,uTop.rgb,.5)*ao*.62*smoothstep(2.6,1.8,length(vP)));vec3 dif;vec3 ll=lamps(vP,N)*(.35+.65*ao);
 if(leaf){float w=clamp((nl+.45)/1.45,0.,1.);float bk=max(dot(-V,L),0.),tr=bk*bk*bk*.95+.10+.16*max(-nl,0.);alb=leafy(alb,W.xz);float a2=ao*ao;dif=uSunC.rgb*sh*(w*.90*mix(a2,ao,.35)+tr*vec3(1.10,1.02,.30)*ao)+amb*vec3(.92,1.,1.04)*mix(a2,ao,.5)+ll*.55*ao;}
 else dif=uSunC.rgb*max(nl,0.)*sh+amb+ll;
 vec3 c=alb*dif*(1.-me*.88);
 vec3 H=normalize(L+V);float nv=max(dot(N,V),0.);
#ifdef MATS
 if(!gnd&&gls<.5&&!leaf&&vD.x!=${L.HEDGE}u&&vD.x!=${L.HEDGER}u){vec3 F0=mix(vec3(.04),min(alb*1.25,vec3(1.)),me),R=reflect(-V,N);float nh=max(dot(N,H),0.),nl1=max(nl,0.),dust=ins?1.:1.-.55*smoothstep(.35,.7,texture(uNoi,W.xz*.13+W.y*.17).b)*step(me,.9);
  vec3 F=F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.);if(nl1>0.)c+=uSunC.rgb*sh*nl1*min(ggx(nh,nl1,max(nv,.06),ro),24.)*F*dust;
  vec3 ev=mix(uBot.rgb*.7,uTop.rgb,smoothstep(-.5,.7,R.y))*cn*ao+ll*.35;
#ifdef HQ
  if(ro<.62&&D<90.)ev=mix(ev,cityRef(vP,R,cn,ro)*(.35+.65*ao),smoothstep(.62,.34,ro)*smoothstep(90.,50.,D));
#endif
  c+=ev*envF(F0,ro,nv)*dust*mix(1.,.6,step(.86,ro));
  if((fl&144u)==144u&&vD.x==${L.WHITE}u){vec3 Nc=normalize(vN),Rc=reflect(-V,Nc);float nc=max(dot(Nc,V),0.),fc=.05+.95*pow(1.-nc,5.);
#ifdef HQ
   vec3 rc=D<90.?cityRef(vP,Rc,cn,.05):skyBase(Rc)*cn;
#else
   vec3 rc=mix(uBot.rgb*.3,skyBase(Rc)*(cn*.8+.1),smoothstep(-.06,.05,Rc.y));
#endif
   c=c*(1.-fc*.8)+rc*fc*1.25*(.4+.6*ao)+uSunC.rgb*sh*pow(max(dot(Nc,H),0.),700.)*5.*step(0.,dot(Nc,L));}}
#elif !defined(CUT)
 if((fl&128u)!=0u&&gls<.5){vec3 R=reflect(-V,N);float f=.055+.6*pow(1.-nv,4.);float hz=smoothstep(-.06,.05,R.y+(texture(uNoi,vec2(atan(R.z,R.x)*.35,.4)).r-.62)*.55);
#ifdef HQ
  vec3 rf=cityRef(vP,R,cn,.08);
#else
  vec3 rf=mix(uBot.rgb*.16,skyBase(R)*(cn*.8+.1),hz);
#endif
  c=mix(c,rf,f)+uSunC.rgb*sh*pow(max(dot(N,H),0.),90.)*.7;}
#endif
#ifdef CUT
 if(leaf){float f=pow(1.-abs(dot(N,V)),4.);c+=(uTop.rgb*(.010+.06*f)*cn+uSunC.rgb*sh*pow(max(dot(N,H),0.),14.)*.055)*ao;}
#endif
#ifndef CUT
 #ifndef LANDM
 if(gnd){float f=pow(1.-nv,5.);if(wt<.01)c+=uSunC.rgb*sh*pow(max(dot(N,H),0.),24.)*.05*(1.+6.*f)+fogCol(reflect(-V,N))*f*.16*cn;
  else{float pd=smoothstep(.50,.60,texture(uNoi,W.xz*.031).g*.6+texture(uNoi,W.xz*.0083).b*.4)*wt;vec3 Nw=N;if(uZen.w>.02&&D<34.){vec2 g=W.xz*2.6;vec2 ic=floor(g);float h0=h21(ic),ph=fract(TIME*(1.1+h0*.7)+h0*7.);vec2 r=fract(g)-.5-(vec2(h0,fract(h0*31.))-.5)*.4;float l=length(r);float w=sin((l-ph*.42)*55.)*smoothstep(.09,0.,abs(l-ph*.42))*(1.-ph)*uZen.w*(1.-D/34.);Nw=normalize(N+vec3(r.x,0.,r.y)/max(l,.02)*w*.35);}
   vec3 R=reflect(-V,Nw);float f2=.03+.97*pow(1.-max(dot(Nw,V),0.),5.);float k=wt*mix(.45*f2+.02,f2*.9+.05,pd);vec3 rl=skyBase(normalize(vec3(R.x,max(R.y,.02),R.z)))*(cn*.85+.1);c=mix(c,rl,clamp(k,0.,.85));
#ifdef HQ
   c+=ll*wt*(.012+.03*pd);
#else
   c+=ll*wt*(.05+.12*pd);
#endif
   c+=uSunC.rgb*sh*pow(max(dot(Nw,H),0.),180.)*wt*1.2;}}
 #endif
#endif
 if(gls>0.){vec2 cell=floor(vUV+.0001);float h=h21(cell+float(vD.w)*.37);vec3 Nn=normalize(N+vec3(h-.5,fract(h*7.)-.5,fract(h*13.)-.5)*.05);vec3 R=reflect(-V,Nn);float f=.09+.91*pow(1.-max(dot(Nn,V),0.),5.);vec3 rc=skyBase(R);float lo=smoothstep(.0,.42,R.y+(h-.5)*.1);rc=mix(uHor.rgb*.28+uSunC.rgb*.06,rc,lo);
#ifdef HQ
  if(D<160.)rc=mix(cityRef(vP,R,1.,.06),rc,smoothstep(90.,160.,D));
#endif
  vec3 g=t.rgb*(amb*.45+ll*.3)+rc*f*(.35+.65*cn);
#if defined(HQ)&&!defined(INSTF)&&!defined(PARTS)&&!defined(CUT)
  if((fl&2u)!=0u&&D<75.&&abs(N.y)<.3){vec3 px=Px,py=Py;vec2 ux=Ux,uy=Uy;float dt=ux.x*uy.y-ux.y*uy.x;if(abs(dt)>1e-12){vec3 T=(px*uy.y-py*ux.y)/dt,B=(py*ux.x-px*uy.x)/dt;vec3 q=vec3(fract(vUV+.0001),0.),d=vec3(dot(-V,T)/dot(T,T),dot(-V,B)/dot(B,B),max(dot(V,N),.02)/3.2);vec3 bt=(step(vec3(0.),d)-q)/(d+vec3(equal(d,vec3(0.)))*1e-5);float m=min(bt.x,min(bt.y,bt.z));vec3 e=q+d*m;float wy=dot(normalize(B),vec3(0.,1.,0.))>0.?e.y:1.-e.y;vec3 wall=mix(vec3(.62,.55,.42),fract(h*19.)<.5?vec3(.42,.55,.52):vec3(.60,.45,.38),fract(h*41.));vec3 rm=wall;if(m==bt.y)rm=wy<.5?vec3(.22,.13,.08):vec3(.75);else{rm*=.55+.45*wy;if(m==bt.z){float sx=e.x-.2-fract(h*61.)*.35;rm=mix(rm,vec3(.12,.08,.06),step(0.,sx)*step(sx,.34)*step(wy,.38));sx=e.x-.62+fract(h*23.)*.4;rm=mix(rm,vec3(.16,.26,.34),step(0.,sx)*step(sx,.17)*step(.52,wy)*step(wy,.72));}}
   float on=step(h,uBot.w),dp=1.-.55*e.z;vec3 wm=fract(h*17.)<.62?vec3(1.,.66,.36):vec3(.82,.92,1.);vec3 li=on*wm*(.42+.5*wy)*(.55+fract(h*53.)*.7)*1.15+(uTop.rgb*.5+uSunC.rgb*max(uSun.y,0.)*.10)*mix(.5,.12,e.z);float k=smoothstep(75.,45.,D)*step(.2,fract(h*7.7));g=mix(g,rm*li*dp+rc*f*(.35+.65*cn)+on*wm*t.rgb*.25,k*.85);c=mix(c,g,gls);gls*=1.-k;}}
#endif

  if((fl&2u)!=0u){float on=step(h,uBot.w);vec3 wm=fract(h*17.)<.62?vec3(1.,.62,.3):fract(h*31.)<.6?vec3(.8,.92,1.):vec3(1.,.8,.55);g+=on*wm*(t.rgb*2.2+.16)*(.45+fract(h*53.)*.75);}
  c=mix(c,g,gls);}
 if((fl&4u)!=0u&&vD.z>0u){float g=float(vD.z)/255.;vec3 gc=vC.rgb;if((fl&16u)!=0u)gc*=vT;
 #if !defined(INSTF)&&!defined(PARTS)
  if(vD.w==254u){float q=TIME*.05+(W.x-W.z)*.0045;gc=clamp(abs(fract(q+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);gc=gc*gc*.92+.08;c=mix(c,gc*.25,uFog.w*.5);}
 #endif
  c+=t.rgb*gc*g*uFog.w;
 #ifndef CUT
  if(vD.x==${L.WHITE}u)c+=gc*g*uFog.w*2.;
 #endif
 }
#if !defined(CLIP)&&!defined(CUT)&&!defined(LANDM)
 // polished floor indoors: the room really seen upside down in it, softer the further it is from the floor
 if(IND&&uRmB.y>.5&&N.y>.9&&abs(W.y-uRmB.x)<.03&&(fl&128u)!=0u){vec2 u=gl_FragCoord.xy/uMisc.zw;float a=ign(gl_FragCoord.xy)*6.2832,b=.0035+.004*clamp(6./D,0.,1.);vec2 e=vec2(cos(a),sin(a))*b*vec2(uMisc.w/uMisc.z,1.6);vec3 rf=(texture(uRef,u+e).rgb+texture(uRef,u-e).rgb+texture(uRef,u+e.yx*vec2(1.,-1.)*.6).rgb)/3.;float f=.05+.55*pow(1.-max(dot(normalize(vN),V),0.),3.5);if(vD.x==${L.WOOD}u)f*=.6;c=c*(1.-f*.7)+min(rf,vec3(3.))*f;}
#endif
 c=haze(c,vP);
#ifdef CUT
 o=vec4(c,al);
#else
 o=vec4(c,1.);
#endif
}`;
// clear glass indoors: what it mirrors, brighter at a slant, and a breath of green
const FS_GLASS = HEAD + SKY + LIGHT + `
#ifdef HQ
uniform samplerCube uPb1;
#endif
in vec2 vUV;in vec3 vN;in vec3 vP;in vec4 vC;flat in uvec4 vD;flat in vec3 vT;out vec4 o;
void main(){vec3 V=-normalize(vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 W=vP+uCam.xyz;vec4 w=texture(uNoi,vec2(W.x+W.z,W.y)*.05);N=normalize(N+(w.rgb-.5)*.012);vec3 R=reflect(-V,N);float f=.045+.80*pow(1.-max(dot(N,V),0.),4.);vec3 rf=vec3(.62,.60,.55)*(.5+.5*smoothstep(-.1,.5,R.y));
#ifdef HQ
 if(uPc.w>.0){vec3 p=vP-uPc.xyz;float a=dot(R.xz,R.xz)+1e-4,b=dot(p.xz,R.xz),c=dot(p.xz,p.xz)-max(90.,dot(p.xz,p.xz)*1.6);float t=(-b+sqrt(max(b*b-a*c,0.)))/a;if(R.y>0.)t=min(t,3./R.y);rf=textureLod(uPb1,p+R*min(t,40.),1.).rgb;}
#endif
 float st=smoothstep(.0,.02,abs(fract((W.x*.7331-W.z*.68)*.23+W.y*.16)-.5)-.44)*.035;
 o=vec4(rf*f+vC.rgb*(.012+st*.8),f*.55+.03+st*.3);}`;
// ---- the cinema screen, and the fan of light from the projector
const VS_SCR = HEAD + `
uniform vec3 uA;uniform vec3 uB;uniform vec3 uE;uniform float uM;out vec2 t;out float e;
void main(){int i=gl_VertexID%6,s=gl_VertexID/6;if(uM<.5){vec2 q=vec2(i==1||i==2||i==4?1.:0.,i==2||i==4||i==5?1.:0.);vec3 p=vec3(mix(uA.x,uB.x,q.x),mix(uA.y,uB.y,q.y),mix(uA.z,uB.z,q.x));t=q;e=0.;gl_Position=uVP*vec4(p-uCam.xyz,1.);}
else{int j=i%3;float x=(float(s)+.5)/48.;if(i>2){gl_Position=vec4(0.,0.,-9.,1.);return;}float y=j==2?1.:0.;vec3 p=j==0?uE:vec3(mix(uA.x,uB.x,x),mix(uA.y,uB.y,y),mix(uA.z,uB.z,x));t=vec2(x,j==0?.5:y);e=j==0?0.:1.;gl_Position=uVP*vec4(p-uCam.xyz,1.);}}`;
const FS_SCR = HEAD + `
uniform sampler2D uF;uniform float uM;uniform vec4 uP;in vec2 t;in float e;out vec4 o;
void main(){if(uM<.5){vec2 q=(t-.5)/uP.xy+.5;vec3 c=pow(texture(uF,q).rgb,vec3(2.2));vec2 b=step(vec2(0.),q)*step(q,vec2(1.));o=vec4(c*b.x*b.y*uP.z,1.);}
else{float v=e>.001?(t.y-.5*(1.-e))/e:.5;vec3 c=pow(textureLod(uF,vec2(t.x,clamp(v,0.,1.)),5.).rgb,vec3(2.2));float d=.75+.25*sin(gl_FragCoord.x*.013+TIME*.7+e*9.)*sin(gl_FragCoord.y*.017-TIME*.5);o=vec4(c*uP.w*d*smoothstep(1.,.80,e)*(.35+.65*(1.-e)),0.);}}`;
// ---- people: up to four bones per point, one row of the bone picture per person
const VS_MAN = HEAD + `
layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aU;layout(location=3) in vec4 aC;layout(location=4) in uvec4 aD;layout(location=7) in uvec4 aB;layout(location=8) in vec4 aW;layout(location=5) in vec4 iA;
uniform sampler2D uBone;uniform float uS;
#ifdef DEPTH
uniform mat4 uLVP;
#endif
out vec2 vU;out vec3 vN;out vec3 vP;out vec4 vC;flat out uvec4 vD;out vec3 m0;out vec3 m1;out vec3 m2;out vec3 vT;flat out vec4 vL;out vec3 vR;
void main(){int row=int(iA.w+.5);vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);for(int i=0;i<4;i++){float w=aW[i];if(w<=0.)continue;int k=int(aB[i])*3;a+=texelFetch(uBone,ivec2(k,row),0)*w;b+=texelFetch(uBone,ivec2(k+1,row),0)*w;c+=texelFetch(uBone,ivec2(k+2,row),0)*w;}
 vec4 p=vec4(aP.xyz*uS,1.);vR=p.xyz;vec3 l=vec3(dot(a,p),dot(b,p),dot(c,p));vP=l+iA.xyz-uCam.xyz;m0=a.xyz;m1=b.xyz;m2=c.xyz;vN=vec3(dot(m0,aN.xyz),dot(m1,aN.xyz),dot(m2,aN.xyz));vU=aU/4096.;vC=vec4(pow(aC.rgb,vec3(2.2)),aC.a);vD=aD;int pi=int(aD.w)&7;vL=pi==0?vec4(1.,1.,1.,0.):texelFetch(uBone,ivec2(78+pi,row),0);if(pi!=1)vL.w=texelFetch(uBone,ivec2(86,row),0).g*9.;
 vT=vec3(0.,1.,0.);if((aD.y&1u)!=0u){float q=aP.w+32768.;vec2 e=vec2(floor(q/256.),mod(q,256.))/127.5-1.;vec3 t=vec3(e,1.-abs(e.x)-abs(e.y));if(t.z<0.)t.xy=(1.-abs(t.yx))*vec2(t.x<0.?-1.:1.,t.y<0.?-1.:1.);t=normalize(t);vT=vec3(dot(m0,t),dot(m1,t),dot(m2,t));}
#ifdef DEPTH
 gl_Position=uLVP*vec4(vP,1.);
#else
 gl_Position=uVP*vec4(vP,1.);
#endif
 int pt=int(aN.w*127.+.5);if(pt>0){int mk=int(texelFetch(uBone,ivec2(86,row),0).r+.5);if(((mk>>pt)&1)==0)gl_Position=vec4(0.,0.,-9.,1.);}
}`;
const FS_MAN = HEAD + SKY + LIGHT + `
uniform sampler2DArray uPC;uniform sampler2DArray uPN;
#ifdef HQ
uniform highp sampler2DArray uDet;
#endif
in vec2 vU;in vec3 vN;in vec3 vP;in vec4 vC;flat in uvec4 vD;in vec3 m0;in vec3 m1;in vec3 m2;in vec3 vT;flat in vec4 vL;in vec3 vR;layout(location=0) out vec4 o;${PEOPLE}
// printed and woven shirts, drawn on the resting body: x across, y up, z front
vec3 patt(){vec3 c=vL.rgb,p=vR;int k=int(vL.w+.5);if(k==0||k>8)return c;float w=fwidth(p.y)+fwidth(p.x)+1e-5;
 if(k==1){float s=abs(fract(p.y*17.)-.5)*2.;return mix(c,vec3(.84),smoothstep(-w*17.,w*17.,s-.55));}
 if(k==2){float u=(abs(p.x)>.21?p.y-abs(p.x):(p.z>0.?1.:-1.)*p.x)*11.,v=p.y*11.;float a=smoothstep(-w*11.,w*11.,.27-abs(fract(u)-.5)),b=smoothstep(-w*11.,w*11.,.27-abs(fract(v)-.5));vec3 q=c*(1.-.62*a)*(1.-.62*b);float l=max(smoothstep(.035+w*8.,.02,abs(fract(u+.5)-.5)),smoothstep(.035+w*8.,.02,abs(fract(v+.5)-.5)));return mix(q,vec3(.75),l*.55);}
 if(k==3){if(p.z<0.)return c;vec2 q=(p.xy-vec2(0.,1.265))/.095;float a=atan(q.x,q.y),r=length(q),t=mod(a+.62832,1.256637)-.62832;float e=r*(cos(t)+abs(sin(t))*1.3764)-.52*1.3;e=r*cos(.62832-abs(t))-.0;vec2 z=vec2(abs(sin(t))*r,cos(t)*r);float d=dot(z-vec2(0.,1.),normalize(vec2(1.-.382*.809,.382*.588).xy));d=(z.y-1.)*.309+z.x*.951;return mix(c,vec3(.86,.52,.02),smoothstep(w*8.,-w*8.,d));}
 if(k==4){vec2 q=vec2(p.x+(p.z>0.?0.:3.7)+p.z*.6,p.y)*11.;vec3 r=c;for(int i=0;i<2;i++){vec2 g=q*(i==0?1.:1.35)+float(i)*vec2(.47,.31),id=floor(g),f=fract(g)-.5;float h=h21(id+float(i)*9.7),h2=h21(id*1.7+3.1);f-=(vec2(h,h2)-.5)*.34;float a=atan(f.y,f.x)+h*6.28,l=length(f),R=.25+.10*cos(a*5.);vec3 k3=h<.33?vec3(.86,.80,.70):h<.66?vec3(.84,.20,.22):vec3(.90,.52,.06);if(i==1){float lf=abs(f.x*cos(h*6.)+f.y*sin(h*6.))-.09*(1.-pow(abs(-f.x*sin(h*6.)+f.y*cos(h*6.))*3.,2.));r=mix(r,vec3(.05,.30,.10),smoothstep(.03,-.01,lf));}else{r=mix(r,k3,smoothstep(.03,-.02,l-R));r=mix(r,vec3(.80,.50,.05),smoothstep(.02,-.01,l-.07));}}return r;}
 if(k==5){float e=abs(p.x)-(.175+(1.44-p.y)*.10);float n=smoothstep(1.462,1.468,p.y);return mix(c,vec3(.022,.024,.03),max(smoothstep(-w,w,e),n));}
 float f=abs(p.x);vec3 r=c*(1.-.10*smoothstep(.10,.02,abs(fract(p.x*95.)-.5)));if(p.z>0.&&f<.05){r*=1.-.38*smoothstep(.0028,.0008,abs(f-.0165));float b=length(vec2(p.x,(fract(p.y*11.5)-.5)/11.5));r=mix(r,vec3(.45),smoothstep(.0062,.0045,b));}
 if(p.z>0.){vec2 q=abs(p.xy-vec2(.085,1.27))-vec2(.042,.048);float d=max(q.x,q.y);r*=1.-.30*smoothstep(.0028,.0008,abs(d));}return r;}
void main(){
#ifdef CLIP
 if(vP.y+uCam.y<uClip.x)discard;
#endif
 uint fl=vD.y;int kind=(fl&8u)!=0u?8:(fl&1u)!=0u?1:(fl&32u)!=0u?32:(fl&128u)!=0u?128:0;float D=length(vP);vec3 V=-vP/D;vec3 N=normalize(vN);vec4 t=vec4(1.);vec3 alb=max(vC.rgb,vec3(0.));float ao=clamp(vC.a,0.,1.);
 if(vD.x>=200u){vec3 u=vec3(vU,float(vD.x-200u));t=texture(uPC,u);
  if((fl&64u)!=0u){float al=t.a;vec2 dx=dFdx(vU)*1024.,dy=dFdy(vU)*1024.;al*=1.+clamp(.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1.)),0.,4.)*.25;if(al<ign(gl_FragCoord.xy)*.75+.12)discard;alb*=t.rgb*vL.rgb;}
  else alb*=t.rgb*mix(vec3(1.),patt(),t.a);
  if((fl&2u)!=0u){vec4 n=texture(uPN,u);vec3 r=n.rgb*2.-1.;N=normalize(vec3(dot(m0,r),dot(m1,r),dot(m2,r)));ao*=n.a;}}
 else {alb*=vL.rgb;if(kind==1){float a=atan(vR.x,vR.z+.02)*46.+vR.y*7.;float q=texture(uNoi,vec2(a*.031,vR.y*.55)).r*.6+texture(uNoi,vec2(a*.09,vR.y*1.1+.3)).g*.4;t.g=q;alb*=.55+q*.95;}}
 if(!gl_FrontFacing&&kind!=1)N=-N;vec3 L=uSun.xyz,Ng=normalize(vN);if(!gl_FrontFacing)Ng=-Ng;
 float sh=1.;if(dot(N,L)>-.35||kind==1||kind==8)sh=min(shadow(vP,Ng),shadowDyn(vP,Ng));sh=mix(1.,sh,uSunC.w)*cloudSh(vP);float cn=canyon(vP,Ng);
 float gk=0.;
#ifdef HQ
 if(D<9.&&(kind==8||kind==32||kind==0)){float fa=smoothstep(9.,3.,D);vec3 an=abs(normalize(cross(dFdx(vR),dFdy(vR))));vec2 q=an.y>.8?vR.xz:an.x>an.z?vR.zy:vR.xy;
  if(kind==8){vec4 a=texture(uNoi,q*17.),b=texture(uNoi,q*41.);float p=texture(uNoi,q*88.).b;vec2 g1=(vec2(b.b,a.b)-.5)*.16+(vec2(p,b.g)-.5)*.13;N=normalize(N+(m0*g1.x+m1*g1.y)*fa);float z=texture(uNoi,q*5.3).g-.5;alb*=1.+vec3(.02,-.10,-.11)*z*fa*1.6+(p-.5)*.10*fa;gk=(a.g-.5)*.25*fa;}
  else if(kind==32){vec4 d=texture(uDet,vec3(q*9.,7.));vec2 g1=d.rg*2.-1.;N=normalize(N+(m0*g1.x+m1*g1.y)*.32*fa);alb*=mix(1.,.72+.56*d.a,fa*.8);float w=texture(uNoi,q*1.9).g-.5;alb*=1.+w*.10;}}
#endif
 if(kind==8){float l=dot(alb,vec3(.3,.55,.15));alb=mix(vec3(l),alb,1.06)*(vL.w>8.5?vec3(.70,.632,.575):vec3(.68,.592,.52));}else if(kind==32){float l=max(alb.r,max(alb.g,alb.b));alb*=mix(1.,.46,smoothstep(.30,.85,l));}
 vec3 T=vec3(0.,1.,0.);if(kind==1)T=normalize(normalize(vT)+N*(t.g-.5)*.35);
 vec3 R=reflect(-V,N);float g=float(vD.z)/255.;float thin=g>.98?1.:0.;g=clamp(g+gk,0.,.97);vec3 env=skyBase(vec3(R.x,max(R.y,-.1),R.z))*(cn*.8+.15);env=mix(uBot.rgb*1.2,env,smoothstep(-.25,.25,R.y));
 float hk=vL.w>8.5&&kind!=1?1.45:1.;vec3 c=person(kind,alb,N,V,L,uSunC.rgb,sh,uTop.rgb*cn*hk,uBot.rgb*cn*hk,env,ao,g,T,thin);
 vec3 ll=lamps(vP,Ng);if(max(ll.r,max(ll.g,ll.b))>.004)c+=person(kind,alb,N,V,normalize(vec3(V.x*.45,.8,V.z*.45)),ll*.72,1.,ll*.42,ll*.36,ll*.3,ao,g,T,0.);
 c=haze(clamp(c,0.,60.),vP);o=vec4(c,1.);}`;
const FS_MAND = HEAD + `uniform sampler2DArray uPC;in vec2 vU;in vec3 vN;in vec3 vP;in vec4 vC;flat in uvec4 vD;in vec3 m0;in vec3 m1;in vec3 m2;in vec3 vT;flat in vec4 vL;in vec3 vR;void main(){if(vD.x>=200u&&(vD.y&64u)!=0u&&texture(uPC,vec3(vU,float(vD.x-200u))).a<.4)discard;}`;
// soft shade under feet and wheels, light of headlamps on the road, markers. iA = place + heading, iB = half width, half length, strength, kind
const VS_SPOT = HEAD + `layout(location=0) in vec2 aP;layout(location=5) in vec4 iA;layout(location=6) in vec4 iB;out vec2 v;flat out vec2 k;out vec3 vP;void main(){v=aP;k=iB.zw;float c=cos(iA.w),s=sin(iA.w);vec2 q=aP*iB.xy;vP=iA.xyz-uCam.xyz+vec3(q.x*c+q.y*s,0.,-q.x*s+q.y*c);gl_Position=uVP*vec4(vP,1.);gl_Position.z-=(.00012+.0006/max(gl_Position.w,.5))*gl_Position.w;}`;
const FS_SPOT = HEAD + SKY + `in vec2 v;flat in vec2 k;in vec3 vP;out vec4 o;void main(){float d=length(v);
#ifdef DARK
 if(d>1.)discard;float a=k.y<.5?pow(1.-d*d,1.6):smoothstep(1.,.55,max(abs(v.x),abs(v.y)))*smoothstep(1.,.6,d);o=vec4(vec3(1.-a*k.x),1.);
#else
 float f=exp(-length(vP)*uFog.x);if(k.y<1.5){float y=v.y*.5+.5;float w=mix(.16,.92,y);float a=smoothstep(w,w*.15,abs(v.x))*smoothstep(0.,.10,y)*pow(max(1.-y,0.),1.7)*1.6;o=vec4(vec3(1.,.93,.78)*a*k.x*f,0.);}
 else if(k.y<2.5){float r=smoothstep(.70,.80,d)*smoothstep(1.,.92,d)+.22*smoothstep(.95,.2,d)+.35*smoothstep(.05,.0,abs(d-fract(TIME*.6)*.8))*(1.-d);o=vec4(vec3(1.,.62,.12)*r*k.x*f,0.);}
 else {if(d>1.)discard;o=vec4(vec3(.30,.85,1.)*(1.-d)*k.x*f,0.);}
#endif
}`;
// upright light column for mission markers
const VS_COL = HEAD + `layout(location=0) in vec2 aP;layout(location=5) in vec4 iA;layout(location=6) in vec4 iB;out vec2 v;flat out vec4 c;out vec3 vP;void main(){v=aP*.5+.5;vec3 b=iA.xyz-uCam.xyz;vec2 d=normalize(b.xz+1e-4);vP=b+vec3(-d.y*aP.x*iB.x,v.y*iB.y,d.x*aP.x*iB.x);c=vec4(iA.w,iB.z,iB.w,1.);gl_Position=uVP*vec4(vP,1.);}`;
const FS_COL = HEAD + SKY + `in vec2 v;flat in vec4 c;in vec3 vP;out vec4 o;void main(){float x=abs(v.x*2.-1.);float a=(1.-x*x)*.25+smoothstep(.25,0.,abs(x-.86))*.55;a*=pow(max(1.-v.y,0.),1.5)*(.8+.2*sin(TIME*3.-v.y*9.));vec3 k=c.x<.5?vec3(1.,.62,.12):c.x<1.5?vec3(.35,.8,1.):vec3(1.,.35,.6);o=vec4(k*a*c.y*(.35+.4*uSunC.r*.25),0.);}`;
const FS_DEPTH = HEAD + `uniform sampler2DArray uTex;in vec2 vUV;in vec3 vN;in vec3 vP;in vec4 vC;flat in uvec4 vD;flat in vec3 vT;
void main(){
#ifdef CUT
 if(texture(uTex,vec3(vUV,float(vD.x))).a<.42)discard;
#endif
}`;
// height map seen from above, for sky occlusion between houses
const FS_HEIGHT = HEAD + `uniform sampler2D uLand;in vec2 vUV;in vec3 vN;in vec3 vP;in vec4 vC;flat in uvec4 vD;flat in vec3 vT;out vec4 o;void main(){float y=vP.y+uCam.y,g=0.;
#ifdef LANDM
 vec2 w=vP.xz+uCam.xz;int a=int(texelFetch(uLand,ivec2(floor((w-uW0.xy)/8.)),0).r*255.+.5);g=a==2?1.:a==0||a==7?.5:0.;y=max(y,0.);
#else
 g=vD.x==${L.GRASS}u&&vN.y>.5?1.:0.;
#endif
 o=vec4(clamp(y/64.,0.,1.),g,clamp(y+.1,0.,1.),1.);}`;
// real blades of grass around the camera, planted from the map seen from above
const VS_GRASS = HEAD + `uniform sampler2D uHgtT;uniform sampler2D uNoi;uniform vec4 uFt;out vec3 vP;out vec3 vG;flat out float vW;
void main(){const int N=190;const float S=.16;ivec2 ij=ivec2(gl_InstanceID%N,gl_InstanceID/N)-N/2;vec2 cell=floor(uCam.xz/S)+vec2(ij);vec2 k=mod(cell,vec2(911.,877.));float a=h21(k+.5),b=h21(k*1.7+9.1);vec2 w=(cell+vec2(a,b))*S;vec2 d0=w-uCam.xz;float D=length(d0),R=float(N)*S*.5;gl_Position=vec4(2.,2.,2.,1.);vP=vec3(0.);vG=vec3(0.);vW=0.;if(D>R)return;
 int bl=gl_VertexID/9,vi=gl_VertexID%9;float c=h21(k+float(bl)*7.31+3.),e=h21(k*2.3+float(bl)*3.7);w+=(vec2(c,e)-.5)*S*1.5;vec2 u=(w-uCam.xz-uLR.xy)*uLR.z;if(max(abs(u.x-.5),abs(u.y-.5))>.49)return;vec4 m=texelFetch(uHgtT,ivec2(u*vec2(textureSize(uHgtT,0))),0);if(m.g<.3)return;{ivec2 q=ivec2(u*vec2(textureSize(uHgtT,0)));for(int i=0;i<4;i++)if(texelFetch(uHgtT,ivec2((u+vec2(i<2?.17:-.17,(i&1)==0?.17:-.17)*uLR.z)*vec2(textureSize(uHgtT,0))),0).g<.3)return;}bool wild=m.g<.8;float pn=texture(uNoi,w*.021).r;float H=wild?mix(.10,.52,c*c*.6+c*.4)*smoothstep(.30,.66,pn+c*.25):mix(.055,.155,c)*(.70+.75*pn);float fd0=texture(uNoi,w*.047+.31).g,fk=h21(k*3.1+5.7);bool fw=fk<(wild?.10:.030)*smoothstep(.50,.62,fd0)&&D<R*.9;if(fw)H=max(H,wild?.24:.12)*1.12;H*=smoothstep(R,R*.62,D);if(H<.02)return;
 int tr=vi/3,q=vi%3;float t,sd;if(tr==0){t=q==2?.55:0.;sd=q==1?1.:-1.;}else if(tr==1){t=q==0?0.:.55;sd=q==2?-1.:1.;}else{t=q==2?1.:.55;sd=q==0?-1.:q==1?1.:0.;}
 float an=e*6.283,ph=w.x*.35+w.y*.29;vec2 dir=vec2(cos(an),sin(an)),sidev=vec2(-dir.y,dir.x);float wid=(.0045+D*.00085)*(wild?1.25:1.)*(1.-t*.55);vec2 wd=uWind.xy*(.35+.65*sin(TIME*1.7+ph)*sin(TIME*.6+ph*.31))+vec2(sin(TIME*4.3+ph*5.),cos(TIME*3.7+ph*4.))*.16;vec2 bend=dir*(.25+.5*c)+wd*.55;vec3 P=vec3(w.x-uCam.x,m.b-.1-uCam.y,w.y-uCam.z);vec2 fd=w-uFt.xy;float fl=length(fd),pr=smoothstep(uFt.z,.08,fl);bend+=fd/max(fl,.02)*pr*2.2;H*=1.-.6*pr;P.xz+=bend*H*t*t+sidev*sd*wid;P.y+=H*t*(1.-.28*min(dot(bend,bend),1.6)*t);float kd=0.;if(fw&&bl==0){float hs=(wild?.030:.017)*(1.+D*.05)*(.8+.5*e);vec3 fc=normalize(vec3(P.x,0.,P.z)+1e-4),sx=vec3(fc.z,0.,-fc.x),uy=normalize(vec3(0.,1.,0.)-fc*.55);int k3=q==0?0:tr*2+q-1;vec2 o2=q==0?vec2(0.):vec2(cos(float(k3)*1.2566+e*6.),sin(float(k3)*1.2566+e*6.))*(q==1?1.:.92);P=vec3(w.x-uCam.x,m.b-.1-uCam.y,w.y-uCam.z)+vec3(bend.x*H*.9,H*(1.02-.2*min(dot(bend,bend),1.6)),bend.y*H*.9)+(sx*o2.x+uy*o2.y)*hs;t=q==0?0.:1.;kd=1.+floor(texture(uNoi,w*.013+.7).b*3.99+fk*9.);}
 vP=P;vG=vec3(t,c,wild?1.:0.);vW=e+kd*2.;gl_Position=uVP*vec4(P,1.);}`;
const FS_GRASS = HEAD + SKY + LIGHT + `uniform sampler2DArray uTex;in vec3 vP;in vec3 vG;flat in float vW;out vec4 o;
void main(){vec2 w=vP.xz+uCam.xz;float D=length(vP);vec3 V=-vP/D;vec4 n1=texture(uNoi,w*.019);vec3 a=textureLod(uTex,vec3(w*.25,${L.GRASS}.),3.).rgb;float g=dot(a,vec3(.35,.5,.15));a=mix(a,vec3(g),.14)*vec3(.84,.80,.56)*(.72+.5*n1.a);a=mix(a,a*vec3(1.45,1.2,.6),smoothstep(.72,1.,vW)*.8);a*=mix(.50,1.95,vG.x)*(.82+.4*vG.y);if(vW>1.5){int f=int(vW*.5)%4;vec3 fc=f==0?vec3(.80,.075,.045):f==1?vec3(.90,.62,.06):f==2?vec3(.82,.80,.76):vec3(.62,.16,.50);a=mix(vec3(.55,.36,.05),fc,smoothstep(.12,.34,vG.x))*(.75+.35*vG.y);}vec3 N=normalize(vec3((fract(vW)-.5)*.7,1.,(vG.y-.5)*.7));float nl=max(dot(N,uSun.xyz),0.);float sh=shadow(vP,vec3(0.,1.,0.));sh=min(sh,shadowDyn(vP,vec3(0.,1.,0.)));sh=mix(1.,sh,uSunC.w)*cloudSh(vP);float cn=canyon(vP,vec3(0.,1.,0.)),tr=pow(max(dot(-V,uSun.xyz),0.),4.)*.9*vG.x;vec3 c=a*(uSunC.rgb*sh*(nl+tr*vec3(1.,1.05,.4))+mix(uBot.rgb,uTop.rgb,.9)*cn*mix(.7,1.,vG.x)+lamps(vP,vec3(0.,1.,0.)));c*=1.-.25*uMisc.y;o=vec4(haze(c,vP),1.);}`;
const VS_FULL = HEAD + `out vec2 v;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);v=p*.5+.5;gl_Position=vec4(p,uClip.y,1.);}`;
const FS_SKY = HEAD + SKY + `uniform mat4 uIVP;uniform sampler2D uNoi;in vec2 v;out vec4 o;
float cl(vec2 p){float a=texture(uNoi,p*.05).r,b=texture(uNoi,p*.13+.3).g,c=texture(uNoi,p*.41+.7).r;return a*.62+b*.27+c*.14;}
float cd(vec2 p){vec2 q=texture(uNoi,p*.021+.17).rg-.5;p+=q*2.4;vec2 r=texture(uNoi,p*.23).gb-.5;float b1=abs(texture(uNoi,p*.31+.13).r-.5),b2=abs(texture(uNoi,p*.83+.4).g-.5);return cl(p+r*.34)+(.13-b1)*.26+(.13-b2)*.11+(texture(uNoi,p*2.1).r-.5)*.030;}
void main(){vec4 a=uIVP*vec4(v*2.-1.,1.,1.),b=uIVP*vec4(v*2.-1.,-1.,1.);vec3 d=normalize(a.xyz/a.w-b.xyz/b.w);vec3 c=skyBase(d);float s=dot(d,uSun.xyz);
 if(NIGHT>.02&&d.y>0.){vec3 q=d*170.;vec3 f=floor(q);float h=h21(f.xy+f.z*17.3);if(h>.9955){vec3 r=fract(q)-.5;c+=NIGHT*smoothstep(.3,.0,length(r))*(h-.9955)*260.*vec3(.8,.9,1.)*smoothstep(0.,.25,d.y)*(.6+.4*sin(TIME*3.+h*900.));}}
 vec3 sc=uSunC.rgb;if(NIGHT<.5){float lo=1.-smoothstep(.1,.42,uSun.y),di=smoothstep(.99985,.99994,s);c+=sc*(di*26.*(1.-lo)+pow(max(s,0.),900.)*mix(1.4,.0,lo));c+=lo*vec3(.62,.3,.07)*pow(max(s,0.),600.);c=mix(c,vec3(2.3,1.28,.42),di*lo);}else{c+=vec3(.95,.97,1.)*smoothstep(.99988,.99992,s)*(.9-.35*texture(uNoi,d.xy*9.).r)*1.5+vec3(.2,.26,.4)*pow(max(s,0.),260.)*.22;}
 // rainbow over wet streets once the sun is back
 if(NIGHT<.3&&uMisc.y>.12&&uZen.w<.25&&d.y>0.){float ra=acos(clamp(-s,-1.,1.))*57.3,w=uMisc.y*(1.-uZen.w*4.)*smoothstep(.72,.45,uSun.y)*smoothstep(0.,.12,d.y);float t=(ra-40.4)/2.2;vec3 rb=clamp(vec3(1.5-abs(t-1.05)*3.4,1.4-abs(t-.55)*3.4,1.4-abs(t-.08)*3.4),0.,1.);c+=rb*w*.22*(uSunC.r*.25)+vec3(.05)*w*smoothstep(40.6,37.,ra)*smoothstep(20.,38.,ra);}
 if(d.y>.02&&uGlow.w>.1){vec2 h=d.xz/(d.y+.16);h=vec2(h.x*.8+h.y*.6,h.y*.8-h.x*.6)+uWind.xy*TIME*.004;vec2 wq=texture(uNoi,h*.045).rg-.5;float ci=texture(uNoi,vec2(h.x*.055,h.y*.33)+wq*.32).r*.62+texture(uNoi,vec2(h.x*.16,h.y*.95)+wq*.5).g*.38;ci=smoothstep(.50,.86,ci)*smoothstep(.40,.62,texture(uNoi,h*.021+.6).b);c=mix(c,uSunC.rgb*.30*(1.+pow(max(s,0.),6.)*.8)+uTop.rgb*.55,ci*.46*smoothstep(.02,.35,d.y));}
 if(d.y>.012){vec2 p=d.xz/(d.y+.11)*3.1+uWind.xy*TIME*.012;float n=cd(p),cov=uGlow.w;float k=smoothstep(cov,cov+.15,n);if(k>0.){vec2 ld=normalize(uSun.xz+1e-4)*(.3+.5*(1.-uSun.y));float od=max(cd(p+ld*.22)-cov,0.)+max(cd(p+ld*.55)-cov,0.)*1.2+max(cl(p+ld*1.1)-cov,0.)*1.3;float li=exp(-od*3.6)*.92+.08;float th=smoothstep(cov+.03,cov+.32,n);float ev=smoothstep(.24,.03,uSun.y)*step(NIGHT,.5);vec3 lit=uSunC.rgb*mix(vec3(.40),vec3(.46,.38,.40),ev)*(1.+pow(max(s,0.),8.)*1.1)+uTop.rgb*mix(.62,.5,ev),dk=uTop.rgb*.50+uHor.rgb*.16;vec3 cc=mix(dk,lit,li*(1.-th*.38));cc+=uSunC.rgb*pow(max(s,0.),22.)*(1.-th)*.55;cc=mix(cc,c,exp(-d.y*7.)*.7);c=mix(c,cc,k*.93*smoothstep(.02,.24,d.y));}}
 float ang=atan(d.z,d.x);float tl=.0032+.0026*texture(uNoi,vec2(ang*5.,.3)).r+.0016*texture(uNoi,vec2(ang*31.,.6)).g;tl=max(tl-uCam.y*.00004,.0006);if(d.y<tl&&uClip.y>.5){vec3 g=mix(vec3(.05,.075,.035)*(uTop.rgb+uSunC.rgb*.35),fogCol(d),uFog.x>0.?.72:.5);c=mix(g,c,smoothstep(tl-.0006,tl,d.y));}
 o=vec4(c,1.);}`;
const VS_WATER = HEAD + `layout(location=0) in vec2 aP;uniform float uY;out vec3 vP;void main(){vP=vec3(aP.x,uY-uCam.y,aP.y);gl_Position=uVP*vec4(vP,1.);}`;
const FS_WATER = HEAD + SKY + LIGHT + `uniform sampler2D uRef;uniform sampler2D uWav;uniform mat4 uRVP;uniform float uHasR;uniform vec4 uBt[16];uniform int uNb;in vec3 vP;out vec4 o;
float wake(vec2 w,out vec2 nn){float f=0.;nn=vec2(0.);for(int i=0;i<uNb;i++){vec2 d=w-uBt[i].xy;if(dot(d,d)>8100.)continue;vec2 h=uBt[i].zw;float sp=length(h);vec2 r=h/sp;float al=-dot(d,r);if(al<-3.)continue;float ac=dot(d,vec2(-r.y,r.x)),a=abs(ac),ln=16.+sp*4.5,fd=1.-clamp(al/ln,0.,1.),am=al*.2+1.;float e=exp(-pow((a-am)/(.45+al*.035),2.))*smoothstep(0.,3.,al),k=exp(-pow(a/(.9+al*.045),2.))*exp(-max(al,0.)*.07)*smoothstep(-2.,1.,al);float q=min(sp*.32,1.)*fd;f+=(e*.55+k)*q;nn+=vec2(-r.y,r.x)*sign(ac)*e*q*.35;}return f;}
void main(){float D=length(vP);vec3 V=-vP/D;vec2 w=vP.xz+uCam.xz;float T=TIME;vec2 fw=uWind.xy;
 vec3 a=texture(uWav,w*.021+fw*T*.006).xyz-.5,b=texture(uWav,w.yx*.067+vec2(.013,-.02)*T).xyz-.5,c=texture(uWav,w*.19+vec2(-.05,.033)*T).xyz-.5,d=texture(uWav,w.yx*.0061+T*.0016).xyz-.5;
 float nr=1./(1.+D*.012);vec2 n=(a.xy*.42+b.xy*.36+c.xy*.5*nr)*(.5+d.z*.9)*.62;float nq=smoothstep(70.,6.,D);vec3 e1=texture(uWav,w*.47+vec2(.07,-.05)*T).xyz-.5,e2=texture(uWav,w.yx*1.21+vec2(-.09,.11)*T).xyz-.5;n+=(e1.xy*.34+e2.xy*.26)*nq*(.35+.9*smoothstep(-.2,.3,d.z));float calm=1./(1.+D*.0025);vec2 wn;float wk=wake(w,wn);n+=wn;vec3 N=normalize(vec3(n.x*calm,1.,n.y*calm));
 float nv=max(dot(N,V),.02);float F=.045+.955*pow(1.-nv,5.);F=min(F,.86);vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 rc=skyBase(R);
 if(uHasR>.5){vec3 q=vP;vec4 p=uRVP*vec4(q,1.);vec2 u=p.xy/p.w*.5+.5;u+=N.xz*vec2(.055,.13)*(.35+.65*clamp(D/60.,0.,1.));u=clamp(u,.002,.998);vec4 t=texture(uRef,u);rc=t.rgb;}
 float sh=shadow(vP,vec3(0.,1.,0.))*cloudSh(vP);float mur=texture(uNoi,w*.004+T*.0004).r;vec3 mud=mix(vec3(.25,.19,.108),vec3(.15,.148,.095),smoothstep(.25,.75,mur));mud*=.78+.44*texture(uNoi,w*.0012+T*.0001).g;
 vec3 body=mud*(uSunC.rgb*max(uSun.y,0.)*sh*.5+uTop.rgb*.62)+mud*lamps(vP,vec3(0.,1.,0.))*.4;body*=1.+(a.z+b.z)*.35;
 vec3 col=mix(body,rc,F);vec3 H=normalize(uSun.xyz+V);float sp=pow(max(dot(normalize(vec3(n.x*1.35,1.,n.y*1.35)),H),0.),520.);col+=min(uSunC.rgb*sp*sh*3.2,vec3(7.));
 float cr=smoothstep(.155,.24,a.z*.6+b.z*.5+c.z*.25*nr)*.06*nr;col+=cr*(uSunC.rgb*.25+uTop.rgb*.4);if(wk>.01){float q=wk*(.25+1.1*smoothstep(.35,.75,texture(uNoi,w*.33+T*.02).b*.6+texture(uNoi,w*.9-T*.03).g*.4));col=mix(col,vec3(.62,.58,.48)*(uSunC.rgb*max(uSun.y,.1)*.8+uTop.rgb),clamp(q*.75,0.,.72));}
 col=haze(col,vP);o=vec4(col,1.);}`;
const VS_FAR = HEAD + `layout(location=0) in vec2 aP;out vec3 vP;void main(){vP=vec3(aP.x,-.35-uCam.y,aP.y);gl_Position=uVP*vec4(vP,1.);}`;
const FS_FAR = HEAD + SKY + `uniform sampler2D uMap;uniform sampler2D uMask;in vec3 vP;out vec4 o;void main(){vec2 w=vP.xz+uCam.xz;vec2 u=(w-uW0.xy)*uW0.zw;ivec2 ti=ivec2(floor((w-uW0.xy)/128.));if(ti.x>=0&&ti.y>=0&&all(lessThan(ti,textureSize(uMask,0)))&&texelFetch(uMask,ti,0).r>.5)discard;vec4 t=texture(uMap,u);if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))t=vec4(.13,.2,.07,1.);if(t.a<.5)discard;vec3 c=t.rgb*(uSunC.rgb*max(uSun.y,0.)*.85+uTop.rgb*.8);c+=t.rgb*NIGHT*vec3(1.,.7,.4)*.05;o=vec4(haze(c,vP),1.);}`;
const VS_BB = HEAD + `layout(location=0) in vec2 aP;layout(location=5) in vec4 iA;layout(location=6) in vec4 iB;uniform vec4 uCut;uniform vec4 uSz[16];
#ifdef DEPTH
uniform mat4 uLVP;uniform vec3 uFace;
#endif
out vec2 vUV;out vec3 vP;flat out float vL;flat out float vS;out vec3 vR;
void main(){vec3 b=iA.xyz-uCam.xyz;float d=length(b.xz);int id=int(iB.x);vec4 z=uSz[id];
#ifdef DEPTH
 vec3 r=normalize(vec3(-uFace.z,0.,uFace.x));
#else
 vec3 r=normalize(vec3(-b.z,0.,b.x));
#endif
 float f=fract(iB.w*.0317)<.5?-1.:1.;vec3 p=b+(r*aP.x*z.x+vec3(0.,z.y+(aP.y*.5+.5)*(z.z-z.y),0.))*iB.y;vUV=vec2(aP.x*f*.5+.5,aP.y*.5+.5);vP=p;vL=iB.x;vS=iB.w;vR=r;
#ifdef DEPTH
 gl_Position=uLVP*vec4(p,1.);if(d<uCut.x)gl_Position=vec4(2.,2.,2.,1.);
#else
 gl_Position=uVP*vec4(p,1.);if(d<uCut.x||z.x<=0.)gl_Position=vec4(2.,2.,2.,1.);
#endif
}`;
const FS_BB = HEAD + SKY + LIGHT + `uniform sampler2DArray uImp;in vec2 vUV;in vec3 vP;flat in float vL;flat in float vS;in vec3 vR;layout(location=0) out vec4 o;
void main(){
#ifdef CLIP
 if(vP.y+uCam.y<uClip.x)discard;
#endif
 vec4 t=texture(uImp,vec3(vUV,vL));if(t.a<.34)discard;
#ifndef DEPTH
 float D=length(vP);vec3 V=-vP/D;vec2 q=vUV*2.-1.;vec3 N=normalize(vR*q.x*.8+vec3(0.,.55+q.y*.45,0.)+V*.55);float nl=dot(N,uSun.xyz);float sh=mix(1.,shadow(vP+uSun.xyz*2.5,vec3(0.)),uSunC.w)*cloudSh(vP);vec3 a=t.rgb/max(t.a,.2);a*=.60+.26*fract(vS*.137);float tr=pow(max(dot(-V,uSun.xyz),0.),4.)*.5+.06;a=leafy(a,vP.xz+uCam.xz);vec3 c=a*(uSunC.rgb*sh*(clamp((nl+.45)/1.45,0.,1.)*.76+tr*.55*vec3(.98,1.,.42))+mix(uBot.rgb,uTop.rgb,N.y*.5+.5)*.8+lamps(vP,N)*.6);o=vec4(haze(c,vP),1.);
#endif
}`;
const FS_IMP = `#version 300 es
precision highp float;precision highp sampler2DArray;uniform sampler2DArray uTex;in vec2 vUV;in vec3 vN;in vec4 vC;flat in uvec4 vD;out vec4 o;void main(){vec4 t=texture(uTex,vec3(vUV,float(vD.x)));if((vD.y&64u)!=0u&&t.a<.4)discard;o=vec4(t.rgb*vC.rgb*(.3+.7*vC.a),1.);}`;
const VS_IMP = `#version 300 es
precision highp float;precision highp int;layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aU;layout(location=3) in vec4 aC;layout(location=4) in uvec4 aD;uniform vec4 uBox;uniform float uS;out vec2 vUV;out vec3 vN;out vec4 vC;flat out uvec4 vD;void main(){vec3 p=aP.xyz*uS;vUV=aU/256.;vN=aN.xyz;vC=vec4(pow(aC.rgb,vec3(2.2)),aC.a);vD=aD;gl_Position=vec4(p.x/uBox.x,(p.y-uBox.y)/(uBox.z-uBox.y)*2.-1.,p.z/40.,1.);}`;
const VS_LMAP = HEAD + `layout(location=0) in vec2 aP;layout(location=5) in vec4 iA;layout(location=6) in vec4 iB;out vec2 v;flat out vec4 c;void main(){v=aP;float r=iB.z*1.25;vec2 p=(iA.xz-uCam.xz-uLR.xy+aP*r)*uLR.z*2.-1.;c=vec4(iB.w>.5?.55:1.);c.rgb=vec3(iA.w,iB.xy)*c.a;c.a=iB.w>.5?2.:5.5;gl_Position=vec4(p,0.,1.);}`;
const FS_LMAP = `#version 300 es
precision highp float;in vec2 v;flat in vec4 c;out vec4 o;void main(){float d=length(v);if(d>1.)discard;float f=1./(1.+d*d*c.a*2.2);float w=1.-d*d;o=vec4(c.rgb*f*w*w,1.);}`;
const VS_PUFF = HEAD + `layout(location=0) in vec2 aP;layout(location=5) in vec4 iA;layout(location=6) in vec4 iB;uniform vec3 uRt;uniform vec3 uUp;out vec2 v;flat out vec4 c;out vec3 vP;void main(){v=aP;c=iB;vP=iA.xyz-uCam.xyz+(uRt*aP.x+uUp*aP.y)*iA.w;gl_Position=uVP*vec4(vP,1.);}`;
const FS_PUFF = HEAD + SKY + `in vec2 v;flat in vec4 c;in vec3 vP;out vec4 o;void main(){float d=length(v);if(d>1.)discard;float n=.75+.25*sin(v.x*4.+c.w*31.)*cos(v.y*5.-c.w*17.);float a=pow(1.-d*d,1.5)*c.w*n;a*=smoothstep(.2,1.2,length(vP));vec3 l=uTop.rgb*.75+uBot.rgb*.2+uSunC.rgb*(.30+.12*v.y);vec3 k=haze(c.rgb*l,vP);o=vec4(k*a,a);}`;
const VS_GLOW = HEAD + `layout(location=0) in vec2 aP;layout(location=5) in vec4 iA;layout(location=6) in vec4 iB;uniform vec3 uRt;uniform vec3 uUp;out vec2 v;flat out vec3 c;out vec3 vP;void main(){v=aP;vec3 b=iA.xyz-uCam.xyz;float d=length(b);float s=iB.w<0.?-iB.w*(1.+d*.012):(.55+d*.008)*(iB.w>.5?0.:1.);vP=b+(uRt*aP.x+uUp*aP.y)*s;c=vec3(iA.w,iB.xy)*clamp(1.4-d*.0012,.12,1.);gl_Position=uVP*vec4(vP,1.);gl_Position.z-=.0004*gl_Position.w;}`;
const FS_GLOW = HEAD + SKY + `in vec2 v;flat in vec3 c;in vec3 vP;out vec4 o;void main(){float d=length(v);if(d>1.)discard;float g=exp(-d*d*9.)*.9+exp(-d*d*60.)*2.4;float f=exp(-length(vP)*uFog.x*.8);o=vec4(c*g*(1.-d)*f*uFog.z*.75,0.);}`;
// post
const FS_DOWN = HEAD + `uniform sampler2D uA;uniform vec4 uP;in vec2 v;out vec4 o;void main(){vec2 e=uP.xy;vec3 a=texture(uA,v+e*vec2(-1.,-1.)).rgb,b=texture(uA,v+e*vec2(1.,-1.)).rgb,c=texture(uA,v+e*vec2(-1.,1.)).rgb,d=texture(uA,v+e).rgb,m=texture(uA,v).rgb;vec3 s=(a+b+c+d)*.2+m*.2;if(uP.z>0.){float l=max(max(s.r,s.g),s.b);s*=smoothstep(uP.z,uP.z*2.6,l);s=min(s,vec3(9.));}o=vec4(s,1.);}`;
const FS_UP = HEAD + `uniform sampler2D uA;uniform vec4 uP;in vec2 v;out vec4 o;void main(){vec2 e=uP.xy;vec3 s=texture(uA,v).rgb*4.;s+=(texture(uA,v+vec2(e.x,0.)).rgb+texture(uA,v-vec2(e.x,0.)).rgb+texture(uA,v+vec2(0.,e.y)).rgb+texture(uA,v-vec2(0.,e.y)).rgb)*2.;s+=texture(uA,v+e).rgb+texture(uA,v-e).rgb+texture(uA,v+vec2(e.x,-e.y)).rgb+texture(uA,v+vec2(-e.x,e.y)).rgb;o=vec4(s/16.*uP.z,1.);}`;
// how bright the view is on the whole: the eye opens up in a shady lane and narrows in the glare
const FS_EYE = HEAD + `uniform sampler2D uA;uniform vec4 uP;in vec2 v;out vec4 o;void main(){float s=0.,n=0.;for(int y=0;y<9;y++)for(int x=0;x<16;x++){vec2 u=(vec2(x,y)+.5)/vec2(16.,9.);vec2 q=u-vec2(.5,.45);float w=exp(-dot(q,q)*3.5);s+=log(max(dot(textureLod(uA,u,0.).rgb,vec3(.3,.59,.11))*uMisc.x,.004))*w;n+=w;}float a=exp(s/n);float k=clamp(pow(.30/a,.60),.90,2.6);o=vec4(vec3(mix(1.,k,uP.z)),uP.x);}`;
const FS_AO = HEAD + `uniform sampler2D uZ;uniform sampler2D uA;uniform vec4 uP;uniform vec4 uPj;in vec2 v;out vec4 o;float lz(vec2 u){float z=textureLod(uZ,u,0.).r*2.-1.;return uPj.w/(z+uPj.z);}
vec3 vp(vec2 u){float z=lz(u);return vec3((u*2.-1.)*uPj.xy*z,z);}
void main(){vec3 p=vp(v);if(p.z>150.){
#ifdef HQ
 o=vec4(0.,0.,0.,1.);
#else
 o=vec4(1.);
#endif
 return;}vec2 e=uP.xy;vec3 r=vp(v+vec2(e.x,0.)),l=vp(v-vec2(e.x,0.)),t=vp(v+vec2(0.,e.y)),b=vp(v-vec2(0.,e.y));vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(b.z-p.z)?t-p:p-b;vec3 n=normalize(cross(dx,dy));if(dot(n,p)>0.)n=-n;
 float a=fract(52.9829189*fract(dot(gl_FragCoord.xy+SEED,vec2(.06711056,.00583715))))*6.2832;float R=min(clamp(.9+p.z*.012,.9,2.2),.06+p.z*.30);float rs=R/p.z/uPj.y*.5;rs=min(rs,.16);float oc=0.;
#ifdef HQ
 const int NS=10;
#else
 const int NS=10;
#endif
 for(int i=0;i<NS;i++){float k=(float(i)+.5)/float(NS);float th=a+float(i)*2.39996;vec2 u=v+vec2(cos(th)*uP.w,sin(th))*rs*sqrt(k);vec3 q=vp(u)-p;float d2=dot(q,q);oc+=max(0.,dot(n,q)-.02-p.z*.0012)/(d2+.06)*step(d2,R*R*2.2);}
 float A=1.-clamp(oc*2.1/float(NS)*R*.62,0.,.8);A=mix(A,1.,smoothstep(70.,150.,p.z));
#ifdef HQ
 vec3 gi=vec3(0.);float G=3.2+p.z*.05,gs=min(G/p.z/uPj.y*.5,.34),j=fract(a*3.7);for(int i=0;i<8;i++){float k=(float(i)+j)/8.,th=a*1.7+float(i)*2.39996;vec2 u=v+vec2(cos(th)*uP.w,sin(th))*gs*(k*.95+.05);if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))continue;vec3 q=vp(u)-p;float d2=dot(q,q),d=sqrt(d2)+1e-4;float w=max(dot(n,q)/d-.06,0.)*smoothstep(G*G*1.6,0.,d2);if(w>0.)gi+=min(textureLod(uA,u,0.).rgb,vec3(4.))*w;}
 gi*=smoothstep(150.,90.,p.z)*.25;o=vec4(gi,A);
#else
 o=vec4(A,p.z/200.,0.,1.);
#endif
}`;
const FS_AOB = HEAD + `uniform sampler2D uA;uniform vec4 uP;in vec2 v;out vec4 o;
#ifdef HQ
uniform sampler2D uZ;uniform vec4 uPj;float lz(vec2 u){return uPj.w/(textureLod(uZ,u,0.).r*2.-1.+uPj.z);}
void main(){float c=lz(v),w=0.;vec4 s=vec4(0.);for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 u=v+vec2(x,y)*uP.xy*1.25;float k=exp(-abs(lz(u)-c)/(c*.025+.05))+1e-4;s+=textureLod(uA,u,0.)*k;w+=k;}o=s/w;}
#else
void main(){vec2 c=texture(uA,v).rg;float s=0.,w=0.;for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec2 q=texture(uA,v+(vec2(x,y)-.5)*uP.xy).rg;float k=exp(-abs(q.g-c.g)*220./(c.g*20.+.25));s+=q.r*k;w+=k;}o=vec4(s/w,c.g,0.,1.);}
#endif
`;
// wet roads mirror what is on the screen, the sun throws shafts between houses and trees
const FS_FX = HEAD + SKY + `uniform sampler2D uVo;uniform sampler2D uA;uniform sampler2D uZ;uniform sampler2D uAO;uniform sampler2D uNoi;uniform vec4 uP;uniform vec4 uPj;uniform vec4 uSs;uniform mat3 uVw;in vec2 v;out vec4 o;
float ign(vec2 p){p+=SEED;return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float lz(vec2 u){return uPj.w/(textureLod(uZ,u,0.).r*2.-1.+uPj.z);}
vec3 wp(vec2 u,float z){return uVw*vec3((u*2.-1.)*uPj.xy*z,z);}
void main(){vec3 c=textureLod(uA,v,0.).rgb;float dz=textureLod(uZ,v,0.).r,z=uPj.w/(dz*2.-1.+uPj.z),a=1.;if(dz<1.){vec4 g=textureLod(uAO,v,0.);a=g.a;float mc=max(c.r,max(c.g,c.b));vec3 al=min(c/(dot(uTop.rgb+uBot.rgb,vec3(.18))+uFog.z*.22+.02),vec3(.55));vec3 ta=mix(vec3(a),vec3(1.),.10);ta=mix(ta,1.-(1.-ta)*(1.-.55*c/max(mc,1e-3)),.6);c=c*ta+al*g.rgb*smoothstep(1.4,.15,mc);}
 if(uMisc.y>.02&&dz<1.&&z<130.){vec3 p=wp(v,z);float y=p.y+uCam.y;if(y>-.3&&y<.36&&inRm(p)<.5){vec3 q1=wp(v+vec2(uP.x,0.),lz(v+vec2(uP.x,0.))),q0=wp(v-vec2(uP.x,0.),lz(v-vec2(uP.x,0.))),q3=wp(v+vec2(0.,uP.y),lz(v+vec2(0.,uP.y))),q2=wp(v-vec2(0.,uP.y),lz(v-vec2(0.,uP.y)));vec3 ax=abs(q1.y-p.y)<abs(q0.y-p.y)?q1-p:p-q0,ay=abs(q3.y-p.y)<abs(q2.y-p.y)?q3-p:p-q2;vec3 n=normalize(cross(ax,ay));if(abs(n.y)>.86){vec2 w=p.xz+uCam.xz;float pd=smoothstep(.50,.60,textureLod(uNoi,w*.031,0.).g*.6+textureLod(uNoi,w*.0083,0.).b*.4),j=ign(gl_FragCoord.xy);vec3 V=normalize(p);vec4 nn=textureLod(uNoi,w*.9,0.);vec3 N=normalize(vec3((nn.r-.5)*mix(.05,.012,pd),1.,(nn.g-.5)*mix(.05,.012,pd)));vec3 R=reflect(V,N);R.y=max(R.y,.01);float F=.03+.97*pow(1.-max(dot(-V,N),0.),5.);float st=.22+z*.006,t=st*(.4+j*.6);vec2 hu=vec2(-1.);float ht=0.;for(int i=0;i<34;i++){vec3 q=p+R*t;vec4 k=uVP*vec4(q,1.);if(k.w<.1)break;vec2 u=k.xy/k.w*.5+.5;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))break;float d=k.w-lz(u);if(d>0.&&d<st*1.6+.25){float lo=t-st,hi=t;for(int e=0;e<5;e++){float md=(lo+hi)*.5;vec4 g=uVP*vec4(p+R*md,1.);vec2 gu=g.xy/g.w*.5+.5;if(g.w>lz(gu)){hi=md;u=gu;}else lo=md;}hu=u;ht=hi;break;}st*=1.13;t+=st;}
   if(hu.x>=0.){float ed=smoothstep(0.,.07,hu.x)*smoothstep(1.,.93,hu.x)*smoothstep(1.,.90,hu.y);float bl=mix(.020,.004,pd)*min(ht*.12,1.)+.0006;vec3 h=vec3(0.);for(int i=0;i<5;i++){float f=(float(i)-2.+j-.5)*bl;h+=min(textureLod(uA,hu+vec2(f*.18,f),0.).rgb,vec3(5.));}h*=.2;float k=uMisc.y*mix(.42*F+.075,F*.85+.16,pd)*ed*smoothstep(130.,80.,z)*(1.-.95*smoothstep(1.0,1.07,c.g/max(c.r,1e-3))*smoothstep(1.12,1.4,c.g/max(c.b,1e-3)));c=c*(1.-min(k,.8)*.8)+h*k;}}}}
 if(uSs.w>.002){vec2 d=(uSs.xy-v);float l=length(d*vec2(uSs.z,1.));d*=min(1.,.75/max(l,.001));float s=0.,j=ign(gl_FragCoord.xy+5.),w=1.,sw=0.;for(int i=0;i<22;i++){vec2 u=v+d*(float(i)+j)/22.;if(all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.))))s+=step(.999999,textureLod(uZ,u,0.).r)*w;sw+=w;w*=.955;}s/=sw;c+=uSs.w*s*s*exp(-l*1.9)*(uSunC.rgb+uGlow.rgb*.4)*smoothstep(4.,60.,z);}
 {vec4 m=textureLod(uVo,v,0.);c=c*m.a+m.rgb;}
 o=vec4(c,1.);}`;
// many frames folded into one: grain and stair steps go, detail stays. Points are followed back to where they were on the last picture
const CARBOX = `
uniform vec4 uBx;uniform vec4 uBh;uniform vec4 uBv;uniform vec4 uBr;
// the car we drive moves with the camera: is this point on it, does this line of sight run through it
vec3 bl(vec3 p){return vec3(p.x*uBx.w-p.z*uBh.w,p.y,p.x*uBh.w+p.z*uBx.w);}
vec3 was(vec3 p){vec3 q=bl(p-uBx.xyz);return uBv.xyz+vec3(q.x*uBr.x+q.z*uBr.y,q.y,q.z*uBr.x-q.x*uBr.y);}
bool onCar(vec3 p){return uBv.w>.5&&all(lessThan(abs(bl(p-uBx.xyz)),uBh.xyz));}
bool thru(vec3 p,vec3 o){if(uBv.w<.5)return false;vec3 a=bl(o-uBx.xyz),d=bl(p-uBx.xyz)-a;d+=vec3(lessThan(abs(d),vec3(1e-5)))*1e-5;vec3 x=(-uBh.xyz-a)/d,y=(uBh.xyz-a)/d,lo=min(x,y),hi=max(x,y);float t0=max(lo.x,max(lo.y,lo.z)),t1=min(hi.x,min(hi.y,hi.z));return t0<t1&&t1>0.&&t0<.995;}
`;
const FS_TAA = HEAD + CARBOX + `uniform sampler2D uA;uniform sampler2D uHi;uniform sampler2D uZ;uniform vec4 uP;uniform vec4 uPj;uniform mat3 uVw;uniform mat4 uPV;uniform vec4 uMv;in vec2 v;out vec4 o;
vec3 tw(vec3 c){return c/(1.+max(c.r,max(c.g,c.b))*uMisc.x);}vec3 ti(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b))*uMisc.x,.002);}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),(c.r-c.b)*.5,c.g*.5-(c.r+c.b)*.25);}vec3 cy(vec3 y){float t=y.x-y.z;return vec3(t+y.y,y.x+y.z,t-y.y);}
vec3 hist(vec2 u){vec2 s=uP.zw,p=u*s,c=floor(p-.5)+.5,f=p-c,f2=f*f,f3=f2*f;vec2 w0=-.5*f3+f2-.5*f,w1=1.5*f3-2.5*f2+1.,w2=-1.5*f3+2.*f2+.5*f,w3=.5*f3-.5*f2,w=w1+w2;vec2 m=(c+w2/w)*uP.xy,a=(c-1.)*uP.xy,b=(c+2.)*uP.xy;
 vec4 r=vec4(textureLod(uHi,m,0.).rgb,1.)*w.x*w.y+vec4(textureLod(uHi,vec2(m.x,a.y),0.).rgb,1.)*w.x*w0.y+vec4(textureLod(uHi,vec2(a.x,m.y),0.).rgb,1.)*w0.x*w.y+vec4(textureLod(uHi,vec2(b.x,m.y),0.).rgb,1.)*w3.x*w.y+vec4(textureLod(uHi,vec2(m.x,b.y),0.).rgb,1.)*w.x*w3.y;return max(r.rgb/r.a,vec3(0.));}
void main(){vec3 c=textureLod(uA,v,0.).rgb;if(uMv.w<.5){o=vec4(c,1.);return;}vec3 m=vec3(0.),q2=vec3(0.),cc=vec3(0.);float zn=1.,ws=0.;ivec2 ip=ivec2(gl_FragCoord.xy),mx=ivec2(uP.zw)-1;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 i=clamp(ip+ivec2(x,y),ivec2(0),mx);vec3 s=yc(tw(texelFetch(uA,i,0).rgb));m+=s;q2+=s*s;vec2 d=vec2(x,y)-uPj.xy*0.;float w=exp(-dot(d,d)*2.3);cc+=s*w;ws+=w;zn=min(zn,texelFetch(uZ,i,0).r);}
 m/=9.;vec3 sd=sqrt(max(q2/9.-m*m,0.));cc/=ws;float z=uPj.w/(zn*2.-1.+uPj.z);z=min(z,4000.);
 vec3 p0=uVw*vec3((v*2.-1.)*uPj.xy*z,z);bool car=onCar(p0);vec3 p=car?was(p0):p0+uMv.xyz;vec4 h=uPV*vec4(p,1.);vec2 u=h.xy/h.w*.5+.5;float sp=length((u-v)*uP.zw);
 vec3 lo=m-sd*1.35-.0015,hi=m+sd*1.35+.0015;bool bad=h.w<.05||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)));if(!car&&thru(p,vec3(0.)))bad=true;
 vec3 a=bad?cc:yc(tw(hist(u)));float da=length(max(max(lo-a,a-hi),0.));
 if(uBv.w<.5&&z<14.&&sp>.6){vec3 b=yc(tw(textureLod(uHi,v,0.).rgb));float db=length(max(max(lo-b,b-hi),0.));if(db+.004<da){a=b;da=db;bad=false;}}
 vec3 k=clamp(a,lo,hi);float al=bad?1.:mix(.055,.22,clamp(da*9.,0.,1.));al=max(al,min(sp*.004,.12));al=min(1.,al);
 o=vec4(ti(cy(mix(k,cc,al))),1.);}`;
const FS_POST = HEAD + `
#ifdef HQ
` + CARBOX + `
#endif
uniform sampler2D uA;uniform sampler2D uB;uniform sampler2D uAO;uniform vec4 uP;uniform vec4 uGr;in vec2 v;out vec4 o;
#ifdef HQ
uniform sampler2D uZ;uniform vec4 uPj;uniform mat3 uVw;uniform mat4 uPV;uniform vec4 uMv;uniform sampler2D uHi;
#endif
float wetView(vec2 v){float wr=uZen.w;if(uHor.w>.5){
#ifdef HQ
  wr*=smoothstep(1.55,2.05,uPj.w/(textureLod(uZ,v,0.).r*2.-1.+uPj.z));
#else
  wr*=.2;
#endif
 }return wr;}
vec3 tone(vec3 x){x*=.62;vec3 a=x*(2.51*x+.03),b=x*(2.43*x+.59)+.14;return clamp(a/b,0.,1.);}
vec3 enc(vec3 c){return mix(1.055*pow(c,vec3(1./2.4))-.055,c*12.92,step(c,vec3(.0031308)));}
float lm(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 px(vec2 u){vec3 c=textureLod(uA,u,0.).rgb;return c;}
void main(){vec3 c;vec2 vv=v;
#ifdef HQ

 if(wetView(v)>.05){float as=uMisc.z/uMisc.w;for(int i=0;i<2;i++){vec2 g=vec2(v.x*as,v.y)*(i==0?5.5:12.);vec2 id=floor(g);float h=h21(id+float(i)*31.7),pr=2.6+h*5.,ph=TIME/pr+h*7.,k=floor(ph);ph=fract(ph);float h2=h21(id+k*3.7+float(i)*9.1),h3=h21(id*1.3+k*1.9);if(h2>.45+.25*uZen.w)continue;vec2 c0=vec2(.3+.4*h3,.35+.4*fract(h2*37.));c0.y-=i==0?ph*ph*.25*step(.5,h3):0.;vec2 q=fract(g)-c0;q.y*=.86;float R=(i==0?.12:.10)*(.45+.9*fract(h2*91.))*smoothstep(1.,.75,ph)*smoothstep(0.,.03,ph);float l=length(q);if(l<R){float e=l/R;vv+=-q*vec2(1./as,1.)*(.55+.9*e*e)*smoothstep(1.,.86,e)*(i==0?.42:.26);}}vv=clamp(vv,.002,.998);}
#endif
#ifdef FXAA
 vec2 e=uP.xy;vec3 m=px(v);vec3 nw=px(v+e*vec2(-.5,-.5)),ne=px(v+e*vec2(.5,-.5)),sw=px(v+e*vec2(-.5,.5)),se=px(v+e*vec2(.5,.5));float k=uMisc.x;float lM=lm(tone(m*k)),a=lm(tone(nw*k)),b=lm(tone(ne*k)),g=lm(tone(sw*k)),d=lm(tone(se*k));float mn=min(lM,min(min(a,b),min(g,d))),mx=max(lM,max(max(a,b),max(g,d)));vec2 dr=vec2(-((a+b)-(g+d)),(a+g)-(b+d));float rd=max((a+b+g+d)*.03125,.0078);float im=1./(min(abs(dr.x),abs(dr.y))+rd);dr=clamp(dr*im,-8.,8.)*e;vec3 A=.5*(px(v+dr*(1./3.-.5))+px(v+dr*(2./3.-.5)));vec3 B=A*.5+.25*(px(v-dr*.5)+px(v+dr*.5));float lB=lm(tone(B*k));c=(lB<mn||lB>mx)?A:B;
#else
 c=px(vv);
#endif
 vec3 sn=c;{vec2 e=uP.xy;vec3 a=px(vv+vec2(e.x,0.)),b=px(vv-vec2(e.x,0.)),d=px(vv+vec2(0.,e.y)),f=px(vv-vec2(0.,e.y));vec3 mn=min(c,min(min(a,b),min(d,f))),mx=max(c,max(max(a,b),max(d,f)));vec3 am=sqrt(clamp(min(mn,1./uMisc.x-min(mx,1./uMisc.x))/max(mx,vec3(1e-4)),0.,1.));
#ifdef HQ
 vec3 w=-am*.165;
#else
 vec3 w=-am*.11;
#endif
 sn=max((c+(a+b+d+f)*w)/(1.+4.*w),vec3(0.));}c=sn;
#ifdef HQ
 // lens: what stands right against it, and what lies far off, falls a little out of focus
 {float z=min(uPj.w/(textureLod(uZ,v,0.).r*2.-1.+uPj.z),4000.),fr=smoothstep(110.,700.,z)*1.7,ne=uHor.w>.5?0.:smoothstep(1.25,.45,z)*11.,r=max(fr,ne)*uP.w;if(r>.25){float n=1.;vec3 s=c;for(int i=0;i<12;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.6)/12.);vec2 u=v+vec2(cos(a),sin(a))*q*r*uP.xy;float zz=uPj.w/(textureLod(uZ,u,0.).r*2.-1.+uPj.z);float g=ne>fr?1.:step(80.,zz);s+=min(px(u),vec3(6.))*g;n+=g;}c=s/n;}}
 if(uMv.w>.001){float z=uPj.w/(textureLod(uZ,v,0.).r*2.-1.+uPj.z);z=min(z,2000.);bool bx=uBv.w>.5;vec3 p0=uVw*vec3((v*2.-1.)*uPj.xy*z,z);float k=bx?(onCar(p0)?0.:smoothstep(.6,2.2,z)):smoothstep(7.5,16.,z);if(k>0.){vec3 p=p0+uMv.xyz;vec4 q=uPV*vec4(p,1.);if(q.w>.1){vec2 d=(v-(q.xy/q.w*.5+.5))*uMv.w*k;float l=length(d);d*=min(1.,(bx?.055:.035)/max(l,1e-5));if(l>.0012){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),n=1.;for(int i=1;i<9;i++){vec2 u=v-d*(float(i)-1.+j)/8.;float zz=uPj.w/(textureLod(uZ,u,0.).r*2.-1.+uPj.z);float g=bx?(onCar(uVw*vec3((u*2.-1.)*uPj.xy*zz,zz))?0.:1.):step(7.5,zz);c+=px(u)*g;n+=g;}c/=n;}}}}
#endif
 if(uP.z>.5){float a=texture(uAO,v).r;c*=mix(vec3(a),vec3(1.),.12+.0*a);}
 float wr=wetView(v);if(wr>.01){float r=0.,as=uMisc.z/uMisc.w;for(int i=0;i<3;i++){float s=float(i),sc=24.+s*17.;vec2 q=vec2((v.x-.5)*as+(v.y-.5)*(.05+.03*s),v.y)*sc;float col=floor(q.x),h=h21(vec2(col,s*7.+3.));q.y=q.y*.11+TIME*(2.5+h*1.1+s*.2)+h*17.;float hy=h21(vec2(floor(q.y),col+s*91.));float x=fract(q.x)-.5-(hy-.5)*.7,y=fract(q.y);r+=step(.42,hy)*smoothstep(.035+.015*s,0.,abs(x))*smoothstep(0.,.25,y)*smoothstep(.62,.3,y)*(.34-.07*s);}c=mix(c,uHor.rgb*.75+.035+c*.35,clamp(r*wr,0.,.7));}
 c+=texture(uB,v).rgb*uGr.x;c*=uMisc.x;
#ifdef HQ
 c*=texelFetch(uHi,ivec2(0),0).r;
#endif
 c=tone(c);float l=lm(c);{float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),st=(mx-mn)/max(mx,.02);c=max(mix(vec3(l),c,uGr.y+.30*(1.-st)*smoothstep(.04,.22,st)),0.);}c=mix(c,c*uGr.w*vec3(1.02,1.,.97)+vec3(0.),1.);c=mix(c,c*c*(3.-2.*c),.34);c=mix(c*vec3(.985,.995,1.005),c*vec3(1.015,1.,.955),smoothstep(.08,.65,l));vec2 q=v-.5;c*=1.-dot(q,q)*uGr.z;c=enc(c);c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;o=vec4(c,1.);}`;
// mist that hangs in the street: walked through step by step, lit by the sun where no house stands in its way, and by the lamps at night
const FS_VOL = HEAD + SKY + LIGHT + `uniform sampler2D uZ;uniform vec4 uPj;uniform mat3 uVw;uniform vec4 uMs;in vec2 v;out vec4 o;
void main(){float z=uPj.w/(textureLod(uZ,v,0.).r*2.-1.+uPj.z);vec3 d=uVw*vec3((v*2.-1.)*uPj.xy,1.);float l=length(d);d/=l;float far=min(z*l,uMs.w),j=ign(gl_FragCoord.xy),T=1.,ct=dot(d,uSun.xyz);vec3 S=vec3(0.);
 float ph=.55+.85*pow(max(ct*.5+.5,0.),3.)+2.6*pow(max(ct,0.),14.);vec3 am=uTop.rgb*.52+uHor.rgb*.22;float a=0.;
 for(int i=0;i<13;i++){float f=(float(i)+1.)/13.,b=far*f*sqrt(f),t=mix(a,b,j),dt=b-a;a=b;vec3 p=d*t;float y=p.y+uCam.y;vec2 w=p.xz+uCam.xz+uWind.xy*TIME*.55;
  float n=textureLod(uNoi,w*.0052+y*.013,0.).r*.62+textureLod(uNoi,w*.021-y*.031,0.).g*.38;float e=uMs.x*exp(-max(y,0.)*uMs.y)*max(.12,n*2.6-.42)*(.30+.70*smoothstep(3.,34.,t));
  e*=1.-.92*inRm(p);if(e<1e-6)continue;vec3 li=am+uSunC.rgb*shadow(p,vec3(0.))*ph*uMs.z;
  vec2 u=lampUV(p);if(uFog.z>.001&&max(abs(u.x-.5),abs(u.y-.5))<.49)li+=textureLod(uLampT,u,0.).rgb*uFog.z*exp(-abs(y-3.6)*.24)*.62;
  float q=exp(-e*dt);S+=T*li*(1.-q);T*=q;}
 o=vec4(S,T);}`;
const FS_VOLB = HEAD + `uniform sampler2D uA;uniform sampler2D uZ;uniform vec4 uP;uniform vec4 uPj;in vec2 v;out vec4 o;float lz(vec2 u){return uPj.w/(textureLod(uZ,u,0.).r*2.-1.+uPj.z);}
void main(){float c=lz(v),w=0.;vec4 s=vec4(0.);for(int y=-2;y<=1;y++)for(int x=-2;x<=1;x++){vec2 u=v+(vec2(x,y)+.5)*uP.xy;float k=exp(-abs(lz(u)-c)/(c*.05+.3))+1e-4;s+=textureLod(uA,u,0.)*k;w+=k;}o=s/w;}`;
export const SRC = {
  FS_VOL,
  FS_VOLB,
  VS_WORLD,
  FS_WORLD,
  VS_MAN,
  FS_MAN,
  FS_MAND,
  VS_SPOT,
  FS_SPOT,
  FS_GLASS,
  VS_COL,
  FS_COL,
  FS_DEPTH,
  FS_HEIGHT,
  VS_GRASS,
  FS_GRASS,
  VS_FULL,
  FS_SKY,
  VS_WATER,
  FS_WATER,
  VS_FAR,
  FS_FAR,
  VS_BB,
  FS_BB,
  VS_IMP,
  FS_IMP,
  VS_LMAP,
  FS_LMAP,
  VS_GLOW,
  FS_GLOW,
  VS_PUFF,
  FS_PUFF,
  FS_DOWN,
  FS_UP,
  FS_EYE,
  FS_AO,
  FS_AOB,
  VS_SCR,
  FS_SCR,
  FS_FX,
  FS_TAA,
  FS_POST
};
