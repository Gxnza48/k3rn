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

// --- Tanda 1.6.0
regalo: M('Regalo', `
mat2 GR,G2; float SAL; void preparar(){ GR=rot(uTg); G2=rot(.34); SAL=.20*pow(max(0.,sin(uT*1.1)),6.); }
vec3 lugar(vec3 p){ p.yz*=G2; p.xz*=GR; p.y+=.12; return p; }
float mapa(vec3 p){ p=lugar(p); vec2 c=abs(p.xz); float ci=min(c.x,c.y)<.15?.025:0.; float d=caja(p-vec3(0,-.42,0),vec3(.70,.50,.70)+ci)-.02; p.y-=SAL; d=min(d,caja(p-vec3(0,.22,0),vec3(.78,.13,.78)+ci)-.02);
  vec3 q=vec3(abs(p.x)-.33,p.y-.62,p.z); q.xy*=rot(.45); float m=length(vec2(length(q.xy*vec2(.78,1.25))-.21,max(abs(q.z)-.10,0.)))-.055; d=min(d,m*.8); return min(d,length((p-vec3(0,.50,0))*vec3(1.,1.1,1.))-.14); }
vec4 tinta(vec3 p,vec3 b){ p=lugar(p); vec2 c=abs(p.xz); float l=p.y-SAL; bool ci=l>.40||min(c.x,c.y)<.15; return ci?vec4(uC0,1.25):vec4(mix(uC2,uC3,.5-.5*p.y)+uC1*.12,.62); }`, [.48, .50], .7),

muneco: M('Muñeco de nieve', `
mat2 GR,G2; void preparar(){ GR=rot(.75*sin(uTg)); G2=rot(.05*sin(uT*1.4)); }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
vec3 lugar(vec3 p){ p.xz*=GR; p.xy*=G2; p.y+=.10; return p; }
float mapa(vec3 p){ p=lugar(p); float d=smin(smin(length(p-vec3(0,-.80,0))-.62,length(p-vec3(0,.04,0))-.45,.08),length(p-vec3(0,.68,0))-.33,.05); float r=length(p.xz);
  d=min(d,max(r-.42,abs(p.y-1.03)-.03)-.015); d=min(d,max(r-.27,abs(p.y-1.24)-.22)-.015); d=min(d,length(vec2(r-.31,p.y-.40))-.085); d=min(d,cap(p,vec3(.20,.36,-.26),vec3(.27,-.02,-.46),.085));
  vec3 z=p-vec3(0,.66,-.32); float t=clamp(-z.z/.40,0.,1.); d=min(d,(length(z-vec3(0,0,-.40*t))-.075*(1.-t)-.008)*.8); vec3 s=vec3(abs(p.x),p.yz); d=min(d,length(s-vec3(.125,.755,-.315))-.055); for(int i=0;i<3;i++){ float y=.24-.19*float(i); d=min(d,length(p-vec3(-.04,y,-.05-sqrt(max(.0,.2025-(y-.04)*(y-.04)))+.05))-.052); }
  d=min(d,cap(s,vec3(.40,.14,0),vec3(.86,.46+.10*sin(uT*2.2+sign(p.x)),-.06),.035)); return min(d,cap(s,vec3(.72,.37,-.03),vec3(.84,.24,-.10),.028)); }
vec4 tinta(vec3 p,vec3 b){ vec3 q=lugar(p); float r=length(q.xz); vec3 s=vec3(abs(q.x),q.yz); if(q.y>.975)return abs(q.y-1.12)<.055?vec4(uC2,1.):vec4(uC3,.55); if(length(q.xy-vec2(0,.66))<.10&&q.z<-.33)return vec4(uC1,1.5); if(length(s.xy-vec2(.125,.755))<.066&&q.z<-.2)return vec4(uC3,.12);
  if(abs(q.y-.40)<.095&&r<.41||length(q.xy-vec2(.235,.17)-vec2(-.18,1.)*clamp(dot(q.xy-vec2(.235,.17),vec2(-.18,1.)),-.21,.2))<.09&&q.z<-.25)return vec4(uC2,1.1); for(int i=0;i<3;i++) if(q.z<-.2&&length(q.xy-vec2(-.04,.24-.19*float(i)))<.056)return vec4(uC3,.10); if(s.x>.48&&q.y>.05)return vec4(uC1,.55); return vec4(uC0,1.15); }`, [.46, .50], .7),

baston: M('Bastón de caramelo', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(.20); }
vec3 lugar(vec3 p){ p.xy*=G2; p.xz*=GR; return p; }
float mapa(vec3 p){ p=lugar(p); vec2 c=p.xy-vec2(0,.58); float e=c.y>0.?abs(length(c)-.44):min(length(vec2(c.x-.44,max(0.,-c.y-1.80))),length(vec2(c.x+.44,max(0.,-c.y-.22)))); return length(vec2(e,p.z))-.19; }
vec4 tinta(vec3 p,vec3 b){ p=lugar(p); vec2 c=p.xy-vec2(0,.58); float s,l; if(c.y>0.){ s=-atan(c.y,c.x)*.44; l=length(c)-.44; } else if(c.x>0.){ s=-c.y; l=c.x-.44; } else { s=-1.382+c.y; l=-c.x-.44; } float f=fract(s*1.75+atan(p.z,l)/TAU-uT*.12); return f<.42?vec4(uC2,.62):f<.50||f>.92?vec4(uC1,.9):vec4(uC0,1.25); }`, [.40, .50], .8),

pelota: M('Pelota', `
mat2 GR,G2; float BOT; void preparar(){ GR=rot(uTg); G2=rot(.42+.25*sin(uTg)); float x=fract(uT*.55); BOT=1.1*x*(1.-x)-.20; }
vec3 lugar(vec3 p){ p.y-=BOT; p.yz*=G2; p.xz*=GR; return p; }
// Balon clasico: 12 pentagonos y 20 hexagonos. El plano que el rayo toca primero dice en que gajo esta.
void caras(vec3 n,out float a,out float b,out float pe){ n=abs(n); const float F=1.618034; a=b=pe=0.; for(int i=0;i<3;i++){ vec3 m=i==0?n:i==1?n.yzx:n.zxy; float v[5]; v[0]=dot(m,vec3(0,1,F))*.525731/2.32744; v[1]=dot(m,vec3(0,-1,F))*.525731/2.32744; v[2]=dot(m,vec3(1.,1.,1.))*.577350/2.26728; v[3]=dot(m,vec3(0,1./F,F).yxz)*.577350/2.26728; v[4]=dot(m,vec3(0,-1./F,F).yxz)*.577350/2.26728;
    for(int k=0;k<5;k++){ if(k==2&&i>0)continue; if(v[k]>a){ b=a; a=v[k]; pe=k<2?1.:0.; } else if(v[k]>b)b=v[k]; } } }
float mapa(vec3 p){ return length(p-vec3(0,BOT,0))-1.02; }
vec4 tinta(vec3 p,vec3 b){ float a,c,pe; caras(normalize(lugar(p)),a,c,pe); float j=smoothstep(.004,.014,a-c); return pe>.5?vec4(mix(uC1,uC2,.5+.4*p.y),mix(.9,.20,j)):vec4(mix(uC1,uC0,j),mix(.16,1.2,j)); }`, [.48, .50], .95),

guitarra: M('Guitarra', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(-.42); }
vec3 lugar(vec3 p){ p.xy*=G2; p.xz*=GR; p.y+=.05; return p; }
float cuerpo(vec2 p){ float d=smin(length((p-vec2(0,-.98))*vec2(.88,1.))-.42,length((p-vec2(.0,-.52))*vec2(1.,1.))-.31,.22); d=smin(d,seg(p,vec2(.20,-.45),vec2(.36,-.10))-.085,.10); d=smin(d,seg(p,vec2(-.20,-.50),vec2(-.33,-.22))-.085,.10); return smax(d,-(length(p-vec2(0,-.06))-.15),.06); }
float mapa(vec3 p){ p=lugar(p); float d=extruir(cuerpo(p.xy)+.02,p.z,.085); d=min(d,caja(p-vec3(0,.36,-.10),vec3(.075,.86,.035))-.012); vec2 h=p.xy-vec2(.02,1.34); h.x-=.10*h.y; d=min(d,extruir(caja2(h,vec2(.095,.17))-.03,p.z+.07,.02)); d=min(d,length(vec3(abs(h.x)-.17,mod(h.y+.14,.11)-.055,p.z+.07)*vec3(.7,1.,1.))-.032+step(.16,abs(h.y))*9.);
  d=min(d,min(caja(p-vec3(0,-.62,-.13),vec3(.17,.045,.02)),caja(p-vec3(0,-.82,-.13),vec3(.17,.045,.02)))-.012); d=min(d,caja(p-vec3(0,-1.06,-.13),vec3(.15,.035,.025))-.01); return min(d,length(p-vec3(.26,-1.10,-.12))-.045); }
vec4 tinta(vec3 p,vec3 b){ vec3 q=lugar(p); if(q.z<-.10&&abs(q.x)<.20&&q.y<-.55)return vec4(uC3,q.y>-.95?.30:.9); if(q.y>1.14)return vec4(uC1,.8); if(abs(q.x)<.095&&q.y>-.48&&q.z<-.04){ float tr=smoothstep(.022,.0,abs(mod(q.y,.135)-.0675)); return vec4(uC0,mix(.42,1.2,tr)); } return vec4(mix(uC1,uC2,clamp(length(q.xy-vec2(0,-.8))*1.7,0.,1.)),1.); }`, [.52, .50], .7),

robot: M('Robot', `
mat2 GR,G2; float PAR; void preparar(){ GR=rot(.80*sin(uTg)); G2=rot(.10*sin(uT*.9)); float b=fract(uT*.27); PAR=1.-.92*smoothstep(0.,.015,b)*(1.-smoothstep(.03,.045,b)); }
vec3 lugar(vec3 p){ p.xz*=GR; return p; }
float mapa(vec3 p){ p=lugar(p); float d=caja(p-vec3(0,-1.12,0),vec3(.62,.24,.30))-.10; d=min(d,length(vec3(max(abs(p.x)-.70,0.),p.y+1.06,p.z))-.0+9.); d=min(d,length(vec3(abs(p.x)-.80,p.y+1.10,p.z))-.22); d=min(d,max(length(p.xz)-.17-.025*sin(p.y*50.),abs(p.y+.74)-.16)); p.xy*=G2; p.y-=.02; float c=caja(p,vec3(.66,.52,.46))-.10; vec3 s=vec3(abs(p.x),p.yz);
  c=max(c,-caja(p-vec3(0,.06,-.58),vec3(.56,.36,.05))+.02); d=min(d,c); d=min(d,max(length(s.xy-vec2(.27,.14)*vec2(1.,1.))-.0,0.)+9.); vec3 e=s-vec3(.27,.14,-.53); e.y/=PAR; d=min(d,(length(e*vec3(1.,1.,2.))-.135)*.5*PAR); d=min(d,caja(p-vec3(0,-.19,-.53),vec3(.26,.045,.03))-.01);
  d=min(d,max(length(s.yz-vec2(.02,0))-.19,abs(s.x-.82)-.06)-.015); d=min(d,max(length(p.xz)-.035,abs(p.y-.78)-.18)); return min(d,length(p-vec3(0,1.02,0))-.11); }
vec4 tinta(vec3 p,vec3 b){ vec3 q=lugar(p); if(q.y>-.60)q.xy*=G2; q.y-=.02; vec3 s=vec3(abs(q.x),q.yz); if(q.y>.92)return vec4(uC2,.5+1.6*step(.5,fract(uT*.9))); if(s.x<.57&&abs(q.y-.06)<.38&&q.z<-.44){ if(length((s.xy-vec2(.27,.14))/vec2(1.,max(PAR,.3)))<.145)return vec4(uC0,2.6); if(abs(q.y+.19)<.07&&s.x<.28)return vec4(uC1,.5+1.5*step(.35,fract(q.x*9.))*(.5+.5*sin(uT*9.+floor(q.x*9.)*2.))); return vec4(uC3,.10); } return vec4(mix(uC1,uC3,clamp(.45-.5*q.y,0.,1.)),.85); }`, [.52, .50], .7),

