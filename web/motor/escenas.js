// Escenas de K3rn. Cada una es un pedazo de GLSL:
//  - tipo "modelo": define mapa(p), una figura 3D (distancia con signo); preparar() corre una vez por celda.
//  - tipo "campo":  define campo(uv, cel), un dibujo a pantalla completa.
// uTg es el angulo de giro y vuelve a 0 en TAU: usarlo solo con multiplos enteros, asi nunca se nota el corte.
(function (g) {
const M = (nombre, glsl, lim = [.72, .46], paso = .9) => ({ tipo: 'modelo', nombre, glsl, lim, paso });
const C = (nombre, glsl) => ({ tipo: 'campo', nombre, glsl });
const GIRO = 'mat2 GR; void preparar(){ GR=rot(uTg); }\n';

// Una mano vista de dorso. dedos: cuales van estirados (indice, medio, anular, menique); abre: separacion entre los estirados.
const MANO = (dedos, abre = 0) => `
mat2 GR,G2; void preparar(){ GR=rot(.85*sin(uTg)); G2=rot(.07*sin(uTg*2.)); }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
float mapa(vec3 p){ p.xz*=GR; p.xy*=G2; p.y-=.08;
  float d=caja(p-vec3(.0,-.42,.02),vec3(.33,.30,.06))-.14; d=smin(d,cap(p,vec3(.02,-.80,.02),vec3(.02,-1.30,.02),.29),.18);
  ${dedos.map((si, i) => { const x = -.36 + .24 * i, y = [-.02, .03, 0, -.08][i], l = [.94, 1.06, .98, .80][i], v = si ? (i - .5) * abre * 2 : 0, n = z => z.toFixed(3); return si
    ? `d=smin(d,min(cap(p,vec3(${n(x)},${n(y - .1)},-.02),vec3(${n(x + v * .5)},${n(y + l * .52)},-.05),.142),cap(p,vec3(${n(x + v * .5)},${n(y + l * .52)},-.05),vec3(${n(x + v)},${n(y + l)},.0),.128)),.035);`
    : `d=smin(d,min(cap(p,vec3(${n(x)},${n(y - .12)},-.05),vec3(${n(x)},${n(y + .13)},.0),.128),cap(p,vec3(${n(x)},${n(y + .13)},.0),vec3(${n(x)},${n(y - .10)},.27),.12)),.03);`; }).join('\n  ')}
  d=smin(d,min(cap(p,vec3(-.34,-.62,.04),vec3(-.60,-.30,.10),.135),cap(p,vec3(-.60,-.30,.10),vec3(-.40,-.02,.30),.12)),.06); return d; }`;

g.K3RN_ESCENAS = {
etiqueta: M('Etiqueta </>', `
mat2 G0,G1,G2,M1;
float vuelta(float i){ float x=clamp((uTg/TAU*10.-2.5-i*.55)/3.8,0.,1.); return TAU*x*x*x*(x*(x*6.-15.)+10.); }
void preparar(){ M1=rot(.30*sin(uTg)); G0=rot(vuelta(0.)); G1=rot(vuelta(1.)); G2=rot(vuelta(2.)); }
float mapa(vec3 p){ p.xz*=M1;
  vec3 q=p-vec3(-1.25,0,0); q.xz*=G0; q.y=abs(q.y);
  float d=extruir(seg(q.xy,vec2(.36,.66),vec2(-.36,0.))-.15,q.z,.17);
  q=p; q.xz*=G1; d=min(d,extruir(seg(q.xy,vec2(-.30,-.92),vec2(.30,.92))-.15,q.z,.17));
  q=p-vec3(1.25,0,0); q.xz*=G2; q.y=abs(q.y);
  return min(d,extruir(seg(q.xy,vec2(-.36,.66),vec2(.36,0.))-.15,q.z,.17)); }`),

rayo: M('Rayo', GIRO + `
float forma(vec2 p){
  vec2 v[6]=vec2[6](vec2(.32,1.15),vec2(-.68,-.12),vec2(-.08,-.12),vec2(-.32,-1.15),vec2(.68,.20),vec2(.08,.20));
  float d=dot(p-v[0],p-v[0]),s=1.;
  for(int i=0,j=5;i<6;j=i,i++){ vec2 e=v[j]-v[i],w=p-v[i]; vec2 b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.); d=min(d,dot(b,b));
    bvec3 c=bvec3(p.y>=v[i].y,p.y<v[j].y,e.x*w.y>e.y*w.x); if(all(c)||all(not(c)))s=-s; }
  return s*sqrt(d); }
float mapa(vec3 p){ p.xz*=GR; return extruir(forma(p.xy),p.z,.17); }`, [.40, .46]),

llaves: M('Llaves { }', `
mat2 GR,G1; void preparar(){ GR=rot(.55*sin(uTg)); G1=rot(uTg); }
float mapa(vec3 p){ p.xz*=GR; vec3 q=vec3(abs(p.x)-1.12,abs(p.y),p.z);
  float a=min(seg(q.xy,vec2(-.30,.95),vec2(-.06,.80)),min(seg(q.xy,vec2(-.06,.80),vec2(-.06,.24)),seg(q.xy,vec2(-.06,.24),vec2(.20,0.))));
  float d=extruir(a-.12,q.z,.15);
  for(int i=-1;i<2;i++){ float f=float(i); vec3 r=p-vec3(f*.44,.16*sin(uT*2.4-f*1.1),0.); r.xz*=G1; d=min(d,caja(r,vec3(.10))-.03); }
  return d; }`),

terminal: M('Terminal >_', `
mat2 GR; float cur; void preparar(){ GR=rot(.6*sin(uTg)); cur=step(.5,fract(uT*.8)); }
float mapa(vec3 p){ p.xz*=GR; vec2 q=vec2(p.x+.72,abs(p.y-.05));
  float d=extruir(seg(q,vec2(-.40,.68),vec2(.36,0.))-.16,p.z,.18);
  float c=extruir(caja2(p.xy-vec2(.80,-.70),vec2(.50,.09))-.05,p.z,.18);
  return min(d,mix(9.,c,cur)); }`),

almohadilla: M('Numeral #', GIRO + `
float mapa(vec3 p){ p.xz*=GR; vec2 q=p.xy; q.x-=q.y*.18;
  float d=min(abs(abs(q.x)-.36),9.); d=max(d-.11,abs(q.y)-1.0); float e=max(abs(abs(q.y)-.36)-.11,abs(q.x)-.98);
  return extruir(min(d,e),p.z,.16); }`, [.46, .46], .8),

dona: M('Dona', `
mat2 A,B; void preparar(){ A=rot(uTg); B=rot(.9+.5*sin(uTg)); }
float mapa(vec3 p){ p.yz*=B; p.xz*=A; float a=atan(p.z,p.x); vec2 q=vec2(length(p.xz)-.92,p.y);
  return length(q)-.42-.025*sin(a*12.)*sin(atan(q.y,q.x)*6.); }`, [.50, .46], .8),

nudo: M('Nudo', `
mat2 A,B; void preparar(){ A=rot(uTg); B=rot(.5*sin(uTg)); }
float mapa(vec3 p){ p.yz*=B; p.xz*=A; float a=atan(p.y,p.x); vec2 q=vec2(length(p.xy)-.92,p.z);
  q*=rot(a*1.5); q.x=abs(q.x)-.36; return (length(q)-.17); }`, [.52, .50], .55),

cubo: M('Hipercubo', `
mat2 A,B,C2,D; void preparar(){ A=rot(uTg); B=rot(.62); C2=rot(-uTg*2.); D=rot(uTg); }
float marco(vec3 p,float b,float e){ p=abs(p)-b; vec3 q=abs(p+e)-e;
  return min(min(length(max(vec3(p.x,q.y,q.z),0.))+min(max(p.x,max(q.y,q.z)),0.),length(max(vec3(q.x,p.y,q.z),0.))+min(max(q.x,max(p.y,q.z)),0.)),length(max(vec3(q.x,q.y,p.z),0.))+min(max(q.x,max(q.y,p.z)),0.)); }
float mapa(vec3 p){ p.yz*=B; vec3 q=p; p.xz*=A; float d=marco(p,.86,.075); q.xz*=C2; q.xy*=D; return min(d,marco(q,.44,.045)); }`, [.50, .50]),

helice: M('Hélice', `
mat2 A; void preparar(){ A=rot(.34); }
float mapa(vec3 p){ p.xy*=A; float y=p.y; p.xz*=rot(y*1.9+uTg); vec3 q=vec3(abs(p.x)-.58,p.y,p.z);
  float d=length(q.xz)-.15; float h=mod(y+.14,.28)-.14; d=min(d,max(length(vec2(h,p.z))-.05,abs(p.x)-.58)); return max(d,abs(y)-1.55); }`, [.42, .52], .6),

giroide: M('Giroide', GIRO + `
float mapa(vec3 p){ p.yz*=rot(.4); p.xz*=GR; float r=length(p)-1.18; if(r>.2)return r;
  float k=4.6; float s=abs(dot(sin(p*k+uT*.4),cos(p.yzx*k)))/k-.075; return max(r,s); }`, [.46, .46], .55),

cristal: M('Cristal', `
mat2 A,B,E; void preparar(){ A=rot(uTg); B=rot(uTg*2.); E=rot(.42); }
float mapa(vec3 p){ vec3 r=p; p.xz*=A; vec3 q=abs(p); float d=(q.x+q.z+q.y*.62-.74)*.62;
  r.xy*=E; r.xz*=B; float a=atan(r.z,r.x); d=min(d,max(abs(length(r.xz)-1.22)-.07,abs(r.y)-.05)+.02*step(.5,fract(a/TAU*18.)));
  return d; }`, [.52, .48], .7),

engranaje: M('Engranaje', `
mat2 V,A,B; void preparar(){ V=rot(.55+.25*sin(uTg)); A=rot(uTg); B=rot(-uTg*2.+.26); }
float rueda(vec2 p,float R,float n){ float a=atan(p.y,p.x), r=length(p); float t=smoothstep(-.35,.35,cos(a*n)); return max(r-R-.15*t*R,R*.45-r); }
float mapa(vec3 p){ p.xz*=V; vec2 q=(p.xy+vec2(.38,-.12))*A, s=(p.xy-vec2(.86,-.62))*B;
  return min(extruir(rueda(q,.80,12.),p.z,.15),extruir(rueda(s,.40,6.),p.z,.15)); }`, [.52, .46], .6),

planeta: M('Planeta', `
mat2 A,B; void preparar(){ A=rot(.42); B=rot(.38); }
float mapa(vec3 p){ p.xy*=A; p.yz*=B; float a=atan(p.z,p.x)+uTg; float r=length(p);
  float d=r-.78-.05*ruido(vec2(sin(a),cos(a))*2.4+p.y*5.); float R=length(p.xz);
  float an=max(abs(R-1.32)-.27,abs(p.y)-.018); an=max(an,.03-abs(R-1.36)); return min(d,an); }`, [.56, .46], .7),

moebius: M('Moebius', `
mat2 A,B; void preparar(){ A=rot(uTg); B=rot(.75); }
float mapa(vec3 p){ p.yz*=B; p.xz*=A; float a=atan(p.z,p.x); vec2 q=vec2(length(p.xz)-.98,p.y); q*=rot(a*.5+uT*.25);
  return caja2(q,vec2(.40,.05))-.03; }`, [.54, .48], .55),

lava: M('Lava', `
vec3 b[6]; void preparar(){ for(int i=0;i<6;i++){ float f=float(i); b[i]=vec3(.62*sin(uT*.43+f*2.1)+.25*sin(uT*.31+f),.80*sin(uT*.37+f*1.3),.45*cos(uT*.5+f*1.7)); } }
float mapa(vec3 p){ float d=9.; for(int i=0;i<6;i++) d=smin(d,length(p-b[i])-(.30+.05*float(i%3)),.42); return d; }`, [.50, .50]),

calavera: M('Calavera', `
mat2 GR,G2; void preparar(){ GR=rot(.75*sin(uTg)); G2=rot(.12+.08*sin(uTg*2.)); }
float mapa(vec3 p){ p.xz*=GR; p.yz*=G2; p.y-=.06; vec3 q=vec3(abs(p.x),p.y,p.z);
  float d=length((p-vec3(0,.28,.08))*vec3(1.08,1.05,.92))-.86;
  d=smin(d,length((q-vec3(.42,-.16,-.42)))-.24,.18);
  d=smin(d,caja(p-vec3(0,-.60,-.26),vec3(.32,.24,.28))-.10,.20);
  d=smax(d,-(length((q-vec3(.33,.05,-.86))*vec3(1.,1.05,.62))-.27),.05);
  d=smax(d,-(length((q-vec3(.05,-.26,-.90))*vec3(1.6,.9,.8))-.12),.03);
  float dien=max(abs(mod(p.x+.08,.16)-.08)-.016,abs(p.y+.64)-.20); dien=min(dien,max(abs(p.y+.62)-.018,abs(p.x)-.36));
  return max(d,-max(dien,p.z+.50)); }`, [.44, .50], .7),

reloj: M('Reloj', `
uniform ivec4 uHora; mat2 GR; void preparar(){ GR=rot(.32*sin(uTg)); }
const int T[10]=int[10](63,6,91,79,102,109,125,7,127,111);
float cifra(vec2 p,int n){ int m=T[n]; float d=9.; const float a=.24,h=.58;
  if((m&1)!=0)d=min(d,seg(p,vec2(-a,h),vec2(a,h))); if((m&2)!=0)d=min(d,seg(p,vec2(a,h),vec2(a,0.)));
  if((m&4)!=0)d=min(d,seg(p,vec2(a,0.),vec2(a,-h))); if((m&8)!=0)d=min(d,seg(p,vec2(-a,-h),vec2(a,-h)));
  if((m&16)!=0)d=min(d,seg(p,vec2(-a,0.),vec2(-a,-h))); if((m&32)!=0)d=min(d,seg(p,vec2(-a,h),vec2(-a,0.)));
  if((m&64)!=0)d=min(d,seg(p,vec2(-a,0.),vec2(a,0.))); return d; }
float mapa(vec3 p){ p.xz*=GR; float x=abs(p.x); bool lejos=x>.95; float s=sign(p.x);
  int i=p.x<0.?(lejos?0:1):(lejos?3:2); vec2 q=p.xy-vec2(s*(lejos?1.36:.56),0.);
  float d=cifra(q,uHora[i])-.085; d=min(d,.12+abs(x-.95)); d=min(d,length(vec2(p.x,abs(p.y)-.24))-.09); return extruir(d,p.z,.13); }`, [.72, .34], .8),

texto: M('Tu texto', `
uniform sampler2D uTexto; uniform vec2 uTextoTam; mat2 GR; void preparar(){ GR=rot(.42*sin(uTg)); }
float mapa(vec3 p){ p.xz*=GR; vec2 q=clamp(p.xy,-uTextoTam*.985,uTextoTam*.985);
  float d=textureLod(uTexto,q/uTextoTam*.5+.5,0.).r+length(p.xy-q); return extruir(d,p.z,.13); }`, [.95, .40], .8),

// La textura trae la distancia al borde en r y el color de la imagen en gba. El grosor crece hacia adentro, como un globo.
mano: M('Mano: dedo', MANO([0, 1, 0, 0])),
cuernos: M('Mano: rock', MANO([1, 0, 0, 1])),
paz: M('Mano: paz', MANO([1, 1, 0, 0], .15)),

corazon: M('Corazón', `
mat2 GR; float BOM; void preparar(){ GR=rot(.7*sin(uTg)); float x=fract(uT*.85); BOM=1.+.09*exp(-pow((x-.12)*13.,2.))+.055*exp(-pow((x-.34)*13.,2.)); }
float cora(vec2 p){ p.x=abs(p.x); if(p.y+p.x>1.) return length(p-vec2(.25,.75))-.35355; vec2 a=p-vec2(0,1),b=p-.5*max(p.x+p.y,0.); return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y); }
float mapa(vec3 p){ p/=BOM; p.xz*=GR; float d=cora(p.xy/1.95+vec2(0,.56))*1.95,k=clamp(-d/.62,0.,1.);
  return extruir(d,p.z,.03+.50*sqrt(k*(2.-k))); }`, [.46, .46], .5),

ojo: M('Ojo', `
mat2 LX,LY,GR; float AB; void preparar(){ GR=rot(.35*sin(uTg)); float k=floor(uT*.7),f=smoothstep(0.,.16,fract(uT*.7)); LX=rot(mix(h1(k)-.5,h1(k+1.)-.5,f)*1.1); LY=rot(mix(h1(k+40.)-.5,h1(k+41.)-.5,f)*.6);
  float b=fract(uT*.23); AB=.62*(1.-smoothstep(0.,.02,b)*(1.-smoothstep(.03,.055,b))); }
float mapa(vec3 p){ p.xz*=GR; vec3 q=p; q.yz*=LY; q.xz*=LX; float r=length(q.xy),d=length(p)-.92;
  if(q.z<0.){ d=smax(d,-(abs(r-.50)-.035-max(0.,-q.z-1.1)),.04); d=smax(d,-(r-.20),.05); d=min(d,length(q-vec3(0,0,-.45))-.28); }
  float par=max(abs(length(p)-1.06)-.07,-(p.z>.35?9.:abs(p.y)-AB*(1.-.55*p.x*p.x)));
  par=p.z>.35?abs(length(p)-1.06)-.07:max(abs(length(p)-1.06)-.07,AB*(1.-.55*p.x*p.x)-abs(p.y)); return min(d,par); }`, [.46, .46], .6),

mate: M('Mate', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(-.32); }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
float mapa(vec3 p){ p.yz*=G2; p.xz*=GR; p.y+=.18; float r=length(p.xz);
  float d=length((p+vec3(0,.30,0))*vec3(1.,1.08,1.))-.70; d=smin(d,max(r-.44,abs(p.y-.22)-.26),.22);
  d=smax(d,-max(r-.36,.30-p.y),.03); d=min(d,length(vec2(r-.41,p.y-.50))-.075); d=min(d,length(vec2(r-.36,p.y+.98))-.07);
  d=min(d,max(r-.36,abs(p.y-.30-.05*ruido(p.xz*14.))-.05));
  d=min(d,cap(p,vec3(.05,.25,0),vec3(.42,1.16,0),.055)); d=min(d,cap(p,vec3(.42,1.16,0),vec3(.74,1.33,0),.06)); return min(d,length(p-vec3(.31,.89,0))-.10); }`, [.46, .50], .75),

rubik: M('Cubo mágico', `
mat2 GR,G2,C0,C1,C2; float paso4(float x){ float f=fract(x); return (floor(x)+smoothstep(0.,.55,f))*TAU*.25; }
void preparar(){ GR=rot(uTg); G2=rot(-.55); float t=uT*.45; C0=rot(paso4(t)); C1=rot(-paso4(t*.5+.3)); C2=rot(paso4(t+.6)); }
float capa3(vec3 p,mat2 m,float y){ p.y-=y; p.xz*=m; vec2 r=p.xz-.60*clamp(floor(p.xz/.60+.5),-1.,1.); return caja(vec3(r.x,p.y,r.y),vec3(.215))-.05; }
float mapa(vec3 p){ p.yz*=G2; p.xz*=GR; return min(capa3(p,C0,.60),min(capa3(p,C1,0.),capa3(p,C2,-.60))); }`, [.50, .50], .7),

espada: M('Espada', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(.62); }
float mapa(vec3 p){ p.xy*=G2; p.xz*=GR; p.y+=.05; vec3 q=abs(p);
  float w=.21*clamp((1.45-p.y)*2.2,0.,1.),d=max(dot(q.xz,vec2(.36,.933))-w*.36,max(p.y-1.45,-.42-p.y))-.012; d=max(d,-(length(vec2(p.x,(q.z-.10)*1.))-.035-max(0.,p.y-.75)*-.1));
  d=min(d,caja(p-vec3(0,-.46+.10*p.x*p.x,0),vec3(.46,.045,.06))-.045); d=min(d,max(length(p.xz)-.075-.014*sin(p.y*52.),abs(p.y+.80)-.32)); return min(d,length(p-vec3(0,-1.20,0))-.15); }`, [.50, .50], .7),

dados: M('Dados', `
mat2 A0,B0,A1,B1; void preparar(){ A0=rot(uTg); B0=rot(.6+.5*sin(uTg)); A1=rot(-uTg+.8); B1=rot(-.5+.6*sin(uTg+2.)); }
float pinta6(vec2 q,int n){ float d=9.; vec2 a=abs(q); const float e=.27; if(n==1||n==3||n==5) d=length(q); if(n==2||n==3) d=min(d,min(length(q-e),length(q+e))); if(n>=4) d=min(d,length(a-e)); if(n==6) d=min(d,length(a-vec2(e,0.))); return d; }
float dado(vec3 p){ vec3 a=abs(p); float d=caja(p,vec3(.42))-.12; if(d>.2) return d; vec2 q; int n; float h;
  if(a.x>a.y&&a.x>a.z){ q=p.yz; n=p.x>0.?3:4; h=a.x; } else if(a.y>a.z){ q=p.xz; n=p.y>0.?1:6; h=a.y; } else { q=p.xy; n=p.z>0.?2:5; h=a.z; }
  return smax(d,-(length(vec2(pinta6(q,n),h-.56))-.115),.02); }
float mapa(vec3 p){ vec3 a=p-vec3(-.72,.16+.12*sin(uT*1.1),0),b=p-vec3(.74,-.18+.12*sin(uT*1.1+2.),.1); a.yz*=B0; a.xz*=A0; b.xy*=B1; b.xz*=A1; return min(dado(a),dado(b)); }`, [.62, .46], .75),

aurora: C('Aurora', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float v=0.,g=0.; for(int i=0;i<3;i++){ float f=float(i),x=uv.x*(1.3-.2*f)+f*3.7,y0=-.16+.13*f+.16*(ruido(vec2(x*1.6+uT*.07,f*9.+uT*.05))-.5)+.05*sin(x*3.+uT*.3+f); float h=uv.y-y0;
    float ray=.35+.65*ruido(vec2(x*22.+3.*ruido(vec2(x*3.,uT*.2)),uT*.35+f*5.)),b=smoothstep(-.02,.015,h)*exp(-max(h,0.)*(4.2+2.*f))*ray*(.45+.75*ruido(vec2(x*1.8-uT*.11,f+7.))); v+=b; g+=b*clamp(h*3.2,0.,1.); }
  float mon=-.33+.10*ruido(vec2(uv.x*3.1,4.))+.04*ruido(vec2(uv.x*11.,8.)); if(uv.y<mon){ o.den=.10*step(.6,h2(cel)); o.luz=.10; o.g=1.; return; }
  o.den=clamp(v*1.15,0.,1.); o.luz=v*1.5; o.g=clamp(g/max(v,.01)*1.1,0.,1.); if(v<.06&&h2(cel)>.985){ o.den=.3; o.luz=.25+.5*abs(sin(uT+h2(cel)*700.)); o.g=0.; } }`),

laberinto: C('Laberinto', `
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 p=uv*7.+vec2(uT*.12,uT*.07),id=floor(p),f=fract(p)-.5; float a=h2(id+.5),k=uT*.16+a*7.,m=step(.5,h1(floor(k)+a*31.)); if(m>.5) f.x=-f.x;
  vec2 c=f.x+f.y>0.?vec2(.5):vec2(-.5),q=f-c; float d=abs(length(q)-.5),an=atan(q.y,q.x)/TAU*4.; float cam=smoothstep(.17,.06,d),fil=smoothstep(.05,.0,abs(d-.16));
  float pu=pow(.5+.5*sin(an*3.14159+(id.x+id.y)*1.57-uT*3.),6.); o.den=clamp(cam*(.35+.65*pu)+fil*.12,0.,1.); o.luz=cam*(.40+1.1*pu)+fil*.12; o.g=clamp(.5+.55*sin(p.x*.32+uT*.2)*cos(p.y*.41-uT*.13),0.,1.); }`),

radar: C('Radar', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float r=length(uv)/.44,a=atan(uv.y,uv.x),px=uCelda.y/uN/.44; if(r>1.06){ return; }
  float b=fract((a+uT*.95)/TAU),est=pow(1.-b,5.); float an=0.; for(int i=1;i<5;i++) an=max(an,smoothstep(px*.75,0.,abs(r-float(i)*.25))); an=max(an,.7*smoothstep(px*.6,0.,min(abs(uv.x),abs(uv.y))/.44));
  float ec=0.; for(int i=0;i<7;i++){ float f=float(i),vu=floor((uT*.95+f*.9)/TAU); vec2 q=vec2(h1(f*3.+vu)-.5,h1(f*5.+vu+9.)-.5)*.62; float bb=fract((atan(q.y,q.x)+uT*.95)/TAU); ec=max(ec,smoothstep(.030,.012,length(uv-q))*pow(1.-bb,1.6)); }
  float v=est*.55*step(r,1.)+an*.38+ec*1.3; o.den=clamp(v,0.,1.); o.luz=v*1.15; o.g=clamp(ec>.1?0.:.25+.6*r-est*.3,0.,1.); }`),

