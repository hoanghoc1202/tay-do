// How light behaves on skin, hair, cloth and eyes. Shared by the studio preview and the game.
export const PEOPLE = `
float ggx(float nh,float r){float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
float vis(float nl,float nv,float r){float k=(r+1.)*(r+1.)*.125;return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k)+1e-4);}
// kind: 1 hair, 8 skin, 32 cloth, 128 eye, 0 leather, plastic. gl = extra shine 0..1, T = strand direction
vec3 person(int kind,vec3 alb,vec3 N,vec3 V,vec3 L,vec3 Lc,float sh,vec3 up,vec3 dn,vec3 env,float ao,float gl,vec3 T,float thin){
 float nl=dot(N,L),nv=max(dot(N,V),.03);vec3 H=normalize(L+V);float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);vec3 am=mix(dn,up,N.y*.5+.5);float fr=pow(1.-nv,5.);
 if(kind==8){vec3 w=vec3(.24,.13,.10);vec3 d=clamp((vec3(nl)+w)/(1.+w),0.,1.);d*=d*(1.-w)+w;vec3 s3=vec3(mix(sh,sqrt(max(sh,0.)),.5),sh,sh);vec3 aoc=vec3(pow(max(ao,0.),.8),ao,ao);
  float r=mix(.52,.36,gl),F=.028+.5*pow(1.-vh,5.);float sp=(ggx(nh,r)*.75+ggx(nh,.72)*.35)*vis(max(nl,0.),nv,r)*F*max(nl,0.)*3.14159;
  vec3 c=alb*(Lc*d*s3+am*aoc);c+=Lc*sp*sh*ao*(.7+.7*gl);c+=env*(.02+.22*fr)*ao*ao*(.5+gl*.7);c+=alb*vec3(1.,.22,.1)*Lc*thin*pow(max(dot(-L,normalize(V+N*.3)),0.),1.6)*(.08+.22*sh);return c;}
 if(kind==1){vec3 t=normalize(T);float tl=dot(t,L),tv=dot(t,V),sl=sqrt(max(1.-tl*tl,0.));float w=clamp((nl+.3)/1.3,0.,1.);float th=dot(t,H);float s1=th+.09,s2=th-.13;s1=sqrt(max(1.-s1*s1,0.));s2=sqrt(max(1.-s2*s2,0.));float k=smoothstep(-1.,.0,th);
  vec3 c=alb*(Lc*w*mix(sl,1.,.35)*sh+am*ao);c+=Lc*sh*w*ao*k*(pow(s1,110.)*.075*vec3(1.,.97,.95)+pow(s2,26.)*.05*(alb*6.+.35)*gl);vec3 hb=normalize(vec3(0.,1.,0.)+V);float ta=dot(t,hb)+.05;c+=up*pow(sqrt(max(1.-ta*ta,0.)),30.)*.085*ao*clamp(N.y*.6+.6,0.,1.);return c;}
 if(kind==32){float d=clamp((nl+.12)/1.12,0.,1.);vec3 c=alb*(Lc*d*sh+am*ao);c+=(alb*.7+.02)*(up*.55+Lc*sh*max(nl+.3,0.)*.35)*pow(1.-nv,3.5)*ao;c+=Lc*sh*max(nl,0.)*ggx(nh,.78)*.012*(1.+gl*4.);return c;}
 if(kind==128){float d=clamp((nl+.25)/1.25,0.,1.);vec3 c=alb*(Lc*d*sh*.85+am*ao);vec3 Lf=normalize(V+vec3(-.28*V.z,.62,.28*V.x));c+=Lc*sh*pow(nh,900.)*4.+(up*.9+Lc*.35)*smoothstep(.9945,.9975,dot(N,normalize(V+Lf)));c+=up*.35*fr*ao;return c;}
 float r=mix(.6,.3,gl);vec3 c=alb*(Lc*max(nl,0.)*sh+am*ao)+Lc*sh*ggx(nh,r)*vis(max(nl,0.),nv,r)*(.04+.6*pow(1.-vh,5.))*max(nl,0.)*3.1+env*(.03+.4*fr)*ao*(.3+gl);return c;}
`;