ovni: M('Ovni', `
mat2 GR,G2; float SU; void preparar(){ GR=rot(uTg); G2=rot(.09*sin(uT*1.1)); SU=fract(uT*.11); }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
vec3 nave(vec3 p){ p.y-=.70; p.xy*=G2; p.yz*=rot(.26); return p; }
vec3 vaca(vec3 p){ p.y-=mix(-1.32,.40,SU); p/=1.-.65*smoothstep(.65,1.,SU); p.xy*=rot(.5*sin(uT*1.3)); p.xz*=rot(uT*.5*6.2831853/4.+.6); return p; }
float mapa(vec3 p){ vec3 q=nave(p); float r=length(q.xz); float d=(length(vec3(q.x,q.y*3.6,q.z))-1.12)*.42; d=min(d,length(vec2(r-1.02,q.y))-.055); d=min(d,length(q-vec3(0,.16,0))-.42); float a=atan(q.z,q.x)+uTg,k=TAU/10.; a=mod(a,k)-k*.5; d=min(d,length(vec3(r*cos(a)-.80,q.y+.18,r*sin(a)))-.075);
  float rb=length(p.xz),y=p.y; if(y<.45){ float w=.26+.42*(.45-y)/1.9; float an=mod(y+uT*.28,.27)-.135; float R=w; d=min(d,max(length(vec2(rb-R,an))-.020,-1.5-y)); }
  vec3 v=vaca(p); float e=1.-.65*smoothstep(.65,1.,SU); vec3 s=vec3(abs(v.x),v.y,abs(v.z)); float c=caja(v,vec3(.17,.085,.075))-.04; c=min(c,caja(v-vec3(-.27,.10,0),vec3(.06,.055,.045))-.025); c=min(c,cap(s,vec3(.15,-.08,.07),vec3(.17,-.25,.07),.028)); return min(d,c*e*.8); }
vec4 tinta(vec3 p,vec3 b){ vec3 q=nave(p); float r=length(q.xz); if(p.y<.44&&length(p.xz)<1.2){ vec3 v=vaca(p); if(caja(v,vec3(.40,.30,.15))<0.)return vec4(uC0,step(.5,ruido(v.xy*9.+3.))*.9+.25); return vec4(uC1,1.1); } if(q.y>.12&&r<.44)return vec4(uC1,1.1); if(q.y<-.08&&abs(r-.80)<.12)return vec4(uC0,2.); return vec4(mix(uC2,uC3,clamp(.5-q.y*2.,0.,1.)),.75); }`, [.52, .50], .7),

avioncito: M('Avión de papel', `
mat2 GR,G2,G3; void preparar(){ GR=rot(uTg); G2=rot(.30*sin(uTg*2.)); G3=rot(-.38+.10*sin(uT*1.2)); }
float d2(vec3 v){ return dot(v,v); }
float tri(vec3 p,vec3 a,vec3 b,vec3 c){ vec3 ba=b-a,pa=p-a,cb=c-b,pb=p-b,ac=a-c,pc=p-c,n=cross(ba,ac); return sqrt((sign(dot(cross(ba,n),pa))+sign(dot(cross(cb,n),pb))+sign(dot(cross(ac,n),pc))<2.)?min(min(d2(ba*clamp(dot(ba,pa)/d2(ba),0.,1.)-pa),d2(cb*clamp(dot(cb,pb)/d2(cb),0.,1.)-pb)),d2(ac*clamp(dot(ac,pc)/d2(ac),0.,1.)-pc)):dot(n,pa)*dot(n,pa)/d2(n)); }
vec3 lugar(vec3 p){ p.y-=.06*sin(uT*1.6); p.yz*=G3; p.xz*=GR; p.xy*=G2; return p; }
float mapa(vec3 p){ p=lugar(p); p.x=abs(p.x); vec3 n=vec3(0,0,-1.45); return min(tri(p,n,vec3(1.02,.20,1.0),vec3(.11,.04,1.0)),tri(p,n,vec3(.11,.04,1.0),vec3(0,-.46,.92)))-.020; }
vec4 tinta(vec3 p,vec3 b){ p=lugar(p); float x=abs(p.x),l=(p.z+1.45)/2.45; float pl=smoothstep(.035,.0,abs(x/max(l,.05)-.52)); return vec4(mix(mix(uC0,uC1,l*.6),uC2,step(p.y,.0-.02)*.8),.95-.55*pl); }`, [.52, .46], .85),

pulpo: M('Pulpo', `
mat2 GR,G2; void preparar(){ GR=rot(.70*sin(uTg)); G2=rot(.07*sin(uT*.8)); }
float cap(vec2 p,vec2 a,vec2 b,float r){ return seg(p,a,b)-r; }
vec3 lugar(vec3 p){ p.y-=.06*sin(uT*1.2); p.xy*=G2; p.xz*=GR; return p; }
float mapa(vec3 p){ p=lugar(p); vec3 c=p-vec3(0,.62,.10); float d=length(c*vec3(1.,.82,1.))-.60; d=smin(d,length((p-vec3(0,.02,0))*vec3(1.,1.15,1.))-.42,.25); vec3 s=vec3(abs(p.x),p.yz); d=smin(d,length(s-vec3(.27,.14,-.35))-.16,.05);
  const float k=TAU/8.; float a=atan(p.z,p.x)+k*.5,id=floor(a/k); a=mod(a,k)-k*.5; float r=length(p.xz),f=id*1.7+uT*1.5; vec3 t=vec3(r*cos(a),p.y,r*sin(a)-.10*sin(f+r*3.)*r); float w=.11*sin(f),w2=.16*sin(f-1.1); vec2 q0=vec2(.20,-.12),q1=vec2(.52,-.50+w*.4),q2=vec2(.76,-.92+w),q3=vec2(1.10,-1.02+w2),q4=vec2(1.26,-.76+w2*1.3);
  float e=min(min(length(vec2(cap(t.xy,q0,q1,0.),t.z))-.155,length(vec2(cap(t.xy,q1,q2,0.),t.z))-.120),min(length(vec2(cap(t.xy,q2,q3,0.),t.z))-.088,length(vec2(cap(t.xy,q3,q4,0.),t.z))-.058)); return smin(d,e,.12); }
vec4 tinta(vec3 p,vec3 b){ p=lugar(p); vec3 s=vec3(abs(p.x),p.yz); float o=length(s.xy-vec2(.27,.14)); if(p.z<-.42&&o<.13)return o<.058||abs(s.y-.14)<.022?vec4(uC3,.10):vec4(uC0,1.7); float m=smoothstep(.62,.70,ruido(p.xy*5.+p.z*3.)); return vec4(mix(mix(uC1,uC2,clamp(.45-p.y*.6,0.,1.)),uC3,m*.6),1.); }`, [.52, .50], .55),

casete: M('Casete', `
mat2 GR,G2,RE; void preparar(){ GR=rot(.95*sin(uTg)); G2=rot(.12*sin(uTg*2.)); RE=rot(-uT*1.6); }
vec3 lugar(vec3 p){ p.xz*=GR; p.xy*=G2; return p; }
float mapa(vec3 p){ p=lugar(p); float d=caja(p,vec3(1.22,.76,.11))-.05; vec2 z=vec2(abs(p.x),p.y); float tp=caja2(p.xy-vec2(0,-.66),vec2(.72-.12*(p.y+.66)*-1.,.15)); d=min(d,extruir(tp,p.z,.19)); vec2 h=vec2(p.x-sign(p.x)*.46,p.y-.05); d=max(d,-(length(h)-.20)); h*=RE; float k=TAU/6.,a=mod(atan(h.y,h.x)+k*.5,k)-k*.5,l=length(h); d=min(d,max(max(abs(l-.165)-.03,abs(p.z)-.12),-9.)); d=min(d,caja(vec3(l*cos(a)-.12,l*sin(a),p.z),vec3(.035,.022,.12))); return max(d,-max(length(vec2(z.x-.40,z.y+.66))-.05,-p.z-1.)); }
vec4 tinta(vec3 p,vec3 b){ p=lugar(p); float f=step(p.z,-.10)+step(.10,p.z); vec2 h=vec2(p.x-sign(p.x)*.46,p.y-.05); if(length(h)<.205)return vec4(uC0,1.3); if(f<.5)return vec4(uC3,.7); if(caja2(p.xy-vec2(0,.05),vec2(.74,.25))<0.)return caja2(p.xy-vec2(0,.05),vec2(.20,.14))<0.?vec4(uC3,.16):vec4(uC3,.42); if(caja2(p.xy-vec2(0,.14),vec2(1.06,.50))<0.){ if(p.y>.36)return abs(p.y-.46)<.022||abs(p.y-.57)<.022?vec4(uC3,.22):vec4(uC0,1.25); return vec4(mix(uC1,uC2,step(-.10,-p.y)*.5+step(.20,-p.y)*.5),1.15); } return vec4(mix(uC3,uC2,.25),.42); }`, [.60, .46], .75),

ancla: M('Ancla', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(.16*sin(uT*.9)); }
float mapa(vec3 p){ p.xy*=G2; p.xz*=GR; float d=max(length(p.xz)-.115,abs(p.y+.06)-.92); d=min(d,length(vec2(length(p.xy-vec2(0,1.10))-.20,p.z))-.070); float x=abs(p.x); d=min(d,length(vec2(length(vec2(max(x-.50,0.),p.y-.62)),p.z))-.085); d=min(d,length(vec3(x-.54,p.y-.62,p.z))-.125);
  vec2 q=vec2(x,p.y+.16); float a=atan(q.x,-q.y),l=length(q); float g=.135-.03*a; float e=a<1.18?abs(l-.92):length(q-.92*vec2(sin(1.18),-cos(1.18))); d=smin(d,length(vec2(e,p.z))-g,.06); vec2 u=q-vec2(.86,-.33); u*=rot(.32); float t=dot(vec2(abs(u.x),u.y-.36),vec2(.86,.50)); float pu=max(t,-u.y-.05); return min(d,extruir(pu*.95,p.z,.075)); }`, [.48, .50], .7),

corona: M('Corona', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(.24); }
vec3 lugar(vec3 p){ p.yz*=G2; p.xz*=GR; p.y+=.10; return p; }
float mapa(vec3 p){ p=lugar(p); const float k=TAU/7.; float r=length(p.xz),a=mod(atan(p.z,p.x),k)-k*.5,h=1.-abs(a)/(k*.5),R=.86+.13*(p.y+.6); float al=-.16+.86*h; float d=max(max(abs(r-R)-.045,-.62-p.y),(p.y-al)*.55); d=min(d,length(vec3(r*cos(a)-(.86+.17),p.y-.76,r*sin(a)))-.095); d=min(d,length(vec2(r-.87,(p.y+.62)*.8))-.085); d=min(d,length(vec2(r-.92,p.y+.24))-.045);
  float b=mod(atan(p.z,p.x)+k*.5,k)-k*.5; d=min(d,length(vec3(r*cos(b)-.90,p.y+.43,r*sin(b))*vec3(1.,1.,.8))-.095); return min(d,length(vec3(r*cos(a)-.97,(p.y-.10)*.75,r*sin(a)))-.085); }
vec4 tinta(vec3 p,vec3 b){ p=lugar(p); const float k=TAU/7.; float r=length(p.xz),a=mod(atan(p.z,p.x),k)-k*.5,c=mod(atan(p.z,p.x)+k*.5,k)-k*.5; if(r>.9&&(length(vec2(a*.95,p.y-.10))<.12||length(vec2(c*.9,p.y+.43))<.11))return vec4(mix(uC3,vec3(1),.12),.9+.9*pow(.5+.5*sin(uT*2.+p.x*4.),4.)); return vec4(mix(uC0,uC2,clamp(.45-p.y*.7,0.,1.)),r<.84?.45:1.05); }`, [.50, .46], .6),