puno: M('Puño', MANO([0, 0, 0, 0]), [.46, .62], .7),

diamante: M('Diamante', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(.40); }
float mapa(vec3 p){ p.yz*=G2; p.xz*=GR; p.y-=.22; const float k=TAU/8.; float r=length(p.xz),a=atan(p.z,p.x),x=r*cos(mod(a+k*.5,k)-k*.5),z=r*cos(mod(a,k)-k*.5);
  float d=max(p.y-.52,dot(vec2(x-1.12,p.y-.10),vec2(.664,.747))); d=max(d,dot(vec2(z-1.10,p.y-.10),vec2(.84,.542))); d=max(d,dot(vec2(z-.98,p.y-.30),vec2(.45,.893)));
  d=max(d,dot(vec2(x-1.12,p.y-.02),vec2(.763,-.646))); return max(d,dot(vec2(z-1.10,p.y-.02),vec2(.80,-.60)))-.012; }
vec4 tinta(vec3 p,vec3 b){ vec3 w=p; p.yz*=G2; p.xz*=GR; p.y-=.22; const float k=TAU/16.; float a=atan(p.z,p.x)+k*.5,id=mod(floor(a/k),16.),z=p.y>.50?0.:p.y>.06?1.:2.; if(z<.5)id=0.; float s=.5+.5*sin(id*2.4+z*1.9+uTg*3.+w.x*1.4); s*=s; return vec4(mix(b*.55,b+.35,s),.40+.85*s); }`, [.52, .50], .85),

cohete: M('Cohete', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(.42+.05*sin(uT*1.3)); }
float mapa(vec3 p){ p.y-=.05*sin(uT*2.1); p.xy*=G2; p.xz*=GR; p.y-=.12; float d=max((length(vec3(p.x,(p.y-.05)*.36,p.z))-.43),-.78-p.y); d=smax(d,-(length(p-vec3(0,.42,.50))-.24),.03); d=min(d,length(p-vec3(0,.42,.30))-.15);
  d=min(d,length(vec2(length(p.xz)-.415,p.y-.02))-.035); vec2 q=abs(p.xz); if(q.x<q.y)q=q.yx; float f=max(dot(vec2(q.x-.36,p.y+.20),vec2(.80,.60)),max(-dot(vec2(q.x-.30,p.y+.78),vec2(.55,.835)),q.x-.82)); d=min(d,max(f,q.y-.045)-.015);
  float t=1.+.20*sin(uT*17.)+.12*sin(uT*29.); float fu=(length(vec3(p.x,(p.y+.92)*.42/t,p.z))-.24)*.8; return min(d,max(fu,p.y+.84)); }`, [.50, .50], .75),