nevada: C('Nevada', `
float loma(float x,float s,float a){ return (ruido(vec2(x*2.1+s,s))-.5)*a+(ruido(vec2(x*6.+s,s+4.))-.5)*a*.22; }
void campo(vec2 uv,vec2 cel,inout Salida o){ float v=.02,g=.6; vec2 lu=uv-vec2(.52,.27); float rl=length(lu); if(rl<.085){ v=.95-.35*ruido(uv*38.); g=0.; } else { v=max(v,.30*exp(-(rl-.085)*13.)); g=mix(.1,.75,smoothstep(.08,.35,rl)); if(h2(cel+5.)>.992){ v=.3+.4*abs(sin(uT*.9+h2(cel)*40.)); g=.2; } }
  float y1=-.02+loma(uv.x,3.,.26); if(uv.y<y1){ v=.10+.16*smoothstep(.10,.0,y1-uv.y); g=.85; }
  for(int i=0;i<2;i++){ float f=float(i),esc=i==0?.125:.27,x=uv.x/esc+f*3.7,id=floor(x),fx=fract(x)-.5; float cx=(id+.5-f*3.7)*esc,su=(i==0?-.13:-.36)+loma(cx,9.+f*8.,.10),q=h1(id+f*31.); vec2 p=vec2(uv.x-cx,uv.y-su)/esc; float lo=(i==0?-.13:-.36)+loma(uv.x,9.+f*8.,.10);
    if(q<.50){ float al=1.15+.7*h1(id+2.),t=clamp(p.y/al,0.,1.),pi=fract(t*3.2); float an=(1.-t)*.42*(.62+.38*(1.-pi)); if(p.y>-.1&&p.y<al&&abs(p.x)<an){ bool nv=pi>.62&&abs(p.x)<an*.95; v=nv?.70:.16+.12*h2(cel); g=nv?.25:.95; if(!nv&&h2(cel+9.)>.93){ v=.5+.6*abs(sin(uT*1.7+h2(cel)*60.)); g=0.; } } }
    else if(q<.78){ float te=.58+.42*(1.-abs(p.x)/.46); if(abs(p.x)<.36&&p.y>-.1&&p.y<.60){ v=.16; g=.95; vec2 w=vec2(abs(p.x)-.16,p.y-.32); if(max(abs(w.x),abs(w.y)*.9)<.10){ v=1.05+.12*sin(uT*3.+id*5.); g=0.; } } if(abs(p.x)<.46&&p.y>=.56&&p.y<te){ v=.74; g=.25; } if(abs(p.x-.24)<.055&&p.y>.6&&p.y<1.02){ v=.3; g=.9; }
      vec2 hu=p-vec2(.24+.16*sin(p.y*2.6-uT*1.3)*(p.y-1.),1.); if(hu.y>0.&&hu.y<1.5){ float s=smoothstep(.10+.13*hu.y,.0,abs(hu.x))*(1.-hu.y/1.5)*.42; if(s>v){ v=s; g=.6; } } }
    if(uv.y<lo){ v=(i==0?.34:.52)+.20*ruido(uv*vec2(30.,60.))+.25*smoothstep(.02,.0,lo-uv.y); g=i==0?.5:.28; } }
  for(int k=0;k<4;k++){ float f=float(k),e=mix(46.,13.,f/3.); vec2 q=uv*e+vec2(sin(uT*.5+f*2.)*.8+uT*.35*(1.+f*.3),uT*(1.5+f*.45)); vec2 n=floor(q),r=fract(q)-.5; float a=h2(n+f*19.); if(a>.80){ vec2 c=(vec2(h2(n+3.),h2(n+8.))-.5)*.5; float s=smoothstep(.22+.05*f,.05,length(r-c)); if(s>.1){ v=max(v,s*(.55+.18*f)); g=mix(g,.34,s); } } }
  o.den=clamp(v,0.,1.); o.luz=v*1.15; o.g=clamp(g,0.,1.); }`),

circuito: C('Circuito', `
float pista(vec2 p,float s,out float id,out float a){ vec2 n=floor(p),f=fract(p); float h=h2(n+s); if(h>.5)f.x=1.-f.x; vec2 q=f.x+f.y>1.?1.-f:f; float al=(f.x+f.y>1.?-1.:1.)*(h>.5?-1.:1.)*(mod(n.x+n.y,2.)*2.-1.); id=h; float l=length(q); a=al*atan(q.y,q.x)/(TAU*.25); q=abs(q); return abs(max(max(q.x,q.y),(q.x+q.y)*.70711)-.5)+l*0.; }
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 p=uv*8.5+vec2(uT*.12,uT*.05); float id,a; float d=pista(p,1.,id,a); float px=8.5*uCelda.y/uN; float l=smoothstep(.055+px*.5,.02,d); vec2 n=floor(p); float pu=fract(a*.5-uT*.55+h2(floor(p*.34))*3.); float b=pow(pu,9.)*1.5; float v=l*(.30+b),g=.55+.35*id-.5*pow(pu,9.);
  vec2 e=vec2(fract(p.x)-.5,fract(p.y)); e.y=min(e.y,1.-e.y); vec2 u=vec2(fract(p.y)-.5,fract(p.x)); u.y=min(u.y,1.-u.y); float r=min(length(e),length(u)); float z=h2(floor(p+vec2(0,.5))+77.); if(length(e)<.17&&z>.80){ float t=smoothstep(.17,.13,length(e))*smoothstep(.03,.07,length(e)); v=max(v,t*(.55+.5*sin(uT*2.+z*90.))); g=.08; }
  vec2 cn=floor(p/6.),cf=(fract(p/6.)-.5)*6.; if(h2(cn+4.)>.45){ float c=caja2(cf,vec2(1.05,.80)); if(c<.0){ v=.10; g=.9; if(c>-.10){ v=.75; g=.2; } vec2 m=floor(cf*vec2(5.5,3.4)); if(c<-.24&&fract(cf.y*3.4)>.35&&h2(m+cn*7.+floor(uT*1.5+h2(vec2(m.y,cn.x))*5.))>.42){ v=.80; g=.10; } } else if(cf.y*cf.y<1.05&&abs(cf.x)<1.0&&fract(cf.x*2.6)<.42){ v=.65; g=.25; } }
  o.den=clamp(v,0.,1.); o.luz=v*1.25; o.g=clamp(g,0.,1.); }`),

eclipse: C('Eclipse', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float r=length(uv),a=atan(uv.y,uv.x),R=.215; if(r<R-.004){ float b=.09*smoothstep(R-.05,R,r); o.den=b>.05?.08:0.; o.luz=b; o.g=.9; return; } vec2 d=uv/r; float t=uT*.10; float n=ruido(d*3.1+vec2(t,-t*.7))*.6+ruido(d*8.+vec2(-t*1.3,t)+3.)*.28+ruido(d*21.+vec2(t*2.,r*3.-uT*.35))*.16; float x=(r-R)/(.10+.58*n*n); float co=exp(-x*1.9)*(.55+.75*n); float hi=.35*smoothstep(.45,.9,ruido(vec2(a*9.,r*7.-uT*.5)))*exp(-(r-R)*5.);
  float an=exp(-pow((r-R-.006)/.010,2.))*.9; float pr=exp(-pow((r-R-.018)/.022,2.))*smoothstep(.62,.80,ruido(d*5.5+vec2(uT*.06,9.))); vec2 q=uv-R*1.01*vec2(cos(.72+.05*sin(uT*.2)),sin(.72+.05*sin(uT*.2))); float l=length(q),di=.0016/(l*l+.0007)*(.85+.15*sin(uT*1.7)); di+=.35*smoothstep(.007,.0,abs(q.y+q.x*.0))*exp(-abs(q.x)*8.)+.35*smoothstep(.007,.0,abs(q.x))*exp(-abs(q.y)*11.);
  float v=co*.80+hi*co+an*.7+pr*.9+min(di,1.6); if(v<.09&&h2(cel)>.985){ o.den=.35; o.luz=.25+.4*abs(sin(uT+h2(cel)*300.)); o.g=.3; return; } o.den=clamp(v,0.,1.); o.luz=v*1.15; o.g=clamp(.12+(r-R)*2.1-an*.2-min(di,1.)*.5+pr*.45,0.,1.); }`),

medusas: C('Medusas', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float v=0.,g=.8; float ra=pow(max(0.,ruido(vec2(uv.x*3.2+uv.y*1.1+uT*.05,uT*.12))),3.)*smoothstep(-.4,.5,uv.y)*.42; v=ra; g=.75;
  for(int i=0;i<7;i++){ float f=float(i),e=mix(.055,.150,h1(f+2.)),z=(h1(f+2.)*.6+.4),ve=mix(.035,.075,h1(f+5.)),ci=uT*ve+h1(f*3.1),k=floor(ci); float pu=uT*(1.7-.7*h1(f+2.))+f*2.,la=.5+.5*sin(pu); vec2 c=vec2((h1(f*7.3+k*1.7)-.5)*1.55+.05*sin(uT*.4+f),mix(-.85,.95,fract(ci))+.012*sin(pu-.8)); vec2 p=(uv-c)/e; p.x-=.10*sin(uT*.6+f)*p.y; float an=1.12-.22*la,al=.78+.24*la;
    if(abs(p.x)>1.6||p.y>1.4||p.y<-4.6)continue; vec2 q=vec2(p.x/an,p.y/al); float r=length(q),bo=-.10+.07*sin(p.x*13.); if(p.y>bo&&r<1.){ float s=.20+.75*smoothstep(.70,1.,r)+.35*pow(abs(cos(q.x*8./(.35+sqrt(max(0.,1.-q.y*q.y))))),6.)*(1.-r)+.3*exp(-dot(p-vec2(0,.35),p-vec2(0,.35))*9.); s=s*z; if(s>v){ v=s; g=.05+.5*(1.-r)+.12*f/7.; } }
    else if(p.y<=bo){ float h=-p.y; for(int j=0;j<5;j++){ float x=(float(j)-2.)*.36*an,on=.16*sin(h*2.1-uT*2.2+float(j)*1.3+f)*min(h,1.4); float lar=j==2?2.7:j==1||j==3?4.2:3.4; float w=(j==2?.20:.075)+uCelda.x/uN/e*.35; float s=smoothstep(w,w*.35,abs(p.x-x*(1.-.10*h)-on))*(1.-h/lar)*.75*z; if(h<lar&&s>v){ v=s; g=.35+.16*h; } } } }
  if(v<.07&&h2(cel+floor(vec2(0.,uT*1.3)))>.988){ v=.3; g=.4; } o.den=clamp(v,0.,1.); o.luz=v*1.2; o.g=clamp(g,0.,1.); }`),

// --- Tanda 1.7.0: con estas la coleccion llega a cien
gato: M('Gato', `
mat2 GR,G2; float PES; void preparar(){ GR=rot(.85*sin(uTg)); G2=rot(.10*sin(uT*.8)); float b=fract(uT*.21); PES=1.-.94*smoothstep(0.,.015,b)*(1.-smoothstep(.035,.05,b)); }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
vec3 lugar(vec3 p){ p.xz*=GR; p.y+=.06; return p; }
vec3 cabe(vec3 p){ p-=vec3(0,.62,-.22); p.xy*=G2; return p; }
float mapa(vec3 p){ p=lugar(p); vec3 s=vec3(abs(p.x),p.yz); float d=length((p-vec3(0,-.62,.16))*vec3(1.,.86,.92))-.56; d=smin(d,length((p-vec3(0,-.10,-.04))*vec3(1.08,.80,1.))-.38,.22); d=smin(d,length((s-vec3(.36,-.86,.02))*vec3(1.1,1.,.8))-.28,.10);
  d=smin(d,cap(s,vec3(.15,-.35,-.30),vec3(.15,-1.08,-.40),.105),.08); d=smin(d,length((s-vec3(.15,-1.12,-.50))*vec3(1.,1.3,.8))-.12,.04); float a=clamp(uT*0.+.5,0.,1.); vec3 t0=vec3(.42,-1.02,.42),t1=vec3(.86,-.98,.16),t2=vec3(.92,-.62+.05*sin(uT*1.7),-.02+.10*sin(uT*1.7)); d=smin(d,min(cap(p,t0,t1,.095),cap(p,t1,t2,.085)),.06);
  vec3 c=cabe(p),e=vec3(abs(c.x),c.yz); float h=length(c*vec3(.94,1.06,1.))-.42; h=smin(h,length((e-vec3(.10,-.13,-.36))*vec3(1.,1.2,1.))-.12,.08); vec2 o=vec2(e.x-.245,c.y-.33); o*=rot(-.22); h=smin(h,max(max(abs(o.x)*1.15+o.y*.52-.135,-o.y-.14),abs(c.z+.02+.12*o.y)-.05)-.02,.07);
  h=smax(h,-(length((e-vec3(.165,.04,-.42))*vec3(1.,.9,1.))-.095),.02); h=min(h,length((e-vec3(.165,.04,-.355))*vec3(1.,1.,1.))-.095); h=min(h,length((c-vec3(0,-.075,-.475))*vec3(1.,1.4,1.))-.035); return min(d,h); }
vec4 tinta(vec3 p,vec3 b){ p=lugar(p); vec3 c=cabe(p),e=vec3(abs(c.x),c.yz); if(c.z<-.30){ vec2 o=e.xy-vec2(.165,.04); if(length(o)<.098){ if(abs(o.y)>.095*PES)return vec4(uC2,.6); return abs(o.x)<.026?vec4(uC3,.08):vec4(uC0,2.2); } if(length(vec2(c.x,(c.y+.075)*1.4))<.045)return vec4(uC0,1.4); }
  if(length((e.xy-vec2(.27,.36))*vec2(1.2,.8))<.075&&c.z<.0)return vec4(uC1,.9); float r=smoothstep(.45,.75,.5+.5*sin(p.y*17.+2.*sin(p.x*4.+1.)+p.z*3.))*smoothstep(-.2,.25,p.z+.1*sin(p.y*5.)); float pe=smoothstep(.24,.12,length(p.xy*vec2(1.,.55)-vec2(0,-.12)))*step(p.z,-.1); return vec4(mix(mix(uC1,uC2,.45-.3*p.y),uC3,r*.7),mix(.85,.45,r)+.45*pe); }`, [.46, .50], .7),