joystick: M('Joystick', `
mat2 GR,G2; void preparar(){ GR=rot(TAU*.5+.95*sin(uTg)); G2=rot(-.35+.12*sin(uTg*2.)); }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
float mapa(vec3 p){ p.xz*=GR; p.yz*=G2; p.y-=.14; vec3 s=vec3(abs(p.x),p.yz); float d=caja(p-vec3(0,.04,0),vec3(.78,.22,.06))-.17; d=smin(d,cap(s,vec3(.86,-.02,0),vec3(1.16,-.68,-.02),.25),.22);
  d=smin(d,caja(s-vec3(.80,.40,-.08),vec3(.20,.03,.05))-.05,.05); vec3 q=s-vec3(.36,-.18,.26); float j=max(length(q.xy)-.19,abs(q.z)-.02); d=smax(d,-j,.02); d=min(d,min(max(length(q.xy)-.08,abs(q.z-.05)-.12),max(length(q.xy)-.15+.6*max(0.,q.z-.17),abs(q.z-.18)-.05)));
  q=p-vec3(-.80,.12,.25); d=min(d,min(caja(q,vec3(.17,.05,.05)),caja(q,vec3(.05,.17,.05)))-.012); q=p-vec3(.80,.12,.25); q.xy=abs(q.xy); if(q.x<q.y)q.xy=q.yx; d=min(d,max(length(q.xy-vec2(.145,0.))-.068,abs(q.z)-.06)); return min(d,caja(s-vec3(.13,.16,.23),vec3(.05,.022,.02))-.01); }`, [.66, .46], .75),