auto: M('Auto', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(.24); }
vec3 lugar(vec3 p){ p.yz*=G2; p.xz*=GR; p.y+=.02+.012*sin(uT*9.); return p; }
float mapa(vec3 p){ p=lugar(p); float z=abs(p.z); float d=caja(p-vec3(0,-.16,0),vec3(1.24,.13,.47))-.11; d=smin(d,caja(p-vec3(.10,.03,0),vec3(1.0,.06,.44))-.09,.06);
  vec3 c=p-vec3(-.14,.28,0); float in_=max(caja(c,vec3(.80,.27,.42)),max(dot(vec2(c.x-.62,c.y-.02),vec2(.78,.62)),dot(vec2(-c.x-.72,c.y-.02),vec2(.88,.47))))-.05; d=smin(d,in_,.04); vec2 w=vec2(abs(p.x)-.80,p.y+.30); float rw=length(w); d=smax(d,-max(rw-.31,.34-z),.02);
  d=min(d,max(abs(rw-.185)-.075,abs(z-.47)-.075)-.015); d=min(d,max(rw-.13,abs(z-.45)-.05)); d=min(d,length(vec3(p.x-1.34,p.y+.03,z-.34))-.095); d=min(d,caja(vec3(abs(p.x)-1.36,p.y+.26,p.z),vec3(.035,.05,.44))-.02); return min(d,caja(vec3(p.x-.40,p.y-.16,z-.60),vec3(.05,.04,.05))-.02); }
vec4 tinta(vec3 p,vec3 b){ p=lugar(p); float z=abs(p.z),x=p.x+.14,y=p.y; vec2 w=vec2(abs(p.x)-.80,p.y+.30); float rw=length(w); if(rw<.285&&z>.36)return rw>.135?vec4(uC3,.16):vec4(uC0,.7+.7*step(.5,fract((atan(w.y,w.x)-uTg*2.)/TAU*5.))); if(p.x>1.24&&length(vec2(p.y+.03,z-.34))<.12)return vec4(uC0,2.4); if(p.x<-1.28&&p.y>-.14&&z>.22)return vec4(uC2,2.0); if(abs(p.y+.26)<.09&&abs(p.x)>1.32)return vec4(uC0,.55);
  if(y>.17&&y<.50){ bool la=z>.40&&abs(x)<.66-.5*(y-.2)&&abs(x+.02)>.035; bool fr=z<.38&&(x>.42||x<-.5); if(la||fr)return vec4(uC3,.22+.5*smoothstep(.06,.0,abs(fract(p.x*.7+p.y*.6)-.5)-.05)); } if(abs(p.y+.03)<.018&&z>.4)return vec4(uC0,.9); if(y<-.22)return vec4(uC3,.4); return vec4(mix(uC1,uC2,clamp(.45-p.y,0.,1.)),1.); }`, [.60, .44], .75),

camara: M('Cámara', `
mat2 GR,G2; float FL; void preparar(){ GR=rot(.95*sin(uTg)); G2=rot(.16); FL=exp(-6.*fract(uT*.17))*step(.0,1.); }
vec3 lugar(vec3 p){ p.yz*=G2; p.xz*=GR; p.y+=.08; return p; }
float mapa(vec3 p){ p=lugar(p); float d=caja(p,vec3(1.02,.56,.24))-.07; d=smin(d,caja(p-vec3(0,.68,0),vec3(.30,.13,.18))-.06,.10); vec2 l=p.xy-vec2(.06,-.04); float r=length(l); d=min(d,max(r-.50,abs(p.z+.42)-.18)-.02); d=min(d,max(r-.43,abs(p.z+.66)-.12)-.02); d=smax(d,-max(r-.33,p.z+.66),.02); d=min(d,length(p-vec3(.06,-.04,-.30))-.40+.0);
  d=min(d,max(length(p.xz-vec2(-.72,0.))-.13,abs(p.y-.70)-.07)-.015); d=min(d,max(length(p.xz-vec2(.72,0.))-.19,abs(p.y-.68)-.055)-.012); d=min(d,caja(p-vec3(.72,.38,-.31),vec3(.17,.09,.03))-.015); return min(d,length(vec2(length(vec2(abs(p.x)-1.13,p.y-.36))-.07,p.z))-.025); }
vec4 tinta(vec3 p,vec3 b){ p=lugar(p); float r=length(p.xy-vec2(.06,-.04)); if(p.z<-.26&&r<.55){ if(r<.33){ float a=atan(p.y+.04,p.x-.06); return vec4(mix(uC2,uC1,.5+.5*sin(a*2.+uT)),.25+1.3*smoothstep(.09,.0,length(p.xy-vec2(-.06,.10)))+.5*smoothstep(.03,.0,abs(r-.21))); } return vec4(uC3,.35+.5*step(.5,fract(atan(p.y,p.x)*9.))*step(.44,r)); }
  if(p.z<-.28&&abs(p.x-.72)<.20&&abs(p.y-.38)<.12)return vec4(uC0,1.+6.*FL); if(p.y>.60&&p.x<-.55)return vec4(uC2,1.4); if(abs(p.y)<.30)return vec4(mix(uC2,uC3,.35),.62+.2*step(.5,h2(floor(p.xy*22.)))); return vec4(mix(uC0,uC1,.35),1.05); }`, [.52, .46], .75),

copas: M('Copas', `
mat2 GR,A,B; float CH; void preparar(){ GR=rot(.55*sin(uTg)); float f=fract(uT*.28); CH=exp(-5.*f)*sin(f*38.); float x=.17+.10*(exp(-14.*f)+smoothstep(.72,1.,f))+.03*CH; A=rot(x); B=rot(-x); }
vec3 una(vec3 p,float s){ p.x-=s*.575; p.xy*=s<0.?A:B; p.y+=.05; return p; }
float copa(vec3 p){ float r=length(p.xz),y=p.y; float R=.10+.23*sqrt(clamp((y+.02)/.55,0.,1.))-.05*smoothstep(.45,1.15,y); float d=max(abs(r-R)-.022,max(-.02-y,y-1.12)); d=max(d*.8,-9.); d=min(d,max(r-R+.035,max(-.0-y,y-.78+.02*sin(p.x*7.+uT*3.)))*.8); d=smin(d,max(r-.035,max(y-.05,-.92-y)),.07); return smin(d,max(r-.32,abs(y+.95)-.012)-.012,.06); }
float mapa(vec3 p){ p.xz*=GR; p.y+=.08; float d=min(copa(una(p,-1.)),copa(una(p,1.))); for(int i=0;i<6;i++){ float f=float(i),t=fract(uT*.28+f*.0),a=f*1.05+.3; vec3 q=vec3(cos(a)*t*.75,1.0+.95*t*(.6+.4*h1(f))-1.1*t*t,sin(a)*t*.35); d=min(d,length(p-q)-.055*(1.-t)); } return d; }
vec4 tinta(vec3 p,vec3 b){ p.xz*=GR; p.y+=.08; vec3 q=una(p,p.x<0.?-1.:1.); float r=length(q.xz); if(q.y<.0)return vec4(uC0,.75); if(p.y>1.12&&abs(p.x)<.6&&r>.36)return vec4(uC0,1.8); if(q.y<.80){ float bu=step(.80,h2(vec2(floor(atan(q.z,q.x)*5.),floor(q.y*13.-uT*3.)))); return vec4(mix(uC1,uC2,clamp(.9-q.y,0.,1.)),.75+1.1*bu); } return vec4(mix(uC0,uC3,.4),.40+.9*smoothstep(1.06,1.10,q.y)); }`, [.50, .50], .65),

helado: M('Helado', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(.16+.05*sin(uT*1.1)); }
vec3 lugar(vec3 p){ p.xy*=G2; p.xz*=GR; return p; }
float mapa(vec3 p){ p=lugar(p); float r=length(p.xz),a=atan(p.z,p.x); float co=max((r-.46*(p.y+1.42)/1.42)*.94,p.y-.02); float gr=.014*(smoothstep(.75,1.,cos(a*8.+p.y*11.))+smoothstep(.75,1.,cos(a*8.-p.y*11.))); float d=co-gr; d=min(d,length(vec2(r-.45,p.y-.01))-.065);
  float b=length(p-vec3(0,.30,0))-.52; b=smin(b,length(vec2(r-.42,p.y-.13-.05*sin(a*7.)))-.10,.10); float c=length(p-vec3(.03,.86,0))-.42; c=smin(c,length(vec2(length(p.xz-vec2(.03,0.))-.33,p.y-.70-.04*sin(a*6.+2.)))-.085,.08); d=min(d,min(b,c)-.012*ruido(p.xy*9.+p.z*7.)); d=min(d,length(p-vec3(.06,1.32,0))-.125);
  vec3 q=p-vec3(-.34,1.10,.06); q.xy*=rot(-.42); d=min(d,max(length(q.xz)-.07,abs(q.y)-.42)-.01); return d; }
vec4 tinta(vec3 p,vec3 b){ p=lugar(p); float r=length(p.xz); if(length(p-vec3(.06,1.32,0))<.15)return vec4(uC2,1.5); vec3 q=p-vec3(-.34,1.10,.06); q.xy*=rot(-.42); if(length(q.xz)<.085&&q.y>-.05)return vec4(mix(uC1,uC3,step(.5,fract(q.y*6.+atan(q.z,q.x)/TAU))),1.); if(p.y<.0)return vec4(mix(uC1,uC3,.35),.95); float ch=step(.86,h2(floor(vec2(atan(p.z,p.x)*8.,p.y*13.))));
  if(p.y>.62)return vec4(mix(uC0,uC2,ch),mix(1.1,.9,ch)); return vec4(mix(uC2,uC3,ch*.9),mix(.85,.35,ch)); }`, [.44, .50], .7),

bombita: M('Bombita', `
mat2 GR,G2; float ON; void preparar(){ GR=rot(uTg); G2=rot(.14*sin(uT*.9)); float f=fract(uT*.13); ON=f>.06?1.:step(.45,h1(floor(uT*14.))); }
vec3 lugar(vec3 p){ p.y-=1.25; p.xy*=G2; p.y+=1.25; p.xz*=GR; p.y+=.02; return p; }
float mapa(vec3 p){ p=lugar(p); p.y=-p.y; float r=length(p.xz); float d=length(p-vec3(0,.32,0))-.66; d=smin(d,max(r-(.30+.10*(p.y+.4)),abs(p.y+.30)-.24),.26); float t=max(r-.27-.022*sin(p.y*38.+atan(p.z,p.x)),abs(p.y+.74)-.22); d=min(d,t*.8); d=min(d,max(length(p+vec3(0,.98,0))-.17,-9.)); return min(d,max(r-.022,abs(p.y+1.6)-.55)); }
vec4 tinta(vec3 p,vec3 b){ vec3 q=lugar(p); q.y=-q.y; if(q.y<-1.05)return vec4(uC3,.5); if(q.y<-.52)return vec4(mix(uC3,uC0,.25+.3*step(.0,sin(q.y*38.+atan(q.z,q.x)))),.65); vec2 u=vec2(p.x,q.y); float z=.17*sin(u.x*30.)*.5; float fi=smoothstep(.05,.015,abs(u.y-.30-z))*step(abs(u.x),.27); fi=max(fi,smoothstep(.035,.012,abs(abs(u.x)-.27+.17*(.30-u.y)))*step(u.y,.32)*step(-.45,u.y)); float ha=exp(-dot(u-vec2(0,.3),u-vec2(0,.3))*3.2);
  return vec4(mix(mix(uC2,uC1,ha*ON),uC0,fi),mix(.16,.30+1.0*ha,ON)+fi*(.4+1.8*ON)); }`, [.42, .52], .7),

velero: M('Velero', `
mat2 GR,G2; void preparar(){ GR=rot(uTg); G2=rot(.12*sin(uT*1.1)); }
vec3 lugar(vec3 p){ p.y-=.05*sin(uT*1.4); p.xy*=G2; p.yz*=rot(.14); p.xz*=GR; return p; }
float ola(vec2 q){ return -.88+.045*sin(q.x*4.+uT*1.9)+.035*sin(q.y*5.-uT*1.5+q.x*2.); }
float mapa(vec3 p){ vec3 o=p; o.yz*=rot(.14); float d=max((o.y-ola(o.xz))*.8,length(o.xz)-1.32); d=max(d,-1.08-o.y); p=lugar(p); float an=.30*sqrt(clamp(1.-pow(abs(p.x+.05)/1.02,2.2),0.,1.)); float y=p.y+.66; float ca=max(max(abs(p.z)-an*(.75+.5*(y+.2)),abs(y)-.20-.07*p.x*p.x),abs(p.x+.05)-1.0); d=min(d,ca*.7-.01); d=min(d,max(length(p.xz-vec2(.06,0.))-.028,abs(p.y-.38)-.90));
  float cu=.16*sin(clamp((p.y+.38)/1.6,0.,1.)*3.14); float z=p.z-cu; float ma=max(max(-(p.x-.0),dot(vec2(p.x-.0,p.y-1.20),vec2(.0,1.))),max(-.36-p.y,0.)-0.); float v1=max(max(p.x-.0+.02,-.34-p.y),dot(vec2(p.x+.88,p.y+.34),vec2(-.866,.50))); d=min(d,max(v1,abs(z)-.018)*.7); float v2=max(max(.14-p.x,-.30-p.y+.12*(p.x-.14)),dot(vec2(p.x-.92,p.y+.30),vec2(.84,.54))); d=min(d,max(v2,abs(p.z-cu*.8)-.016)*.7); return min(d,caja(p-vec3(.17,1.24,.0),vec3(.11,.05,.008))); }
vec4 tinta(vec3 p,vec3 b){ vec3 o=p; o.yz*=rot(.14); if(o.y<ola(o.xz)+.02){ float e=smoothstep(.55,.9,ruido(o.xz*5.+vec2(uT*.4,-uT*.2))); return vec4(mix(uC3,uC1,e),.30+.8*e); } p=lugar(p); if(p.y>1.17&&p.x>.05)return vec4(uC2,1.3); if(p.y<-.44)return p.y>-.56?vec4(uC0,.8):vec4(uC2,.8); if(abs(p.x-.06)<.05)return vec4(uC3,.7); float l=smoothstep(.02,.0,abs(fract(p.y*2.6)-.5)-.02); return p.x<.0?vec4(mix(uC0,uC1,.2),1.15-.4*l):vec4(uC1,.9-.3*l); }`, [.48, .50], .75),

ballena: M('Ballena', `
mat2 GR,G2; void preparar(){ GR=rot(uTg+.6); G2=rot(.16+.08*sin(uT*.7)); }
vec3 lugar(vec3 p){ p.y-=.07*sin(uT*.8); p.yz*=rot(.18); p.xz*=GR; p.xy*=G2; p.y-=.10*sin(p.x*1.6-uT*1.4)*smoothstep(.0,1.3,-p.x+.2); return p; }
float mapa(vec3 p){ p=lugar(p); vec3 s=vec3(p.xy,abs(p.z)); float x=p.x; float R=.50*sqrt(clamp(1.-pow((x-.42)/.92,2.),0.,1.)); if(x<.42)R=.50*pow(clamp((x+1.36)/1.78,0.,1.),.85)+.035; float d=(length(vec2(p.y*1.06-.05*x,p.z))-R)*.62; d=max(d,abs(x-.0)-1.36);
  float gar=.012*smoothstep(-.02,-.14,p.y)*smoothstep(.15,.4,x)*(.5+.5*cos(p.z*60.)); d+=gar; vec3 a=s-vec3(.44,-.24,.36); a.xz*=rot(.65); a.yz*=rot(-.45+.18*sin(uT*1.1)); d=smin(d,(length(a*vec3(2.6,7.,1.))-.50)*.16+.0,.05); vec3 c=s-vec3(-1.42,.03,.18); c.xz*=rot(-.75); d=smin(d,(length(c*vec3(2.9,7.,1.15))-.42)*.16,.05); return smin(d,(length((p-vec3(-.55,.30,0))*vec3(1.3,1.5,5.))-.15)*.25,.05); }
vec4 tinta(vec3 p,vec3 b){ p=lugar(p); float z=abs(p.z); if(length(vec3(p.x-1.02,p.y+.02,z-.36))<.075)return vec4(uC0,2.); float bo=smoothstep(.02,.0,abs(p.y+.10-.10*(p.x-.9)*(p.x-.9)))*step(.55,p.x); float pa=smoothstep(-.06,-.16,p.y-.04*sin(p.x*5.)); float su=.5+.5*cos(p.z*60.); float mo=step(.80,ruido(p.xy*11.+p.z*6.)); vec3 c=mix(mix(uC2,uC3,clamp(.5+p.y,0.,1.)),uC0,pa*.85); return vec4(mix(c,uC1,mo*(1.-pa)*.7),mix(.75+.5*mo,.7+.5*su,pa)*(1.-.7*bo)); }`, [.56, .44], .8),

tecla: M('Tecla', `
mat2 GR,G2; float BA; void preparar(){ GR=rot(.55*sin(uTg)+.35); G2=rot(.62); float f=fract(uT*.42); BA=.17*smoothstep(0.,.06,f)*(1.-smoothstep(.12,.30,f)); }
vec3 lugar(vec3 p){ p.yz*=G2; p.xz*=GR; return p; }
float mapa(vec3 p){ p=lugar(p); float b=caja(p-vec3(0,-.70,0),vec3(1.10,.10,1.10))-.05; b=min(b,caja(p-vec3(0,-.50,0),vec3(.24,.18,.24))-.02); vec3 q=p; q.y-=-.02-BA; float t=(q.y+.36)/.72; float w=mix(.94,.68,clamp(t,0.,1.)); vec3 r=abs(q)-vec3(w,.36,w); float k=length(max(r+.12,0.))-.12+min(max(r.x,max(r.y,r.z))+.12,0.); k=smax(k*.9,-(length(q-vec3(0,2.62,0))-2.32),.05); return min(b,k); }
vec4 tinta(vec3 p,vec3 b){ p=lugar(p); if(p.y<-.50)return p.y<-.54?vec4(uC3,.35+.3*step(abs(max(abs(p.x),abs(p.z))-.99),.03)):vec4(uC1,.8+3.*BA); float y=p.y+.02+BA; if(y>.20){ vec2 u=vec2(p.x,-p.z); u=vec2(p.x,-p.z)*1.0; float f=min(seg(u,vec2(.34,.30),vec2(.34,-.12)),seg(u,vec2(.34,-.12),vec2(-.34,-.12))); f=min(f,min(seg(u,vec2(-.34,-.12),vec2(-.14,.08)),seg(u,vec2(-.34,-.12),vec2(-.14,-.32)))); if(f<.065)return vec4(uC0,2.2+4.*BA); return vec4(mix(uC1,uC2,.55),.85); } return vec4(mix(uC2,uC3,clamp(.6-y,0.,1.)),.75+2.*BA*smoothstep(-.1,-.36,y)); }`, [.50, .48], .8),

ventana: C('Ventana con lluvia', `
// Luces de ciudad fuera de foco y gotas que resbalan. Cada gota corre el punto por donde se mira: es lo que las hace parecer agua.
vec4 calle(vec2 p){ float v=0.,g=0.; for(int k=0;k<3;k++){ float f=float(k),e=mix(4.2,9.,f*.5); vec2 q=p*e+vec2(uT*(.05-.035*f)+f*3.7,f*5.),n=floor(q),r=fract(q)-.5; float a=h2(n+f*13.); float al=smoothstep(.34,-.10,p.y)*(.65+.35*f*.5); if(a<.62*al+.05){ vec2 c=(vec2(h2(n+4.),h2(n+9.))-.5)*.36; float d=length(r-c),R=.30+.12*h2(n+2.); float b=smoothstep(R,R-.10,d)*(.55+.45*smoothstep(R-.20,R,d))*(.55+.6*h2(n+6.))*(.80+.20*sin(uT*(1.+3.*h2(n+7.))+a*60.)); if(b*(1.-.2*f)>v){ v=b*(1.-.2*f); g=h2(n+11.); } } } return vec4(v,g,0.,0.); }
void campo(vec2 uv,vec2 cel,inout Salida o){ float px=uCelda.y/uN; vec2 co=vec2(0.); float br=0.,mo=0.; for(int k=0;k<2;k++){ float f=float(k),W=k==0?.105:.062; float id=floor(uv.x/W)+f*50.; float s=h1(id+3.),ve=mix(.035,.11,s); float L=1.35; float y=mod(uv.y+uT*ve+s*7.+.02*sin(uT*(.7+s)+id*3.),L)-L*.5; float cx=(floor(uv.x/W)+.5+.22*sin(uv.y*9.+id*2.))*W; vec2 q=vec2(uv.x-cx,y); float R=W*(.20+.12*h1(id+8.)); if(h1(id+20.)>.30){ float d=length(q*vec2(1.,.72)); if(d<R){ co=-q*7.; br=.35+.9*smoothstep(R*.75,.0,length(q-vec2(-R*.30,R*.45))); mo=1.; } else if(y>0.&&y<.42&&abs(q.x)<R*.55*(1.-y/.42)){ co=vec2(-q.x*6.,0.); mo=max(mo,.5); br=max(br,.10); } } }
  vec2 e=vec2(34.,26.),n=floor(uv*e),r=fract(uv*e)-.5; float a=h2(n+31.); if(mo<.4&&a>.80){ float vi=fract(uT*.05+a*9.),R=.42*smoothstep(0.,.3,vi)*(1.-smoothstep(.8,1.,vi)); if(length(r)<R){ co=-r*.35; br=.22; mo=.8; } } vec4 c=calle(uv+co); float v=c.x*(mo>.4?1.35:.85)+br*(mo>.4?.55:0.); if(mo<.4)v=max(v,.045+.03*ruido(uv*6.+uT*.05)); float g=mo>.4&&c.x<.08?.9:c.y; o.den=clamp(v,0.,1.); o.luz=v*1.2; o.g=clamp(g,0.,1.); }`),

graves: C('Ecualizador', `
// uSon trae altura y pico de 32 bandas de lo que suena en la PC (app/Sonido.cs). Sin musica, o en la web, uHay es 0 y se mueve solo.
uniform vec2 uSon[32]; uniform float uHay;
float solo(float i,float t){ float b=pow(max(0.,sin(t*3.6)),5.); return clamp((.50*ruido(vec2(i*.55,t*1.9))+.36*ruido(vec2(i*1.7+9.,t*4.2)))*(1.05-.012*abs(i))+b*.42*exp(-i*i*.012),.03,1.); }
void campo(vec2 uv,vec2 cel,inout Salida o){ float an=.036,i=floor(uv.x/an+.5),x=abs(uv.x-i*an)/an; float su=-.16,y=uv.y-su; vec2 so=uSon[int(min(abs(i),31.))]; float h=mix(solo(i,uT),max(.03,so.x),uHay)*.54,alto=.0235; if(x<.36){ if(y>=0.){ float k=floor(y/alto),q=fract(y/alto); float en=step(k*alto,h); if(q<.70){ if(en>.5){ o.den=.70+.30*k*alto/.5; o.luz=.75+.75*smoothstep(h-.09,h,y); o.g=1.-clamp(y/.46,0.,1.); } else { o.den=.06; o.luz=.10; o.g=.9; } }
      float pi=0.; if(uHay<1.)for(int j=0;j<6;j++){ float t=float(j)*.11; pi=max(pi,solo(i,uT-t)*.54-t*t*.9); } pi=mix(pi,max(.03,so.y)*.54,uHay); if(abs(y-pi-alto*.9)<alto*.42){ o.den=1.; o.luz=1.35; o.g=0.; } }
    else { float r=-y+.012*sin(uv.x*50.+uT*3.)*(-y*5.),q=fract(r/alto); if(r<h*.62&&q<.62){ float a=.42*(1.-r/(h*.62+.001)); o.den=a; o.luz=a*1.1; o.g=1.-clamp(r/.40,0.,1.); } } } if(abs(y)<uCelda.y/uN*.55){ o.den=.35; o.luz=.4; o.g=.6; } }`),