trofeo: M('Trofeo', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(-.16); }
float mapa(vec3 p){ p.yz*=G2; p.xz*=GR; float r=length(p.xz); float d=length(vec3(p.x,(p.y-.86)*.66,p.z))-.68; d=smax(max(d,p.y-1.06),-max(length(vec3(p.x,(p.y-.95)*.72,p.z))-.58,.35-p.y),.03); d=min(d,length(vec2(r-.655,p.y-1.06))-.05);
  float h=length(vec2(length(vec2(abs(p.x)-.66,p.y-.62))-.30,p.z))-.065; d=min(d,max(h,.60-r)); d=smin(d,max(r-.085,abs(p.y+.38)-.36),.14); d=min(d,length(vec3(p.x,(p.y+.32)*1.3,p.z))-.16);
  d=smin(d,max(r-.34,abs(p.y+.78)-.05)-.02,.10); d=min(d,caja(p-vec3(0,-1.04,0),vec3(.42,.16,.42))-.03); return min(d,caja(vec3(p.x,p.y+1.04,abs(p.z)-.46),vec3(.24,.08,.02))-.01); }`, [.46, .50], .7),

fantasmita: M('Fantasmita', `
mat2 GR; void preparar(){ GR=rot(TAU*.5+.8*sin(uTg)); }
float mapa(vec3 p){ p.y-=.10+.05*sin(uT*1.6); p.xz*=GR; float r=length(p.xz),a=atan(p.z,p.x),f=.72+.05*max(0.,.2-p.y)*sin(a*6.+uT*2.)*1.6; float d=p.y>.25?length(p-vec3(0,.25,0))-.72:r-f; d=smax(d,-(p.y+1.0+.13*sin(a*6.+uT*2.6)),.10);
  vec3 s=vec3(abs(p.x),p.yz); d=smin(d,length((s-vec3(.76,-.12+.05*sin(uT*3.),.16))*vec3(1.,1.3,1.))-.16,.16); d=smax(d,-(length((s-vec3(.26,.36,.70))*vec3(1.,.72,.6))-.15),.03); return smax(d,-(length((p-vec3(0,.00,.76))*vec3(1.,.8,.6))-.10),.03); }`, [.46, .50], .65),

cactus: M('Cactus', `
mat2 GR; void preparar(){ GR=rot(uTg); }
float brazo(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,d=b-a; float t=clamp(dot(q,d)/dot(d,d),0.,1.); vec3 e=q-d*t; return length(e)-r; }
float mapa(vec3 p){ p.xz*=GR; float r=length(p.xz),a=atan(p.z,p.x); float d=brazo(p,vec3(0,-.6,0),vec3(0,.88,0),.33+.028*cos(a*10.));
  float b=min(brazo(p,vec3(.2,-.10,0),vec3(.68,-.02,0),.15),brazo(p,vec3(.68,-.02,0),vec3(.70,.52,0),.155+.012*cos(atan(p.z,p.x-.69)*8.))); b=min(b,min(brazo(p,vec3(-.2,.22,0),vec3(-.62,.28,0),.13),brazo(p,vec3(-.62,.28,0),vec3(-.64,.70,0),.135+.012*cos(atan(p.z,p.x+.63)*8.)))); d=smin(d,b,.09);
  vec3 q=p-vec3(0,1.24,0); d=min(d,length(q*vec3(1.,1.5,1.))-.12-.05*cos(a*5.)*smoothstep(0.,.1,r)); float m=max(r-(.52+.16*(p.y+.9)),abs(p.y+.98)-.30)-.02; m=smax(m,-max(r-.46,-.76-p.y),.02); m=min(m,max(r-.44,abs(p.y+.84)-.03)); return min(d,min(m,max(abs(r-.58)-.055,abs(p.y+.70)-.055)-.015)); }`, [.46, .50], .65),

jaque: M('Rey de ajedrez', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(-.14); }
float mapa(vec3 p){ p.yz*=G2; p.xz*=GR; float r=length(p.xz); float d=max(r-.56,abs(p.y+1.16)-.08)-.035; d=min(d,length(vec2(r-.44,p.y+.98))-.08); d=min(d,max(r-.40,abs(p.y+.95)-.09));
  d=smin(d,max(r-(.17+.24*exp(-(p.y+.92)*2.6)),abs(p.y+.24)-.70)*.8,.05); d=min(d,length(vec2(r-.27,p.y-.40))-.055); d=min(d,length(vec2(r-.20,p.y-.52))-.045); d=min(d,max(r-(.20+.34*(p.y-.50)),abs(p.y-.72)-.21)*.9); d=min(d,length(vec2(r-.33,p.y-.93))-.035);
  d=smin(d,length(vec3(p.x,(p.y-.93)*1.7,p.z))-.29,.03); d=min(d,caja(p-vec3(0,1.29,0),vec3(.045,.19,.03))-.022); return min(d,caja(p-vec3(0,1.32,0),vec3(.145,.045,.03))-.022); }`, [.46, .50], .75),

saturno: M('Saturno', `
mat2 GR,G2,G3; vec3 LU; void preparar(){ GR=rot(uTg); G2=rot(-.42); G3=rot(.30+.08*sin(uTg)); LU=vec3(1.62*cos(uTg*2.),.10,1.62*sin(uTg*2.)); }
float mapa(vec3 p){ p.xy*=G3; p.yz*=G2; float r=length(p.xz); float d=length(p)-.70-.012*sin(p.y*21.)-.006*sin(p.y*47.); vec3 q=p; q.xz*=GR; d=min(d,length(q-vec3(.42,.20,.52))-.07);
  float an=max(abs(p.y)-.010,abs(r-1.14)-.18); an=min(an,max(abs(p.y)-.010,abs(r-1.44)-.07)); return min(min(d,an-.008),length(p-LU)-.10); }`, [.70, .46], .7),

auriculares: M('Auriculares', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(-.18); }
float mapa(vec3 p){ p.yz*=G2; p.xz*=GR; p.y+=.10; vec3 s=vec3(abs(p.x),p.yz); vec2 q=vec2(length(vec2(p.x,p.y-.12))-.94,p.z); float d=max(caja2(q,vec2(.025,.13))-.03,.12-p.y); d=min(d,max(caja2(q+vec2(.08,0.),vec2(.035,.10))-.04,.62-p.y)); d=min(d,caja(s-vec3(.95,.02,0),vec3(.02,.22,.055))-.025);
  float r=length(vec2((p.y+.30)*.86,p.z)); d=min(d,max(r-.40,abs(s.x-.96)-.10)-.045); d=min(d,length(vec2(r-.30,s.x-.79))-.115); return min(d,max(abs(r-.24)-.03,abs(s.x-1.12)-.02)); }`, [.50, .50], .75),

hongo: M('Hongo', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(-.12); }
float mapa(vec3 p){ p.yz*=G2; p.xz*=GR; float r=length(p.xz); float d=max(length(vec3(p.x,(p.y-.02)*.98,p.z))-1.02,.10+.10*r*r-p.y); d=smax(d,-(length(vec3(p.x,(p.y+.28)*1.2,p.z))-.72),.06);
  vec3 u=normalize(p-vec3(0,.02,0)); for(int i=0;i<9;i++){ float f=float(i),a=f*2.399,y=.96-f*.085; float s=sqrt(1.-y*y); vec3 c=vec3(cos(a)*s,y,sin(a)*s); d=smin(d,length(p-vec3(0,.02,0)-c*1.0)-(.17-.05*h1(f+3.)),.03); }
  d=smin(d,max(r-(.24+.10*exp(-(p.y+1.1)*3.)),abs(p.y+.45)-.70),.06); return min(d,max(abs(r-.33-.10*(-.12-p.y))-.025,abs(p.y+.20)-.09)); }`, [.50, .50], .65),

arbolito: M('Arbolito', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(-.10); }
float piso(vec3 p,float y,float h,float w){ float r=length(p.xz),a=atan(p.z,p.x); float t=clamp((y+h-p.y)/h,0.,1.3); return max((r-w*t*(1.+.07*cos(a*9.+y*7.)))*.78,y+.05*cos(a*9.+y*7.)-p.y); }
float mapa(vec3 p){ p.yz*=G2; p.xz*=GR; float d=min(piso(p,-.85,.95,.86),min(piso(p,-.32,.85,.68),piso(p,.18,.82,.48))); float r=length(p.xz),a=atan(p.z,p.x); d=min(d,max(r-.13,abs(p.y+1.02)-.20)); d=min(d,max(r-(.30+.12*(p.y+1.2)),abs(p.y+1.22)-.11)-.02);
  for(int i=0;i<3;i++){ float f=float(i),k=TAU/(7.-f),b=mod(a+f*.4,k)-k*.5,R=.80-.19*f; d=min(d,length(vec3(r*cos(b)-R,p.y+.90-.53*f,r*sin(b)))-.085); }
  vec2 q=p.xy-vec2(0,1.12); float e=atan(q.x,q.y),k=TAU/5.; e=abs(mod(e+k*.5,k)-k*.5); float l=length(q); float st=dot(vec2(l*cos(e),l*sin(e))-vec2(.24,0.),vec2(.52,.854)); return min(d,max(st*.9,abs(p.z)-.05)-.012); }`, [.46, .50], .7),

vinilo: C('Vinilo', `
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 c=uv+vec2(.10,0.); float r=length(c)/.46,a=atan(c.y,c.x),g=a+uT*1.9; float px=uCelda.y/uN;
  if(r<1.){ if(r>.36){ float su=.5+.5*sin(r*150.),ca=step(.93,fract(r*7.5)); float br=pow(abs(cos(a-.75+.05*sin(uT*1.9))),14.)+.55*pow(abs(cos(a+.45)),22.); float on=ruido(vec2(cos(g),sin(g))*r*9.); o.den=clamp((.16+.12*su+br*.75+.10*on)*(1.-.75*ca),0.,1.); o.luz=.14+br*1.0+.10*su*on; o.g=clamp(1.-br*.75-.1*on,.15,1.); if(r>.975){ o.den=.5; o.luz=.5; o.g=.6; } }
    else if(r>.035){ float s=step(.5,fract(g/TAU*2.)); float l=step(.30,r)+step(abs(r-.20),.02); o.den=clamp(.55+.4*s-.35*l,.1,1.); o.luz=.75+.35*s; o.g=.05+.35*s; } }
  vec2 b0=vec2(.56,.36),b1=vec2(.52,-.14),b2=vec2(.30+.02*sin(uT*.12),-.24); float d=min(seg(uv,b0,b1),seg(uv,b1,b2)); if(d<px*.75+.004){ o.den=.95; o.luz=1.1; o.g=0.; } if(length(uv-b0)<.055){ o.den=.8; o.luz=.8; o.g=.1; } if(seg(uv,b2,b2+vec2(-.03,-.018))<.018){ o.den=1.; o.luz=1.2; o.g=0.; } o.cod=0.; }`),

fuegos: C('Fuegos artificiales', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float v=0.,g=0.; for(int i=0;i<7;i++){ float f=float(i),t=uT*.31+f/7.,k=floor(t),h=fract(t); float s=f*17.+k*3.7; vec2 c=vec2((h1(s)-.5)*1.35,.02+.32*h1(s+5.)); 
    if(h<.22){ float y=mix(-.5,c.y,1.-pow(1.-h/.22,2.)); float e=smoothstep(.007,.0,abs(uv.x-c.x-.004*sin(uv.y*60.+uT*9.)))*smoothstep(y-.14,y,uv.y)*step(uv.y,y); v+=e*.9; g+=e*.05; continue; }
    h=(h-.22)/.78; vec2 q=uv-c; q.y+=.13*h*h; float r=length(q),n=floor(14.+12.*h1(s+9.)),a=atan(q.y,q.x)/TAU*n; float id=floor(a),R=(.17+.15*h1(s+11.))*(1.-exp(-h*5.))*(.82+.18*h1(id+s)); float an=abs(fract(a)-.5)/n*TAU*r; float w=smoothstep(.013,.003,an)*smoothstep(R*mix(.0,.75,h),R,r)*step(r,R+.006); w=max(w,smoothstep(.013,.004,abs(r-R))*smoothstep(.016,.005,an)*1.5);
    float ti=mix(1.,step(.45,h2(cel+floor(uT*12.))),smoothstep(.45,.8,h)); w=w*pow(1.-h,1.1)*ti*1.6+exp(-r*r*900.)*smoothstep(.12,0.,h)*2.; v+=w; g+=w*clamp(h1(s+13.)*.75+r/max(R,.01)*.3,0.,1.); }
  float ed=-.5+.05+.10*h1(floor(cel.x/7.))*step(.25,h1(floor(cel.x/7.)+40.)); if(uv.y<ed){ o.den=.10+.5*step(.90,h2(cel)); o.luz=.10+.45*step(.90,h2(cel)); o.g=.6; return; } o.den=clamp(v,0.,1.); o.luz=v*1.2; o.g=clamp(g/max(v,.01),0.,1.); }`),

celulas: C('Células', `
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 p=uv*5.2+vec2(uT*.10,uT*.05),n=floor(p),f=fract(p); float a=9.,b=9.; vec2 w=vec2(0.); for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),i=n+g; vec2 c=g+.5+.38*vec2(sin(uT*.55+h2(i)*40.),cos(uT*.47+h2(i+7.)*40.))-f; float d=dot(c,c); if(d<a){ b=a; a=d; w=i; } else b=min(b,d); }
  a=sqrt(a); b=sqrt(b); float e=b-a,s=h2(w+3.),bo=smoothstep(.13,.02,e),nu=smoothstep(.17+.04*sin(uT*2.+s*30.),.08,a),pu=pow(.5+.5*sin(uT*.8+s*40.),4.); o.den=clamp(bo*.85+nu*.9+.30*pu*smoothstep(.0,.5,e)+.06,0.,1.); o.luz=bo*.65+nu*1.15+pu*.35; o.g=clamp(nu>.3?.05+.2*s:.35+.6*s,0.,1.); }`),