luciernagas: C('Luciérnagas', `
// Un tronco con ramas: devuelve si el punto cae adentro. Tres planos de bosque, el de adelante casi negro.
void campo(vec2 uv,vec2 cel,inout Salida o){ float v=.13+.17*smoothstep(.45,-.25,uv.y)*(.6+.6*ruido(uv*vec2(3.,5.)+vec2(uT*.05,0.))),g=.68; vec2 lu=uv-vec2(-.46,.29); float rl=length(lu); v+=.30*exp(-rl*7.); if(rl<.075){ v=1.-.35*ruido(uv*36.); g=.02; } else if(uv.y>.0&&h2(cel+3.)>.988){ v=.35+.4*abs(sin(uT*.8+h2(cel)*50.)); g=.2; }
  for(int k=0;k<3;k++){ float f=float(k),W=mix(.115,.36,f*.5),x=uv.x+f*.37+.01*f*sin(uT*.2),i=floor(x/W),s=h1(i+f*40.),su=-.17-.10*f+.05*(ruido(vec2(uv.x*4.,f*8.))-.5); float dx=x-(i+.5+.4*(s-.5))*W+.03*sin(uv.y*5.+s*9.)*(1.+f*.5),y=uv.y-su; float an=W*(.050+.045*s)*(1.-.45*clamp(y*1.2,0.,1.))+.03*exp(-max(y,0.)*26.); bool ar=abs(dx)<an;
    for(int j=0;j<4;j++){ float q=float(j),y0=.16+.13*q+.06*h1(i*3.+q+f),la=(h1(i+q*7.+f)>.5?1.:-1.),l=dx*la; if(l>0.&&l<W*.62&&abs(y-y0-l*.75-.3*l*l/W)<an*.42*(1.-l/(W*.62)))ar=true; } if(y<0.||(ar&&s>.12)){ v=(y<0.?.085:.035)-.02*f+(y<0.?.10*step(.62,ruido(vec2(uv.x*70.,uv.y*26.+f)))*(1.-.2*f):0.); g=.95; } }
  float al=-.47+.13*ruido(vec2(floor(uv.x/.012)*3.7,2.)),in_=.004*sin(uT*1.1+uv.x*9.); if(uv.y+in_<al){ v=.16+.22*(uv.y+.5)*5.*h1(floor(uv.x/.012)); g=.72; }
  float lz=0.; for(int i=0;i<26;i++){ float f=float(i),a=fract(f*.6180+.13),b=h1(f+5.); vec2 c=vec2((a-.5)*1.75+.10*sin(uT*(.23+.2*b)+f*2.)+.04*sin(uT*.9+f),-.12+.50*(b-.5)+.05*sin(uT*(.31+.2*a)+f*4.)+.02*sin(uT*1.1+f*3.)); float en=smoothstep(-.3,.6,sin(uT*(.7+.6*b)+f*1.9)); vec2 q=uv-c; float d=dot(q,q); lz+=en*(.000050/(d+.000040)+.13*exp(-d*420.)); } if(lz>.04){ v+=lz; g=mix(g,.10,clamp(lz*2.2,0.,1.)); } o.den=clamp(v,0.,1.); o.luz=v*1.15; o.g=clamp(g,0.,1.); }`),

constelacion: C('Constelaciones', `
vec2 nodo(vec2 n){ return n+.5+.36*vec2(sin(uT*.31+h2(n)*40.),cos(uT*.27+h2(n+7.)*40.)); }
// Cada celda mira su punto contra los ocho vecinos y las cuatro diagonales que la cruzan: alcanza para no cortar ninguna linea.
vec2 linea(vec2 p,vec2 a,vec2 b,float s,float px){ vec2 q=b-a; float l=length(q),t=clamp(dot(p-a,q)/(l*l),0.,1.),w=length(p-a-q*t),pu=smoothstep(.10,.0,abs(t-fract(uT*.22+s*7.)))*step(.55,s); return vec2(smoothstep(px+.014,.0,w)*smoothstep(1.32,.70,l)*(.55+1.0*pu),pu); }
void campo(vec2 uv,vec2 cel,inout Salida o){ float v=0.,g=.6; for(int k=0;k<2;k++){ float f=float(k),e=mix(5.6,3.7,f),z=.45+.55*f,px=e*uCelda.y/uN*.55; vec2 p=uv*e+vec2(uT*.045*(1.+f),uT*.02)+f*17.3,n=floor(p),c=nodo(n); for(int i=0;i<13;i++){ vec2 d=i<9?vec2(float(i%3)-1.,float(i/3)-1.):vec2(0.),a,b,m=n+d; a=nodo(m); b=c; if(i>8){ a=nodo(n+vec2(0.,i<11?1.:-1.)); b=nodo(n+vec2(i%2==0?1.:-1.,0.)); m=n+float(i)*3.; } float s=h2(m+3.); vec2 li=i==4?vec2(0.):linea(p,a,b,s,px)*z; if(li.x>v){ v=li.x; g=mix(.70,.05,li.y); }
      if(i<9){ float q=length(p-a),R=.05+.055*s,x=(smoothstep(R+px,R*.4,q)*1.25+.16*exp(-q*q*26.))*z*(.7+.3*sin(uT*1.3+s*50.)); if(x>v){ v=x; g=.05+.55*s; } } } }
  if(v<.05&&h2(cel+9.)>.987){ v=.16+.2*abs(sin(uT*.7+h2(cel)*80.)); g=.9; } o.den=clamp(v,0.,1.); o.luz=v*1.2; o.g=clamp(g,0.,1.); }`),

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

// --- Fondos planos: luz, agua, tela y paisaje, sin ningun objeto girando.
seda: C('Seda', `
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 p=uv*2.5; float f=uT*.13; for(int i=0;i<4;i++){ float k=float(i); p+=.40*vec2(sin(p.y*1.9+f*2.1+k*1.7),cos(p.x*1.5-f*1.7+k*2.3)); }
  float a=p.x*1.7+p.y*2.5,v=.5+.5*sin(a),b=pow(v,14.),s=pow(1.-v,3.); o.den=clamp(.14+.62*v*v+.5*b,0.,1.); o.luz=.22+.70*v*v+.75*b-.08*s; o.g=clamp(.5+.42*sin(p.x*.9-p.y*.5+f),0.,1.); }`),

tinta: C('Tinta', `
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 p=uv*2.1; float f=uT*.07; vec2 q=vec2(ruido(p+f),ruido(p+vec2(5.2,1.3)-f))-.5; p+=q*2.2; vec2 r=vec2(ruido(p*1.7+vec2(1.7,9.2)+f*1.6),ruido(p*1.7+vec2(8.3,2.8)-f*1.3))-.5; p+=r*1.5;
  float n=ruido(p*1.3)*.6+ruido(p*3.1)*.27+ruido(p*7.)*.13,v=smoothstep(.36,.78,n),fil=pow(1.-abs(n*2.-1.),9.); o.den=clamp(v*.85+fil*.35,0.,1.); o.luz=v*.95+fil*.5; o.g=clamp(.5+q.x*1.5+r.y*.9,0.,1.); }`),

charco: C('Charco', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float s=0.,br=0.; vec2 e=vec2(1.,2.1);
  for(int i=0;i<12;i++){ float f=float(i),c=uT*(.20+.09*h1(f+4.))+h1(f*3.7),k=floor(c),ed=fract(c); vec2 g=vec2((h1(k*1.3+f*7.1)-.5)*1.9,(h1(k*2.9+f*3.3)-.5)*1.05); float d=length((uv-g)*e),R=ed*.62; s+=sin((d-R)*62.)*exp(-pow((d-R)*13.,2.))*(1.-ed)*(1.-ed); br+=exp(-d*d*2600.)*step(ed,.10)*2.; }
  float lun=exp(-pow((uv.x-.30+s*.10+.02*sin(uv.y*38.+uT))*6.,2.))*(.55+.45*sin(uv.y*64.-uT*1.4+s*6.)); float base=.10+.10*ruido(vec2(uv.x*4.,uv.y*16.+uT*.25));
  float cr=max(s,0.); o.den=clamp(base*.8+cr*1.0+lun*.62+br,0.,1.); o.luz=base+cr*1.15+lun*.8+br; o.g=clamp(.88-cr*.7-lun*.75,0.,1.); }`),

sakura: C('Sakura', `
float flor(vec2 p,float r,float a){ p*=rot(a); float t=atan(p.y,p.x),d=length(p)/r; float b=.42+.58*pow(abs(cos(t*2.5)),.7); return d<.17?.16:d<b?.45+.55*d:d<b+.30?.03:0.; }
void campo(vec2 uv,vec2 cel,inout Salida o){ float v=0.,g=.5; float ce=.018*ruido(uv*3.+vec2(uT*.03,0.)); float bor=uRes.x/uN*.5;
  float r=length(uv-vec2(.30,-.02)); if(r<.27){ v=.24+.14*smoothstep(.27,.0,r)+ce; g=.86; }
  vec2 w=uv-vec2(-bor,.5); w.y+=.012*sin(uT*.7+w.x*3.); float ra=min(min(seg(w,vec2(-.05,-.10),vec2(.42,-.20))-.017,seg(w,vec2(.42,-.20),vec2(.82,-.15))-.010),min(seg(w,vec2(.30,-.17),vec2(.50,-.40))-.009,min(seg(w,vec2(.12,-.13),vec2(.26,-.36))-.010,seg(w,vec2(.55,-.18),vec2(.74,-.32))-.006)));
  if(ra<0.){ v=.66; g=.95; }
  for(int i=0;i<15;i++){ float f=float(i); vec2 c=f<7.?mix(vec2(.10,-.12),vec2(.84,-.15),f/6.):f<11.?mix(vec2(.33,-.21),vec2(.51,-.42),(f-7.)/3.):f<14.?mix(vec2(.15,-.18),vec2(.27,-.38),(f-11.)/2.):mix(vec2(.58,-.20),vec2(.76,-.34),f-14.);
    c+=(vec2(h1(f*2.3),h1(f*4.1))-.5)*.06; float x=flor(w-c,.056+.026*h1(f+9.),h1(f)*6.+.1*sin(uT*.8+f)); if(x>.01){ v=x; g=.12+.35*h1(f*5.); } }
  for(int k=0;k<4;k++){ float f=float(k),e=mix(13.,6.,f/3.); vec2 p=uv*e+vec2(-uT*(.35+.16*f)+sin(uT*.6+f)*.35,uT*(.55+.22*f)+f*7.); vec2 n=floor(p),q=fract(p)-.5; float h=h2(n+f*31.); if(h>.72){ q-=(vec2(h2(n+3.),h2(n+8.))-.5)*.45; q*=rot(uT*(h-.5)*5.+h*40.); q.x/=.35+.65*abs(sin(uT*1.3+h*90.)); float d=length(q*vec2(1.7,1.))+.10*step(0.,q.y)*exp(-q.x*q.x*220.); float x=smoothstep(.20,.13,d)*(.45+.18*f); if(x>v){ v=x; g=.15+.4*h2(n+1.); } } }
  o.den=clamp(v,0.,1.); o.luz=v*1.15; o.g=g; }`),

remolinos: C('Noche estrellada', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float su=-.27+.09*sin(uv.x*2.3+1.)+.05*sin(uv.x*6.1); vec2 cp=uv-vec2(-.58,-.5); cp.x+=.012*sin(uT*.6+cp.y*5.)*cp.y; float to=.62,ci=.115*pow(max(0.,1.-cp.y/to),.75)*(1.+.20*sin(cp.y*30.+uT*.5));
  // El cipres y el pueblo
  if(cp.y<to&&abs(cp.x+.02*sin(cp.y*11.))<ci){ float l=.5+.5*sin(cp.x*95.*(1.+cp.y)+sin(cp.y*24.-uT*.4)*2.4); o.den=.16+.40*l; o.luz=.10+.26*l; o.g=.86; return; }
  if(uv.y<su){ float l=.5+.5*sin((uv.y-su)*95.+uv.x*9.+3.*ruido(uv*7.)); vec2 c=vec2(uv.x*24.,(uv.y+.405)*30.),n=floor(c),q=fract(c)-.5; float h=h2(vec2(n.x,2.)); bool casa=uv.x>-.34&&h>.45&&uv.y>-.44; float al=-.385+.045*h; bool te=casa&&uv.y<al+.030*(1.-2.*abs(q.x)),ve=te&&uv.y<al-.004&&abs(q.x)<.17&&abs(fract((uv.y+.44)*26.)-.5)<.24; o.den=ve?.95:te?.50:.14+.34*l; o.luz=ve?.95+.2*sin(uT*.7+h*9.):te?.26:.11+.30*l; o.g=ve?.08:te?.72:.94; return; }
  // Cada remolino tuerce el cielo un par de vueltas, y encima van las pinceladas
  vec2 p=uv; float re=0.,br=0.; for(int i=0;i<3;i++){ vec3 v=i==0?vec3(-.08,.13,.27):i==1?vec3(.27,.02,.17):vec3(-.30,.36,.13); vec2 q=p-v.xy; float d=length(q)/v.z,w=exp(-d*d*.9); q*=rot((i==1?-5.6:6.2)*w+.10*sin(uT*.2)*w); p=v.xy+q; re+=w; }
  float an=0.; for(int i=0;i<10;i++){ float f=float(i); vec3 v=i==0?vec3(.68,.33,.15):vec3((h1(f*3.7)-.5)*1.72,.10+.38*h1(f*5.9),.050+.035*h1(f*2.1)); float d=length(uv-v.xy)/v.z; br+=exp(-d*d*(i==0?3.4:3.))*(.85+.15*sin(uT*1.1+f*4.)); an+=exp(-d*d*.55)*sin(d*8.-uT*1.2)*(i==0?1.3:1.); }
  float st=p.y*34.+3.2*ruido(p*3.3+vec2(uT*.06,0.))+2.*sin(p.x*3.5+uT*.13)+an*1.6; float l=pow(.5+.5*sin(st),1.4),tr=.50+.50*ruido(vec2(p.x*24.-uT*1.3,floor(st/6.2832)*7.3)); float b=clamp(re*.8+max(an,0.)*.7,0.,1.);
  o.den=clamp((.10+.74*l)*tr+br,0.,1.); o.luz=(.10+(.58+.42*b)*l)*tr+br*1.15; o.g=clamp(.84-.46*b*l-br*.95,0.,1.); }`),