caleidoscopio: C('Caleidoscopio', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float r=length(uv),a=atan(uv.y,uv.x)+uTg; const float k=TAU/10.; a=abs(mod(a,k)-k*.5); vec2 q=r*vec2(cos(a),sin(a)); vec2 z=q*4.6+vec2(-uT*.22,uT*.11); float v=0.,g=0.; for(int i=0;i<3;i++){ z=abs(fract(z*.5)*2.-1.); float d=abs(z.x-z.y*.8)+.25*abs(z.x+z.y-1.); float l=smoothstep(.16,.02,abs(d-.36-.12*sin(uT*.5+float(i)*2.))); v=max(v,l*(1.-.22*float(i))); g+=d*.33; z=z*1.7+vec2(.3,.1)*sin(uT*.13+float(i)); z*=rot(.6); }
  float an=.5+.5*sin(r*26.-uT*1.8); v=v*(.45+.55*an)+smoothstep(.05,.0,r)*.9; o.den=clamp(v,0.,1.); o.luz=v*1.2; o.g=clamp(abs(fract(r*1.3-uT*.05+g*.5)*2.-1.),0.,1.); }`),

// Lirio que florece, explota y vuelve a armarse. Idea y especificacion de un amigo de Gonza, que lo tenia en Wallpaper Engine.
// El ciclo dura 3220/120 s porque uT vuelve a 0 en 3220: asi el corte cae justo entre dos vueltas.
lirio: C('Lirio', `
const float ES=.53,CICLO=26.83333; vec2 CS[6],D0[6],SC[6],SD[6]; vec4 AR[6],FO[6],SA[6]; vec3 AN[6]; float GA; float ID; vec3 QH;
float suave(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
// Linea central: arco de curvatura constante. Devuelve (recorrido s, altura sobre el arco, costado).
vec3 arco(vec3 p,vec2 c,vec2 d0,vec4 a){ vec2 q=vec2(dot(p.xz,c)-a.x,p.y),n=vec2(d0.y,-d0.x); float k=abs(a.z),sg=sign(a.z); vec2 v=q-n/a.z; return vec3(atan(dot(v,d0),-sg*dot(v,n))/k,sg*(length(v)-1./k),dot(p.xz,vec2(-c.y,c.x))); }
void armar(float g){ GA=g; for(int i=0;i<6;i++){ float f=float(i),in_=float(i&1),h=h1(f+2.),h2_=h1(f+11.),e=suave(in_>.5?(g-.12)/.88:g*1.10);
    float a=f*TAU/6.+uTg+e*((h-.5)*.16+.035*sin(uT*.7+f*2.1)); CS[i]=vec2(cos(a),sin(a));
    float t0=mix(.60,.46+.12*h+.035*sin(uT*.9+f*1.7),e),L=mix(1.12-.05*in_,(1.24+.16*h2_)*(1.-.10*in_),e),k=mix(-1.14,1.22+.38*h-.12*in_,e); if(abs(k)<.06)k=k<0.?-.06:.06;
    AR[i]=vec4(mix(.034-.012*in_,.03,e),t0,k,L); D0[i]=vec2(sin(t0),cos(t0)); FO[i]=vec4(mix(.27,.37-.03*in_,e),mix(2.3,.62,e),.055*e,h*20.);
    float b=a+.22*(h2_-.5),ab=smoothstep(.35,.95,g),s0=mix(.03,.14+.12*h+.02*sin(uT*1.1+f*2.6),ab),sl=(.74+.14*h2_)*mix(.55,1.,ab),sk=mix(.08,.55+.45*h,ab); SC[i]=vec2(cos(b),sin(b)); SD[i]=vec2(sin(s0),cos(s0)); SA[i]=vec4(.02,s0,sk,sl);
    float r=.02+(cos(s0)-cos(s0+sk*sl))/sk,y=(sin(s0+sk*sl)-sin(s0))/sk; AN[i]=vec3(r*SC[i].x,y,r*SC[i].y); } }
float mapa(vec3 p){ float d=9.; for(int i=0;i<6;i++){ vec4 a=AR[i],f=FO[i]; vec3 q=arco(p,CS[i],D0[i],a); float u=clamp(q.x/a.w,0.,1.),z=abs(q.z),lado=q.z>0.?1.7:0.;
    float w=f.x*1.12*sqrt(sin(3.14159*u)+.0004)*pow(1.-u+.0001,.3)*(1.+GA*(.045*sin(u*31.+f.w+lado)+.03*sin(u*67.+f.w*3.+lado)));
    float dv=q.y-f.y*z*z-f.z*sin(u*8.5+f.w+lado)*z/f.x,x=2.*f.y*z; vec2 m=vec2(abs(dv)/sqrt(1.+x*x)-.010,max(z-w,max(-q.x,q.x-a.w))); float e=length(max(m,0.))+min(max(m.x,m.y),0.);
    if(e<d){ d=e; ID=float(i); QH=vec3(u,q.z/max(w,.01),dv); } }
  if(GA>.02) for(int i=0;i<6;i++){ vec3 q=arco(p,SC[i],SD[i],SA[i]),t=p-AN[i]; float e=q.x>0.&&q.x<SA[i].w?length(q.yz)-.0125:9.; if(e<d){ d=e; ID=10.; QH=vec3(q.x/SA[i].w,0.,0.); }
    float l=clamp(dot(t.xz,SC[i]),-.05,.05); t.xz-=l*SC[i]; e=length(t)-.032; if(e<d){ d=e; ID=20.; } }
  float e=max(length(p.xz)-.017,abs(p.y-.36)-.36); e=min(e,length(p-vec3(0,.74,0))-.040); e+=.5*step(GA,.25); if(e<d){ d=e; ID=11.; QH=vec3(p.y,0.,0.); } return d; }
// Un pedazo del capullo: sale disparado, frena y flota (te); despues cae en una espiral de tres brazos (c).
vec2 pedazo(float i,float te,float c,float ce,float se){ float a=h1(i+.5)*TAU,u=h1(i*1.7+3.),r=.20*sqrt(sin(3.14159*u)); vec3 p=vec3(r*cos(a),u*1.1,r*sin(a)),v=normalize(p-vec3(0,.50,0)+.35*(vec3(h1(i+7.),h1(i+17.),h1(i+27.))-.5));
  p+=v*(.35+1.35*h1(i*2.3+5.))*(1.-exp(-2.8*te))+.035*vec3(sin(uT*.9+i),cos(uT*.7+i*2.),0.); vec2 e=vec2(p.x,p.y*ce+p.z*se); if(c<0.) return e;
  float q=clamp(c/3.15,0.,1.),R=(.10+1.30*h1(i*3.1+9.))*(1.-pow(q,1.7)),b=floor(h1(i*4.3+1.)*3.)*TAU/3.+R*2.7+(h1(i+31.)-.5)*.5+.7*c+.62*c*c; return mix(e,R*vec2(cos(b),sin(b)*.55),smoothstep(0.,.42,q)); }
void campo(vec2 uv,vec2 cel,inout Salida o){ float c=mod(uT+12.9333,CICLO),el=.5+.6*uIncl-.35*uMouse.y,ce=cos(el),se=sin(el); vec2 X=vec2(uv.x/ES,uv.y/ES+.30),cu=uCelda/uN/uEscala/ES;
  float g=c<5.?0.:c<10.?suave((c-5.)/5.):c<20.?1.:1.-suave((c-20.)/4.),esc=c<3.5?suave((c-2.75)/.75):c<24.8?1.:0.; armar(g);
  if(esc>.01){ vec2 x=X/esc; if(abs(x.x)<1.45&&x.y>-1.05&&x.y<1.35){ vec3 rd=vec3(0,-se,ce),ro=vec3(x.x,x.y*ce,x.y*se)-rd*1.8; float t=0.,d=1.,ant=9.,linea=0.; for(int k=0;k<70;k++){ d=mapa(ro+rd*t); if(d<.005||t>3.6)break; if(d>ant&&ant<.022)linea=1.; ant=d; t+=d*.8; }
    if(d<.03&&t<3.6){ vec3 p=ro+rd*t,q=QH; float id=ID; vec3 n=vec3(0); for(int k=0;k<4;k++){ vec3 e=.5773*(2.*vec3(float(((k+3)>>1)&1),float((k>>1)&1),float(k&1))-1.); n+=e*mapa(p+e*.006); } n=normalize(n);
      vec3 l=normalize(vec3(-.45,.80,-.45)); float dif=max(dot(n,l),0.),esp=pow(max(dot(reflect(-l,n),-rd),0.),22.),lz=.30+.85*dif,gg;
      if(id<9.){ float u=q.x,b=abs(q.y); float in_=.01+.32*smoothstep(.03,.34,u)+.30*smoothstep(.46,.80,u)+.37*smoothstep(.78,1.,u); in_+=.24*exp(-pow(q.y*7.,2.))*smoothstep(.12,.35,u)*(1.-u); float fu=.10+.24*smoothstep(0.,.6,u)+.52*smoothstep(.72,1.,u);
        float ca=.02+.34*smoothstep(.10,.55,u)+.62*smoothstep(.55,1.,u); gg=mix(ca,q.z>0.?in_:fu,smoothstep(.05,.55,g)); lz*=1.-.42*b*b*b*g; if(dif<.34) lz*=mod(cel.x+cel.y*2.,5.)<2.?.62:.95; if(linea>.5) lz*=.34; esp*=.9; }
      else { gg=id>19.?.80:id>10.5?.62:.42+.3*q.x; lz=lz*.9+.25; }
      o.den=1.; o.g=clamp(gg+esp*.45,0.,1.); o.luz=lz*1.55+esp*1.1; } } }
  if(c<3.3||c>=24.8){ float te=c<4.?c+CICLO-24.8:c-24.8,cc=c<4.?c:-1.,fin=c<4.?1.-smoothstep(3.0,3.3,c):1.; for(int k=0;k<560;k++){ float i=float(k); vec2 p=pedazo(i,te,cc,ce,se),z=abs(X-p)/cu; float u=h1(i*1.7+3.),v=0.;
      if(max(z.x,z.y)<.5) v=(1.0+.8*h1(i+41.))*fin; else if(cc>.35){ vec2 w=pedazo(i,te-.20,cc-.16,ce,se)-p,y=X-p; float s=clamp(dot(y,w)/max(dot(w,w),1e-5),0.,1.); z=abs(y-w*s)/cu; if(max(z.x,z.y)<.5&&h2(cel+floor(uT*9.))>.5) v=.75*(1.-s)*fin; }
      if(v>o.luz){ o.den=1.; o.luz=v; o.g=.06+.34*smoothstep(.1,.6,u)*(cc>0.?1.-.7*clamp(cc*.5,0.,1.):1.)+.55*smoothstep(.62,1.,u)*(cc>0.?1.-.8*clamp(cc*.5,0.,1.):1.); } } }
  if(c>10.&&c<23.4){ for(int k=0;k<154;k++){ float i=float(k),P=2.2+1.2*h1(i+.3),tt=c-10.-i*.0182; if(tt<0.)continue; float n=floor(tt/P),nace=n*P+i*.0182; if(nace>10.)continue; float s=i*1.31+n*7.7,vi=P*(.55+.35*h1(s+1.)),ag=tt-n*P-.55*h1(s+2.)*h1(s+4.); if(ag<0.||ag>vi)continue;
      vec3 a=AN[int(mod(i,6.))]; float q=ag/vi; vec2 p=vec2(a.x,a.y*ce+a.z*se); p.x+=(h1(s+5.)-.5)*2.9*sqrt(q)+.03*sin(uT*1.7+i); p.y+=ag*(.12+.34*h1(s+6.)); vec2 z=abs(X-p)/cu; if(max(z.x,z.y)>.5)continue;
      float tipo=h1(s+8.),v=smoothstep(0.,.22,q)*(1.-smoothstep(.45,1.,q)); v*=tipo>.94?2.2:tipo>.74?1.6:1.25; if(v>o.luz*.75){ o.den=1.; o.luz=v; o.g=tipo>.94?1.:tipo>.74?.78:.08+.26*h1(s+9.); } } }
  o.cod=2.+mod(cel.x+(uGrilla.y-1.-cel.y)*5.,14.); }`),

imagen: M('Tu imagen', `
uniform sampler2D uTexto; uniform vec2 uTextoTam; uniform float uVolumen,uTinte,uGrosor,uRelieve,uContorno,uAngulo,uSatura,uContraste,uAclara,uMovim; mat2 GR,GV,GI; float SUBE;
void preparar(){ int m=int(uMovim+.5); GR=rot(m==0?.75*sin(uTg):m==1?uTg:m==3?.2*sin(uTg):0.); GV=rot(m==2?uTg:0.); GI=rot(uAngulo*TAU*.5); SUBE=m==3?.13*cos(uTg):0.; }
vec3 lugar(vec3 p){ p.y-=SUBE; p.xz*=GR; p.yz*=GV; p.xy*=GI; return p; }
vec4 pinta(vec2 q){ return textureLod(uTexto,q/uTextoTam*.5+.5,0.); }
float mapa(vec3 p){ p=lugar(p); vec2 q=clamp(p.xy,-uTextoTam*.985,uTextoTam*.985); vec4 x=pinta(q); float d=x.r+length(p.xy-q);
  if(uContorno>0.){ float g=mix(.30,.04,uContorno); d=abs(d+g)-g; }
  float k=clamp(-d/.42,0.,1.),h=uGrosor*.5+uVolumen*.6*k*(2.-k)+uRelieve*.34*(dot(x.gba,vec3(.3,.59,.11))-.45)*smoothstep(0.,.10,-d);
  vec2 w=vec2(d,abs(p.z)-max(h,.01)); return min(max(w.x,w.y),0.)+length(max(w,0.))-.02; }
vec4 tinta(vec3 p,vec3 b){ p=lugar(p); vec3 f=pow(pinta(clamp(p.xy,-uTextoTam*.985,uTextoTam*.985)).gba,vec3(exp2(-1.6*uAclara))); f=clamp((mix(vec3(dot(f,vec3(.3,.59,.11))),f,uSatura)-.5)*uContraste+.5,0.,1.); float l=dot(f,vec3(.3,.59,.11)),m=max(f.r,max(f.g,f.b));
  return vec4(mix(f+.17*(1.-m),b*(.35+.85*l),uTinte),.35+.95*l); }`, [.85, .62], .45),

k3rn: M('K3rn', `
uniform float uKern; mat2 GR; void preparar(){ GR=rot(.26*sin(uTg)); }
float mapa(vec3 p){ p.xz*=GR; float e=1.+uKern, d; vec2 q=p.xy-vec2(-1.44*e,0.);
  d=seg(q,vec2(-.28,-.6),vec2(-.28,.6)); d=min(d,seg(q,vec2(-.24,-.04),vec2(.30,.6))); d=min(d,seg(q,vec2(-.06,.14),vec2(.32,-.6)));
  q=p.xy-vec2(-.48*e,0.);
  d=min(d,seg(q,vec2(-.28,.6),vec2(.28,.6))); d=min(d,seg(q,vec2(.28,.6),vec2(-.02,.12))); d=min(d,seg(q,vec2(-.02,.12),vec2(.28,-.12)));
  d=min(d,seg(q,vec2(.28,-.12),vec2(.24,-.46))); d=min(d,seg(q,vec2(.24,-.46),vec2(.02,-.6))); d=min(d,seg(q,vec2(.02,-.6),vec2(-.30,-.54)));
  q=p.xy-vec2(.48*e,0.);
  d=min(d,seg(q,vec2(-.28,-.6),vec2(-.28,.6))); d=min(d,seg(q,vec2(-.28,.6),vec2(.12,.6))); d=min(d,seg(q,vec2(.12,.6),vec2(.28,.42)));
  d=min(d,seg(q,vec2(.28,.42),vec2(.28,.20))); d=min(d,seg(q,vec2(.28,.20),vec2(.12,.02))); d=min(d,seg(q,vec2(.12,.02),vec2(-.28,.02))); d=min(d,seg(q,vec2(.02,.02),vec2(.30,-.6)));
  q=p.xy-vec2(1.44*e,0.);
  d=min(d,seg(q,vec2(-.28,-.6),vec2(-.28,.6))); d=min(d,seg(q,vec2(.28,-.6),vec2(.28,.6))); d=min(d,seg(q,vec2(-.28,.6),vec2(.28,-.6)));
  return extruir(d-.105,p.z,.17); }`, [3., .34]),

lluvia: C('Lluvia', `
void campo(vec2 uv,vec2 cel,inout Salida o){
  for(int k=0;k<3;k++){ float f=float(k),s=h1(cel.x+f*77.),vel=mix(5.,19.,s),lar=mix(12.,38.,h1(cel.x*1.7+f));
    float y=mod(cel.y+uT*vel+s*400.,uGrilla.y+lar+20.*s),c=1.-y/lar;
    if(c>0.&&h1(cel.x*3.1+f*13.)>.42){ c*=c; if(c>o.den){ o.den=c; o.luz=c*(k==0?.95:.5)+step(y,1.)*.8; } } }
  o.g=.5+uv.y*.8; o.cod=1.; }`),

tunel: C('Túnel', `
void campo(vec2 uv,vec2 cel,inout Salida o){ uv+=.09*vec2(sin(uT*.35),cos(uT*.27)); float r=length(uv)+1e-3,z=.42/r,a=atan(uv.y,uv.x)/TAU;
  a+=z*.05+uTg/TAU; float b=z*1.5+uT*.9; vec2 q=vec2(fract(a*16.),fract(b)); vec2 id=vec2(floor(mod(a*16.,16.)),floor(b));
  float l=max(smoothstep(.13,.0,min(q.x,1.-q.x)),smoothstep(.13,.0,min(q.y,1.-q.y))); float pan=step(.72,h2(id))*(.5+.5*sin(uT*2.+h2(id)*9.));
  float n=smoothstep(.04,.42,r); o.den=(l*.8+pan*.75)*n; o.luz=o.den*1.1; o.g=fract(z*.16-uT*.05); o.g=abs(o.g*2.-1.); o.cod=step(l,.3); }`),

cordillera: C('Cordillera', `
float alt(vec2 p){ float v=smoothstep(.4,3.2,abs(p.x)); return (ruido(p*.55)*1.5+ruido(p*1.4)*.5+ruido(p*3.)*.16)*v*1.15; }
void campo(vec2 uv,vec2 cel,inout Salida o){ vec3 ro=vec3(0,1.05,uT*.9),rd=normalize(vec3(uv.x,uv.y-.05,.85)); float t=.6,h=1.; bool dio=false;
  for(int i=0;i<64;i++){ vec3 p=ro+rd*t; h=p.y-alt(p.xz); if(h<.012*t){dio=true;break;} t+=max(h*.55,.02*t); if(t>16.)break; }
  if(dio){ vec3 p=ro+rd*t; vec2 e=vec2(.05,0.); float a=alt(p.xz); vec3 n=normalize(vec3(a-alt(p.xz+e.xy),.05,a-alt(p.xz+e.yx)));
    vec2 q=abs(fract(p.xz*1.6)-.5); float l=smoothstep(.5-.05*t*.35-.05,.5,max(q.x,q.y)); float nie=exp(-t*.13);
    o.den=clamp((.12+.45*max(dot(n,normalize(vec3(-.6,.6,-.3))),0.)+.6*l)*nie*1.2,0.,1.); o.luz=o.den*1.25+.05; o.g=clamp(.95-a*.55,0.,1.); }
  else { vec2 s=uv-vec2(0.,.20); float r=length(s); if(r<.21){ float b=step(.0,sin((s.y+.21)*85.-uT*1.2)+smoothstep(-.12,.12,s.y)*2.); o.den=.85*b; o.luz=b; o.g=.5-s.y*2.2; }
    else { float x=h2(cel); if(x>.988){ o.den=.3; o.luz=.25+.5*sin(uT*2.+x*900.)*.5; o.g=.8; } } } }`),

agujero: C('Agujero negro', `
void campo(vec2 uv,vec2 cel,inout Salida o){ vec3 p=vec3(0.,.95,-6.2),v=normalize(vec3(uv*1.02,1.)); v.yz*=rot(.15); float lz=0.,gg=.0; vec3 c=cross(p,v); float hh=dot(c,c); bool cae=false;
  for(int i=0;i<90;i++){ float r2=dot(p,p),r=sqrt(r2); if(r<.62){cae=true;break;} if(r>9.)break; float dt=.05+.045*r; v+=-1.05*hh*p/(r2*r2*r)*dt; vec3 q=p+v*dt;
    if(q.y*p.y<0.){ vec3 d=mix(p,q,p.y/(p.y-q.y)); float R=length(d.xz); if(R>1.15&&R<3.5){ float a=atan(d.z,d.x); float f=ruido(vec2(R*5.5,sin(a+uTg+3./R)*2.2+uT*.3))*.65+.35*ruido(vec2(R*16.,cos(a+uTg)*2.));
      float b=smoothstep(3.5,1.5,R)*smoothstep(1.12,1.35,R)*(1.+.55*sin(a+3.14))*(.35+f); lz+=b*(1.-min(lz,1.)*.6); gg=max(gg,clamp((R-1.15)/2.1,0.,1.)); } } p=q; }
  if(lz>.02){ o.den=min(lz,1.); o.luz=min(lz*1.25,1.5); o.g=gg; } else if(!cae){ float x=h2(cel); if(x>.985){ o.den=.25; o.luz=.35*(.6+.4*sin(uT*3.+x*700.)); o.g=1.; } } }`),

galaxia: C('Galaxia', `
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 p=uv; p*=rot(.35); p.y*=2.1; float r=length(p),a=atan(p.y,p.x); float e=cos(2.*(a+uTg)+log(r+.02)*5.2);
  float n=ruido(p*9.+7.)*.6+ruido(p*24.)*.4; float b=pow(.5+.5*e,2.2)*exp(-r*2.1)*(.55+n)*1.5+exp(-r*r*70.)*1.4; float x=h2(cel+3.);
  float est=step(1.-.22*exp(-r*1.8)-.008,x)*(.35+.65*abs(sin(uT*1.3+x*400.))); o.den=clamp(max(b,est*.6),0.,1.); o.luz=min(b*1.1+est*.7,1.4); o.g=clamp(r*1.35,0.,1.); }`),

fuego: C('Fuego', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float y=uv.y+.5; vec2 q=vec2(uv.x*3.,y*2.2-uT*1.05); float w=ruido(q*.8+uT*.2)-.5; float n=ruido(q+vec2(w*1.1,0.))*.55+ruido(q*2.3+vec2(w,-uT*.6))*.3+ruido(q*5.-uT*.5)*.15;
  float alto=.62+.22*ruido(vec2(uv.x*2.+uT*.12,uT*.3)); float f=clamp(n*1.9-y/alto*1.0-.28,0.,1.); float ch=step(.9965,h2(floor(vec2(cel.x,cel.y-uT*16.))))*step(y,.95)*(1.-y);
  o.den=max(f,ch); o.luz=.12+f*1.1+ch; if(f<.02&&ch<.01)o.den=0.; o.g=clamp(1.02-f*1.05,0.,1.); }`),

frecuencia: C('Frecuencia', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float gr=uCelda.y/uN*.62; float am=exp(-uv.x*uv.x*9.);
  for(int i=0;i<26;i++){ float f=float(i),b=-.40+f*.028; float h=(ruido(vec2(uv.x*9.+f*7.3,f*3.1+uT*.55))*.7+ruido(vec2(uv.x*26.+f*3.,f+uT*.9))*.3); h=pow(h,1.7)*.27*am+.004*sin(uv.x*50.+f+uT); float y=b+h;
    if(abs(uv.x)<.62&&abs(uv.y-y)<gr){ o.den=.45+h*3.; o.luz=.55+h*3.2; o.g=clamp(1.-h*5.5,0.,1.); return; } if(uv.y<y)return; } }`),

hiperespacio: C('Hiperespacio', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float r=length(uv)+1e-3,a=atan(uv.y,uv.x)/TAU+.5;
  for(int k=0;k<4;k++){ float f=float(k),n=46.+f*34.,s=floor(a*n),h=h2(vec2(s,f*9.+1.)); float v=.25+h*.55,z=fract(h*7.+uT*v*.55); float R=z*z*1.35,L=.03+.30*z*z; float an=abs(fract(a*n)-.5);
    float q=smoothstep(R-L,R,r)*step(r,R)*step(an,.32+.15*z); if(q*z>o.den){ o.den=q*(.25+z); o.luz=q*(.3+z*1.2); o.g=fract(h*3.)*.9; } } o.den=min(o.den,1.); }`),