bokeh: C('Bokeh', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float s=0.,gg=0.; for(int i=0;i<38;i++){ float f=float(i),z=h1(f*1.9+2.),r=mix(.035,.150,z*z); vec2 c=vec2((fract(h1(f*7.7)+uT*.007*(z-.35))-.5)*2.3,(h1(f*4.3)-.5)*1.15+.035*sin(uT*.21+f*2.)); float d=length(uv-c)/r; if(d>1.12)continue; float x=smoothstep(1.06,.95,d)*(.42+.50*smoothstep(.55,1.,d))*mix(1.,.45,z)*(.68+.32*sin(uT*(.35+.4*h1(f))+f*3.)); s+=x; gg+=x*h1(f*11.3); }
  o.den=clamp(s*1.15,0.,1.); o.luz=s*1.45; o.g=s>0.?gg/s:0.; }`),

lomas: C('Lomas con niebla', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float v,g; vec2 s=uv-vec2(.22,.17); float r=length(s); v=.10+.16*smoothstep(.5,-.1,uv.y)*smoothstep(-.3,.1,uv.y)+.22*exp(-r*r*14.); g=.35+uv.y*.5; if(r<.125){ v=.92; g=0.; }
  for(int i=0;i<5;i++){ float f=float(i),k=mod(uT*.11+f*1.7,8.5); vec2 q=(uv-vec2(-1.1+k*.26,.24+.05*sin(f*5.)+.012*sin(uT*.8+f)))*(19.+f*2.5); float al=.55*sin(uT*5.+f*2.); float d=abs(q.y-abs(q.x)*(.45+al*.5)+.12*q.x*q.x); if(abs(q.x)<1.&&d<.30){ v=.05; g=1.; } }
  for(int i=0;i<6;i++){ float f=float(i),y=.10-f*.105,e=1.5+f*.55; float x=uv.x*e+uT*(.010+.012*f)+f*13.7; float h=y+(ruido(vec2(x,f))-.5)*.24+(ruido(vec2(x*3.3,f+5.))-.5)*.06; if(f>3.5)h+=.022*abs(fract(x*13.)-.5)*step(.35,h1(floor(x*13.)))+.014*step(.5,fract(x*31.)); if(uv.y<h){ float p=h-uv.y; float nie=smoothstep(.0,.17,p); v=mix(.50-.075*f,.66-.10*f,nie*.0)+(.24-.02*f)*nie*(.7+.5*ruido(vec2(uv.x*3.-uT*.05,uv.y*7.+f)))-.10*exp(-p*60.)*0.; v*=(f>4.5?.42:1.); g=.30+.14*f; } }
  o.den=clamp(v,0.,1.); o.luz=v*1.12; o.g=clamp(g,0.,1.); }`),

vitral: C('Vitral', `
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 p=uv*5.2+vec2(0.,uT*.04),n=floor(p),f=p-n; float a=9.,b=9.; vec2 id=vec2(0); for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ vec2 g=vec2(float(i),float(j)),h=vec2(h2(n+g),h2(n+g+37.)); vec2 c=g+.5+.36*sin(uT*.22+6.28*h)-f; float d=dot(c,c); if(d<a){ b=a; a=d; id=n+g; } else if(d<b)b=d; }
  float bo=sqrt(b)-sqrt(a),h=h2(id+11.),s=smoothstep(.04,.11,bo),sol=.5+.5*sin(dot(id,vec2(.55,.8))-uT*.55),ray=.5+.5*sin((uv.x+uv.y*.6)*5.-uT*.35); float l=(.26+.42*sol+.30*ray*ray)*(.72+.28*ruido(p*4.))*(1.15-.4*sqrt(a)); o.den=s*l; o.luz=s*l*1.35; o.g=h; }`),

hilos: C('Hilos', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float s=0.,gg=0.,pa=uCelda.y/uN*.75; for(int i=0;i<18;i++){ float f=float(i)/17.; float en=.10+.36*pow(.5+.5*sin(uv.x*1.5+uT*.17),1.5); float y=en*sin(uv.x*(2.4+f*1.1)+uT*(.33+.12*f)+f*5.2)+.16*sin(uv.x*4.2-uT*.41+f*3.1)*f; float d=abs(uv.y-y); float x=exp(-d*d/(pa*pa))+.05*exp(-d*22.); x*=.45+.55*sin(uv.x*3.-uT*.9+f*9.)*sin(uv.x*3.-uT*.9+f*9.); s+=x; gg+=x*f; }
  o.den=clamp(s*.80,0.,1.); o.luz=min(s*.95,1.5); o.g=s>0.?gg/s:0.; if(o.den<.045)o.den=0.; }`),

mosaico: C('Mosaico', `
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 p=vec2(uv.x*7.-uv.y*4.04,uv.y*8.08),n=floor(p),f=p-n; float t=step(1.,f.x+f.y); vec2 c=n+(t>.5?vec2(.67):vec2(.33)); vec2 w=vec2((c.x+c.y*.5)/7.,c.y/8.08); float bo=min(min(f.x,f.y),abs(1.-f.x-f.y)*.72); if(t>.5)bo=min(min(1.-f.x,1.-f.y),abs(1.-f.x-f.y)*.72);
  float a=sin(w.x*3.1+uT*.42)+sin(w.y*4.3-uT*.35+w.x*1.7)+sin(length(w-vec2(.3*sin(uT*.13),.2))*7.-uT*.7); float h=h2(n*2.+t),l=smoothstep(-1.9,2.3,a+h*.9-.45),de=pow(max(0.,sin(uT*.5+h*40.)),24.); float s=smoothstep(.0,.075,bo); o.den=clamp((.07+.80*l*l+.6*de)*s,0.,1.); o.luz=(.10+.95*l+.6*de)*s; o.g=clamp(.5-a*.19+h*.16,0.,1.); }`),

nubes: C('Mar de nubes', `
float nb(vec2 p){ return ruido(p)*.52+ruido(p*2.1+3.)*.27+ruido(p*4.3+7.)*.14+ruido(p*8.7)*.07; }
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 lu=vec2(.30,.24); float r=length(uv-lu); float v=0.,g=.9; if(h2(cel)>.989){ v=.25+.25*sin(uT*1.3+h2(cel+3.)*90.); g=.4; } float cr=smoothstep(.092,.084,r)*smoothstep(.070,.082,length(uv-lu-vec2(-.036,.022))); if(cr>.1){ v=1.; g=0.; } v+=.16*exp(-r*r*16.)*step(v,.9);
  for(int i=0;i<3;i++){ float f=float(i),e=1.5+.7*f; vec2 p=uv*vec2(e,e*2.1)+vec2(uT*(.030+.018*f)+f*9.,uT*.006); float n=nb(p),al=.10-f*.21-uv.y; float d=smoothstep(.0,.30,n-.52+al*1.25); if(d>.02){ float l=clamp(.5+(n-nb(p+normalize(lu-uv)*.16))*3.4,0.,1.); float x=d*(.20+.62*l)*(1.-.12*f); v=mix(v,x,smoothstep(.0,.5,d)); g=mix(g,.86-.62*l,d); } }
  o.den=clamp(v,0.,1.); o.luz=v*1.15; o.g=clamp(g,0.,1.); }`),

girasol: C('Girasol infinito', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float r=length(uv)+1e-4,a=atan(uv.y,uv.x)/TAU,l=log(r)-uT*.055; float A=a*13.+l*2.05,B=a*21.-l*3.35; vec2 q=vec2(fract(A),fract(B))-.5; float d=length(q)*2.; float on=.5+.5*sin(l*5.+uT*.9),pe=.5+.5*sin(l*2.2-uT*.25); float s=smoothstep(.95,.25,d)*(.32+.68*on)*smoothstep(.015,.09,r); s+=exp(-r*r*900.)*.8; o.den=clamp(s,0.,1.); o.luz=s*1.25; o.g=clamp(pe*.9+.10*d,0.,1.); }`),

pasto: C('Trigal', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float v=.05+.22*smoothstep(.5,-.15,uv.y),g=.62-uv.y*.5; vec2 so=uv-vec2(-.34,.10); float r=length(so); v+=.35*exp(-r*r*20.); if(r<.10){ v=.95; g=0.; } float nu=smoothstep(.50,.80,ruido(vec2(uv.x*2.2-uT*.03,uv.y*11.)))*smoothstep(.0,.2,uv.y); v+=nu*.22; g-=nu*.25;
  for(int i=0;i<6;i++){ float f=float(i),ba=-.05-f*.115,an=mix(.013,.030,f/5.),al=mix(.09,.27,f/5.); float vi=ruido(vec2(uv.x*1.5-uT*.42+f*.35,uT*.10+f*.2)),y=uv.y-ba+.10; float su=ba-.10+al*.55; if(uv.y<su){ v=.16+.045*f; g=.55+.06*f; } if(y<0.||y>al*1.25)continue; float k=y/al,x=uv.x-(vi-.28)*.17*k*k*(1.+f*.18)-.004*sin(uT*3.+uv.x*30.); float n=floor(x/an),h=.70+.5*h1(n+f*71.),c=abs(fract(x/an)-.5); if(k<h){ float pu=smoothstep(h-.34,h-.26,k); float w=mix(.16,.40,pu)*(pu>.5?1.-.6*(k-h+.26)/.26:1.); if(c<w){ v=.22+.085*f+.42*pu+.40*pu*smoothstep(.45,.8,vi); g=mix(.72,.12+.25*h1(n*3.),pu); } } }
  o.den=clamp(v,0.,1.); o.luz=v*1.15; o.g=clamp(g,0.,1.); }`),

caustica: C('Fondo de pileta', `
float ca(vec2 p,float t){ vec2 n=floor(p),f=p-n; float a=9.,b=9.; for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ vec2 g=vec2(float(i),float(j)); vec2 c=g+.5+.42*sin(t+6.28*vec2(h2(n+g),h2(n+g+19.)))-f; float d=length(c); if(d<a){ b=a; a=d; } else if(d<b)b=d; } return exp(-(b-a)*7.5); }
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 p=uv+.045*vec2(sin(uv.y*7.+uT*.7),cos(uv.x*6.-uT*.6)); float x=ca(p*3.6+uT*.05,uT*.75),y=ca(p*5.4-uT*.04+9.,uT*.62+2.),c=x*.72+y*.42+x*y*1.3; vec2 q=abs(fract((uv+.012*vec2(sin(uv.y*17.+uT*1.1),cos(uv.x*15.+uT)))*4.5)-.5); float li=smoothstep(.455,.49,max(q.x,q.y)); float b=.17+.10*ruido(uv*2.+uT*.1);
  o.den=clamp(b+c*.75-li*.09,0.,1.); o.luz=b*1.2+c*1.05-li*.09; o.g=clamp(.80-c*.75+uv.y*.22,0.,1.); }`),

faroles: C('Faroles', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float v=0.,g=.8,ag=-.30; bool re=uv.y<ag; vec2 p=uv; if(re){ p.y=2.*ag-uv.y; p.x+=.014*sin(uv.y*90.+uT*2.)*(1.+(ag-uv.y)*5.); } if(h2(cel)>.990&&!re){ v=.22+.2*sin(uT+h2(cel+5.)*70.); g=.6; }
  float mo=ag+.10*ruido(vec2(p.x*2.3,1.))+.05*ruido(vec2(p.x*7.,4.)); if(p.y<mo){ v=.10; g=1.; }
  for(int i=0;i<22;i++){ float f=float(i),z=h1(f*2.7+1.),e=mix(.016,.062,z*z),ci=uT*mix(.010,.026,z)+h1(f*5.1); vec2 c=vec2((h1(f*8.3+floor(ci)*2.7)-.5)*1.95+.03*sin(uT*.35+f*2.),mix(-.36,.68,fract(ci))); vec2 q=(p-c)/e; q*=rot(.10*sin(uT*.6+f)); float d2=dot(q,q); if(d2>36.)continue; float an=.80+.20*q.y; float d=max(abs(q.x)-an,abs(q.y)-1.1); float ha=.26*exp(-d2*.16)*(.4+.6*z); if(d<0.){ float ll=.80+.20*sin(uT*7.+f*5.)*sin(uT*3.1+f); float s=(.42+.62*exp(-dot(q-vec2(0.,-.75),q-vec2(0.,-.75))*.9)*ll)*(.55+.45*z); if(abs(abs(q.x)-an*.5)<.07)s*=.72; if(s>v){ v=s; g=clamp(.42-.42*exp(-dot(q-vec2(0.,-.8),q-vec2(0.,-.8))*.8)+.2*(1.-z),0.,1.); } } else if(ha>.03){ v=max(v,ha+v*.6); g=min(g,.55); } }
  if(re)v*=.95*(.65+.35*sin(uv.y*150.+uT*2.5)); o.den=clamp(v,0.,1.); o.luz=v*1.3; o.g=g; }`),