topografia: C('Topografía', `
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 q=uv*2.3+vec2(uT*.045,-uT*.03); float n=ruido(q)*.62+ruido(q*2.1+uT*.05)*.28+ruido(q*4.3)*.10; float k=n*13.; float l=abs(fract(k)-.5)*2.; float gr=step(3.,mod(floor(k),4.));
  float w=smoothstep(.62-.18*gr,1.,l); float bar=exp(-pow((n-fract(uT*.07)*1.1)*16.,2.)); o.den=max(w*(.45+.45*gr),bar*.65); o.luz=w*(.45+.6*gr)+bar*.8; o.g=clamp((n-.2)*1.55,0.,1.); }`),

plasma: C('Plasma', `
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 p=uv*3.1; p+=.55*vec2(sin(p.y*1.7+uT*.5),cos(p.x*1.5-uT*.42)); p+=.35*vec2(sin(p.y*2.9-uT*.6),cos(p.x*2.7+uT*.33)); float v=.5+.5*sin(p.x*1.6+p.y*1.3+uT*.4); float l=.5+.5*sin((p.x-p.y)*3.2);
  o.den=.08+.92*pow(l,1.3)*(.4+.6*v); o.luz=.30+o.den*.85; o.g=v; }`),

ciudad: C('Ciudad', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float base=-.5;
  for(int k=0;k<4;k++){ float f=float(k),an=10.+3.*f; float x=cel.x+floor(uT*(3.4-f*.9)*1.4)+f*331.; float id=floor(x/an),lx=mod(x,an); float al=(.20+.42*h2(vec2(id,f+2.)))*(.62+f*.17); al=floor(al*uGrilla.y);
    if(cel.y<al&&lx>=1.){ vec2 w=vec2(floor(lx/2.),floor(cel.y/2.)); float en=step(.55,h2(w+id*17.+f*5.)); en*=step(.12,fract(h2(w*3.+id)+uT*.012)); bool ven=mod(lx,2.)<1.&&mod(cel.y,2.)<1.&&cel.y<al-1.; float ate=1.-f*.21; bool bor=lx<2.||lx>=an-1.||cel.y>=al-1.;
      o.den=bor?.42*ate:(ven?en*.95*ate:.0); o.luz=bor?.30*ate:(ven?en*ate*1.1:0.); o.g=ven&&!bor?fract(h2(w+id)*.6):.55+f*.13; if(o.den<.04){o.den=.0;} return; } }
  vec2 m=uv-vec2(.42,.26); float r=length(m); if(r<.11){ o.den=.35+.5*ruido(m*22.); o.luz=.8; o.g=.05; } else if(h2(cel)>.991){ o.den=.25; o.luz=.4; o.g=.9; } }`),

ondas: C('Interferencia', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float s=0.; for(int i=0;i<4;i++){ float f=float(i); vec2 c=.52*vec2(sin(uT*.17+f*1.9)*1.35,cos(uT*.21+f*2.6)*.75); float d=length(uv-c); s+=sin(d*46.-uT*2.4)*exp(-d*1.3); }
  float v=.5+.5*s*.62; o.den=pow(clamp(v,0.,1.),2.4); o.luz=o.den*1.2; o.g=clamp(.5+.42*sin(length(uv)*4.-uT*.35)+s*.1,0.,1.); }`),

oceano: C('Océano', `
float ola(vec2 p){ return .5*sin(p.x*.9+uT*.8)+.32*sin(p.x*1.7-p.y*1.1+uT*1.25)+.2*sin(p.y*2.6+uT*1.6)+.35*(ruido(p*1.3+uT*.35)-.5); }
void campo(vec2 uv,vec2 cel,inout Salida o){ float hz=.13; if(uv.y<hz){ float z=.42/(hz-uv.y+.015); vec2 p=vec2(uv.x*z*1.6,z*1.5); float h=ola(p),k=ola(p+vec2(.0,.22)); float cr=smoothstep(.02,.5,h-k+.12*h); float ate=exp(-z*.035); float lun=exp(-pow(uv.x*(3.2-uv.y*2.),2.))*smoothstep(.05,.5,h-k+.25);
    o.den=clamp(.10+cr*.62*ate+lun*.6,0.,1.); o.luz=.14+cr*.75+lun*.8; o.g=clamp(.9-cr*.45-lun*.6,0.,1.); }
  else { float r=length(uv-vec2(0.,.30)); if(r<.105){ o.den=.95; o.luz=1.15; o.g=0.; } else if(h2(cel)>.988){ o.den=.25; o.luz=.2+.4*abs(sin(uT+h2(cel)*800.)); o.g=.6; } } }`),
};
})(typeof window !== 'undefined' ? window : globalThis);