escamas: C('Olas de papel', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float R=.135; vec2 p=uv+vec2(uT*.010,0.); float v=0.,g=0.; float y0=floor(p.y/(R*.5)); for(int k=-1;k<3;k++){ float j=y0-float(k)+1.; float off=mod(j,2.)*R; float cx=(floor((p.x-off)/(2.*R))+.5)*2.*R+off; float cy=j*R*.5-R+.012*sin(uT*.9+cx*4.+j*.7); float d=length(p-vec2(cx,cy)); if(d<R){ float on=sin(uT*.7-cx*3.2-j*.42),h=h2(vec2(floor(cx/R+.5),j)); float an=fract(d/R*4.-.0); float l=smoothstep(.10,.28,an)*smoothstep(1.,.82,an); v=l*(.26+.40*(.5+.5*on)+.30*pow(max(0.,on),8.)); g=clamp(d/R*.62+.25*h+.12*on,0.,1.); } }
  o.den=clamp(v,0.,1.); o.luz=v*1.35; o.g=g; }`),

respira: C('Respira', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float c=.5-.5*cos(uT*.62); c=c*c*(3.-2.*c); float R=mix(.085,.205,c),gi=uT*.10+c*1.05,s=0.,r=length(uv),bo=uCelda.y/uN; for(int i=0;i<8;i++){ float a=float(i)*.7854+gi; float d=length(uv-R*vec2(cos(a),sin(a)))-R*1.06; s+=smoothstep(bo,-bo,d)*(.10+.09*smoothstep(-R,0.,d))+exp(-d*d/(bo*bo*1.1))*.42; }
  float R2=R*2.06,af=max(r-R2,0.); float on=.20*pow(.5+.5*sin(r*46.-uT*1.7),2.)*exp(-af*4.2)*step(.001,af); s=s*(.75+.35*c)+on; o.den=clamp(s,0.,1.); o.luz=s*1.15; o.g=clamp(r/(R2+.16)*.95,0.,1.); }`),

nebulosa: C('Nebulosa', `
void campo(vec2 uv,vec2 cel,inout Salida o){ vec2 p=uv*1.9+vec2(uT*.014,3.); vec2 w=vec2(ruido(p*1.4+uT*.02),ruido(p*1.4+7.))-.5; p+=w*1.3; float n=ruido(p*1.5)*.5+ruido(p*3.2+w)*.27+ruido(p*6.7)*.15+ruido(p*14.)*.08; float k=ruido(p*2.4+20.)*.6+ruido(p*5.1+w*2.)*.4; float v=pow(smoothstep(.28,.82,n),1.5)*(1.-.82*smoothstep(.52,.72,k)); float e=0.; for(int i=0;i<9;i++){ float f=float(i); vec2 q=abs(uv-vec2((h1(f*6.1)-.5)*1.7,(h1(f*2.7)-.5)*.9)); float t=.6+.4*sin(uT*(.6+h1(f))+f*4.),z=.5+.5*h1(f*8.); e+=z*t*(exp(-dot(q,q)*2600.)*1.2+.55*exp(-q.x*170.-q.y*17.)+.55*exp(-q.y*130.-q.x*22.)); } float x=h2(cel); if(x>.978)e+=.22+.22*sin(uT*1.4+x*900.);
  o.den=clamp(v*.95+e,0.,1.); o.luz=v*1.15+e*1.2; o.g=e>v?.0:clamp(.98-n*1.05+w.x*.6,0.,1.); }`),

perseidas: C('Perseidas', `
void campo(vec2 uv,vec2 cel,inout Salida o){ float v=0.,g=.7; float vl=exp(-pow((uv.y-.10-uv.x*.55)*3.6,2.)); v=vl*(.10+.30*smoothstep(.35,.8,ruido(uv*5.+3.)*.6+ruido(uv*13.)*.4)); float x=h2(cel); if(x>.975-.03*vl){ v=max(v,.22+.35*abs(sin(uT*.8+x*700.))); g=.35; }
  for(int i=0;i<9;i++){ float f=float(i),c=uT*(.17+.06*h1(f+1.))+h1(f*4.7),k=floor(c),t=fract(c)*4.2; if(t>1.25)continue; vec2 d=normalize(vec2(-1.,-.52+.10*(h1(k+f)-.5))),s=vec2((h1(k*3.1+f*2.)-.12)*1.35,.18+.38*h1(k*1.7+f*5.)); vec2 q=uv-(s+d*t*.75); float al=-dot(q,d),la=abs(dot(q,vec2(-d.y,d.x))); if(al>0.&&al<.34){ float y=smoothstep(uCelda.y/uN*1.25,.0,la)*1.5*pow(1.-al/.34,1.3)*smoothstep(1.25,.7,t); if(y>v){ v=y; g=al*1.6; } } if(length(q)<.011){ v=1.; g=0.; } }
  float x2=uv.x*21.,pi=0.; for(int k=0;k<2;k++){ float f=float(k),z=x2*(f<.5?1.6:1.)+f*5.,n=floor(z),h=(f<.5?.10:.15)+.13*h1(n+f*31.),lx=abs(fract(z)-.5),y=uv.y+.5; float b=.50*(1.-y/h)*(.62+.38*(1.-fract(y*(f<.5?40.:28.)))); if(y<h&&lx<max(b,.05)){ pi=1.; v=f<.5?.34:.16; g=1.; } } vec2 ca=uv-vec2(.36,-.445); if(abs(ca.x)<.075-ca.y*.9&&ca.y>-.06&&ca.y<.07){ v=.62+.18*sin(uT*2.3)*sin(uT*5.1)-abs(ca.x)*3.; g=.08; if(abs(ca.x)<.012&&ca.y<.02)v=.2; }
  o.den=clamp(v,0.,1.); o.luz=v*1.25; o.g=clamp(g,0.,1.); }`),

// El bichito vive en una terminal: camina por los renglones, salta de uno a otro y piensa. Cada tramo de 7 s sale de su numero, sin guardar nada.
companero: C('Compañero de código', `
vec3 lugar(float k){ float n=h1(k*1.7+3.),r=floor(n*4.); return vec3((h1(k*2.9+1.)-.5)*1.15,r,0.); }
float piso(float r){ return r<.5?-.30:r<1.5?-.135:r<2.5?.03:.195; }
void campo(vec2 uv,vec2 cel,inout Salida o){ float an=uRes.x/uN*.5,ce=uCelda.y/uN; float ci=uT/7.,k=floor(ci),t=fract(ci)*7.; vec3 a=lugar(k),b=lugar(k+1.); float ya=piso(a.y),yb=piso(b.y); float med=mix(a.x,b.x,.80),ca=clamp((t-1.6)/3.6,0.,1.),sa=clamp((t-5.4)/1.1,0.,1.),di=b.x>a.x?1.:-1.; vec2 c=vec2(mix(a.x,med,ca),ya); bool anda=t>1.6&&t<5.2,vuela=sa>0.&&sa<1.; if(sa>0.)c=vec2(mix(med,b.x,sa),mix(ya,yb,sa)+.19*4.*sa*(1.-sa)); 
  float e=.0125*max(1.,ce*1.02/.0125*.5); vec2 q=(uv-c)/e; float ap=sa>.97?.0:sin(uT*2.)*.0; if(anda)q.y-=abs(sin(uT*9.))*.9;
  vec2 s=vec2(q.x*di,q.y); float den=0.; vec2 m=abs(vec2(s.x,s.y-7.6)); bool cu=m.x<6.5&&m.y<4.3; bool br=abs(s.x)<8.6&&abs(s.y-(vuela?9.6:6.9))<1.15; float fa=uT*9.; bool pa=false; for(int i=0;i<4;i++){ float f=float(i),x=(f<1.5?-5.3+f*2.7:2.6+(f-2.)*2.7),l=anda?max(0.,sin(fa+f*2.4))*1.5:vuela?-.6:0.; if(abs(s.x-x)<.85&&s.y>l&&s.y<3.6)pa=true; }
  bool pes=fract(uT*.27)<.035||fract(uT*.27+.06)<.02; float mi=anda||vuela?1.1:1.2*sin(floor(uT*.9)*2.); bool ojo=min(abs(s.x-3.1-mi*.6),abs(s.x+2.6-mi*.6))<.80&&abs(s.y-8.7)<(pes?.35:1.5);
  if(cu||br||pa){ if(cu&&ojo){ o.den=0.; return; } o.den=1.; o.luz=.98+.12*sin(uv.y*30.)-(pa?.18:0.); o.g=.0; o.cod=0.; return; }
  if(m.x<8.2&&m.y<5.9||abs(s.x)<9.6&&abs(s.y-6.9)<2.2||abs(s.x)<7.&&s.y<4.&&s.y>-.2){ return; }
  if(!anda&&!vuela&&t<1.6){ vec2 z=q-vec2(0.,16.+.7*sin(uT*3.)); float r=length(z),aa=atan(z.y,z.x)+uT*1.5; if(r<3.1*(.42+.58*pow(abs(cos(aa*3.)),3.))){ o.den=.9; o.luz=1.1; o.g=.18; return; } }
  float es=0.; for(int i=1;i<9;i++){ float f=float(i),tt=t-f*.13; if(tt<1.6)break; float c2=clamp((tt-1.6)/3.6,0.,1.),s2=clamp((tt-5.4)/1.1,0.,1.); vec2 w=vec2(mix(a.x,med,c2),ya); if(s2>0.)w=vec2(mix(med,b.x,s2),mix(ya,yb,s2)+.76*s2*(1.-s2)); w+=vec2(h1(f+k)-.5,h1(f*3.+k)+.4)*.055; if(length(uv-w)<ce*.55){ es=1.-f/9.; break; } } if(es>0.){ o.den=.3+.5*es; o.luz=.3+es; o.g=.12; o.cod=2.+15.; return; }
  // Caja de entrada, abajo
  float col=cel.x-floor(uGrilla.x*.5-.62/(uCelda.x/uN)),anc=floor(1.24/(uCelda.x/uN)),ren=floor((uv.y+.34)/ce); if(col>=0.&&col<=anc&&ren>=-2.&&ren<=0.){ bool la=col<.5||col>anc-.5; if(ren!=-1.||la){ o.den=.5; o.luz=.55; o.g=.75; o.cod=2.+(ren==-1.?17.:ren==0.?(col<.5?18.:col>anc-.5?19.:16.):(col<.5?20.:col>anc-.5?21.:16.)); return; } if(col==2.){ o.den=.8; o.luz=.9; o.g=.0; o.cod=2.+22.; return; } if(col==4.&&fract(uT*.9)<.55){ o.den=1.; o.luz=.9; o.g=.45; o.cod=2.+23.; return; } return; }
  // Renglones de codigo: son los pisos por donde camina. Se escriben solos.
  for(int r=1;r<4;r++){ float f=float(r),y=piso(f); float rr=floor((y-uv.y)/ce); if(rr<0.||rr>1.)continue; float x=cel.x-floor(uGrilla.x*.5-.70/(uCelda.x/uN)),pg=floor(uT/21.+f*.31),es2=fract(uT/21.+f*.31)*21.*26.; float la=floor((.62+.75*h1(f*3.+rr+pg*5.))*1./(uCelda.x/uN)); float sang=rr*2.+floor(h1(f+pg)*3.)*2.; if(x<sang||x>la||x+rr*la>es2)continue; float pal=floor((x+floor(h1(f*7.+rr)*6.))/6.),hu=mod(x+floor(h1(f*7.+rr)*6.),6.); if(hu<.5)continue; float hh=h2(vec2(pal,f*4.+rr+pg)); o.den=.6; o.luz=.62+.38*hh; o.g=.40+.58*hh; float w=h2(vec2(x,f*9.+rr+pg*3.)); o.cod=2.+floor(w*15.); return; } }`),
};
})(typeof window !== 'undefined' ? window : globalThis);
