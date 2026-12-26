// Motor ASCII de K3rn (WebGL2, sin dependencias). Lo usan igual la web y la app de Windows.
// Tres pases: 1) la escena se dibuja a UN pixel por caracter (por eso es tan barato),
// 2) el resplandor se calcula sobre esa textura chica, 3) recien al final se pintan las letras.
(function (g) {
'use strict';
const ESC = g.K3RN_ESCENAS, MAS = g.K3RN_MASCOTAS, CAM = g.K3RN_CAMINO; if (!Object.hasOwn) Object.hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k); // navegadores de 2021
const CAPAS = ['nada', 'codigo', 'lluvia', 'ondas', 'estrellas', 'puntos', 'nieve'];
const LETRAS = {
  codigo: { nombre: 'Código', rampa: '.,:;-~=+*ox%#&@$8BMW', signos: '01{}[]()<>/;=+*$&|!?#01:' },
  bloques: { nombre: 'Bloques', rampa: '·░▒▓█', signos: '▖▗▘▙▚▛▜▝▞▟░▒▓█▀▄▌▐▖▗▘▝▚▞' },
  binario: { nombre: 'Binario', rampa: '.·-1+7035689', signos: '010110100101101001011010' },
  puntos: { nombre: 'Puntos', rampa: '·∙•●', signos: '·∙•●·∙•●·∙•●·∙•●·∙•●·∙•●' },
  letras: { nombre: 'Letras', rampa: '.ilcvxzsoeanhkbdXZEKRNBM', signos: 'KERNELkerningK3RNabcdefg' },
  lineas: { nombre: 'Líneas', rampa: '·-–=≡╪╬', signos: '─│┌┐└┘├┤┬┴┼═║╒╓╔╕╖╗╘╙╚╛╜' },
  lirio: { nombre: 'Lily let it bloom', rampa: 'iltyeobm', signos: 'lilyletitbloomlilyletitb' },
  terminal: { nombre: 'Terminal', rampa: '.:-=+*oxX#%&▒▓█', signos: 'acdeilmnoprst({*─│╭╮╰╯>_' },
};
const BASE = { v: 1, nombre: 'Sin nombre', escena: 'etiqueta', c: ['#fff573', '#ff9e33', '#ff548f', '#cc9eff'], fondo: '#000000', atras: '#40404a',
  vel: 1, giro: 1, escala: 1, x: 0, y: 0, inclina: 0, densidad: 14, brillo: .5, letras: 'codigo', capa: 'codigo', capaInt: .5, rayos: 0, glitch: 0, barrido: 1, volumen: .5, tinte: 0, grosor: .1, relieve: 0, contorno: 0, angulo: 0, satura: 1, contraste: 1, aclara: 0, movim: 0, ritmo: 0, flota: 0, balanceo: 0, latido: 0, paseo: 0, onda: 0, cabeceo: 0, ciclo: 0, desarma: 0, texto: 'HOLA', img: '' };
const RANGO = { vel: [0, 3], giro: [-3, 3], escala: [.4, 1.8], x: [-.6, .6], y: [-.4, .4], inclina: [-1, 1], densidad: [8, 36], brillo: [0, 1], capaInt: [0, 1], rayos: [0, 1], glitch: [0, 1], barrido: [0, 1], volumen: [0, 1], tinte: [0, 1], grosor: [0, 1], relieve: [0, 1], contorno: [0, 1], angulo: [-1, 1], satura: [0, 2], contraste: [.5, 2], aclara: [-1, 1], movim: [0, 4], ritmo: [0, 3], flota: [0, 1], balanceo: [0, 1], latido: [0, 1], paseo: [0, 1], onda: [0, 1], cabeceo: [0, 1], ciclo: [0, 1], desarma: [0, 1] };
const ANIMA = ['flota', 'balanceo', 'latido', 'paseo', 'onda', 'cabeceo', 'ciclo', 'desarma'];
// Como avanza el giro: parejo, con pausas, pendulo o de a cuartos. Devuelve siempre un angulo entre 0 y TAU. Igual que Giro en Motor.cs.
const girar = (a, r) => { const T = Math.PI * 2, q = a / (T / 4), i = Math.floor(q), x = Math.min(1, (q - i) * 2.6); return ((r === 1 ? a - .24 * Math.sin(4 * a) : r === 2 ? .9 * Math.sin(a) : r === 3 ? (i + x * x * (3 - 2 * x)) * T / 4 : a) + T) % T; };
const DE_IMAGEN = ['volumen', 'tinte', 'grosor', 'relieve', 'contorno', 'angulo', 'satura', 'contraste', 'aclara', 'movim'];

// Imagen de un fondo: base64 de [1, ancho, alto] y dos bytes por pixel (rgb de 5 bits y uno de "es objeto").
// Es un formato propio y no un PNG para que nada de afuera pase por un decodificador, ni aca ni en la app nativa.
let imgOk = '', imgBytes = null;
function leerImagen(s) { if (s && s === imgOk) return imgBytes; if (typeof s !== 'string' || s.length < 100 || s.length > 43700 || !/^[A-Za-z0-9+/]+={0,2}$/.test(s)) return null;
  try { const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)); if (b[0] !== 1 || b[1] < 8 || b[1] > 128 || b[2] < 8 || b[2] > 128 || b.length !== 3 + b[1] * b[2] * 2) return null; imgOk = s; return imgBytes = b; } catch { return null; } }

// Todo lo que llega de afuera (enlaces, archivos .k3rn) pasa por aca: solo salen valores conocidos y acotados.
function normalizar(e) {
  const o = { ...BASE, c: [...BASE.c] }; e = e && typeof e === 'object' ? e : {};
  const hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  if (typeof e.escena === 'string' && Object.hasOwn(ESC, e.escena)) o.escena = e.escena;
  if (Array.isArray(e.c)) for (let i = 0; i < 4; i++) if (hex(e.c[i])) o.c[i] = e.c[i].toLowerCase();
  for (const k of ['fondo', 'atras']) if (hex(e[k])) o[k] = e[k].toLowerCase();
  for (const k in RANGO) if (Number.isFinite(e[k])) o[k] = Math.round(Math.min(RANGO[k][1], Math.max(RANGO[k][0], e[k])) * 1000) / 1000;
  o.movim = Math.round(o.movim); o.ritmo = Math.round(o.ritmo);
  if (Object.hasOwn(LETRAS, String(e.letras))) o.letras = e.letras;
  if (CAPAS.includes(e.capa)) o.capa = e.capa;
  const limpio = (s, n) => s.replace(/[\u0000-\u001f\u007f<>"'`]/g, m => (n === 14 && m >= ' ' ? m : '')).slice(0, n);
  if (typeof e.nombre === 'string') o.nombre = limpio(e.nombre, 40).trim() || BASE.nombre;
  if (o.escena === 'imagen') { if (leerImagen(e.img)) o.img = e.img; else o.escena = BASE.escena; }
  if (typeof e.texto === 'string') o.texto = limpio(e.texto, 14) || BASE.texto;
  return o;
}
function codificar(cfg) { // solo lo que difiere de la base, para que el enlace sea corto
  const n = normalizar(cfg), d = {}; for (const k in n) if (JSON.stringify(n[k]) !== JSON.stringify(BASE[k])) d[k] = n[k];
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(d)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodificar(s) {
  try { if (typeof s !== 'string' || s.length > 4000) return null;
    return normalizar(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))))); } catch { return null; }
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

const COMUN = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uRes,uCelda,uGrilla,uPos,uMouse; uniform float uN,uT,uTg,uEscala,uIncl,uCapaInt,uRayos,uGlitch,uBarrido,uFlota,uBalanceo,uLatido,uPaseo,uOnda,uCabeceo,uCiclo,uDesarma; uniform int uCapa;
uniform vec3 uC0,uC1,uC2,uC3,uAtras; out vec4 sal;
#define TAU 6.2831853
struct Salida{ float den,luz,g,cod; };
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
float caja(vec3 p,vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); }
float caja2(vec2 p,vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float extruir(float d,float z,float h){ vec2 w=vec2(d,abs(z)-h); return min(max(w.x,w.y),0.)+length(max(w,0.))-.025; }
vec3 grad(float x){ x=clamp(x,0.,1.); if(uCiclo>0.) x=1.-abs(fract((x+uT*.35*uCiclo)*.5)*2.-1.); x*=3.; return x<1.?mix(uC0,uC1,x):x<2.?mix(uC1,uC2,x-1.):mix(uC2,uC3,x-2.); }
`;
// cod: 0 letra segun el brillo, 1 signo al azar, 2 en adelante el signo numero cod-2 (asi una escena puede escribir una frase).
const CUERPO = tipo => `
float quebrado(float y,float s){ return (ruido(vec2(y*4.,s))-.5)*.34+(ruido(vec2(y*13.,s+7.))-.5)*.12+(ruido(vec2(y*34.,s+3.))-.5)*.04; }
void main(){
  vec2 cel=floor(gl_FragCoord.xy); const float T=4.6;
  float id=floor(uT/T),loc=mod(uT,T),fl=uRayos*exp(-loc*4.5)*(.65+.35*sin(loc*70.));
  if(uGlitch>0.){ float q=floor(uT*18.),on=step(1.-.16*uGlitch,h1(floor(uT*2.3)))+step(loc,.28)*step(.01,uRayos);
    cel.x+=min(on,1.)*floor((h2(vec2(floor(cel.y/3.),q))-.5)*18.*uGlitch*step(.66,h2(vec2(floor(cel.y/3.)+9.,q)))); }
  vec2 uv0=((cel+.5)*uCelda-.5*uRes)/uN, uv=(uv0-uPos)/uEscala; vec3 col=vec3(0); float den=0.,cod=0.,modelo=0.;
  uv-=vec2(.20*uPaseo*sin(uT*.41),.08*uPaseo*sin(uT*.73)+.06*uFlota*sin(uT*1.3)); uv*=rot(.32*uBalanceo*sin(uT*.9));
  if(uLatido>0.){ float x=fract(uT*.8); uv/=1.+uLatido*(.20*exp(-pow((x-.12)*12.,2.))+.12*exp(-pow((x-.36)*12.,2.))); }
  uv+=uOnda*vec2(.045*sin(uv.y*11.+uT*2.6),.020*sin(uv.x*9.+uT*1.9));
  float azar=h2(cel+floor(uT*2.+h2(cel)*9.)*.31);
` + (tipo === 'modelo' ? `
  float cub=0.,luz=0.; vec3 cb=vec3(0);
  if(abs(uv.x)<LIM.x&&abs(uv.y)<LIM.y){ preparar(); mat2 MX=rot(uMouse.x*.5),MY=rot(uIncl*.9+.5*uCabeceo*sin(uT*.8)-uMouse.y*.35);
    // El primer rayo explora: si nunca se acerca al modelo, los otros tres no se tiran; si se acerca, arrancan desde ahi.
    float cerca=max(.03,uCelda.y/uN/uEscala*3.)/PASO,ti=3.; bool lejos=true;
    for(int i=0;i<4;i++){ vec2 s=vec2(float(i&1),float(i>>1))*.5-.25; vec3 ro=vec3(0,0,-5.),rd=normalize(vec3(uv+s*uCelda/uN/uEscala,1.5)); ro.yz*=MY; rd.yz*=MY; ro.xz*=MX; rd.xz*=MX;
      float t=ti,d=1.; for(int k=0;k<72;k++){ d=mapa(ro+rd*t); if(i==0&&lejos){ if(d<cerca)lejos=false; else ti=t; } if(d<.003||t>7.2)break; t+=d*PASO; }
      if(lejos)break;
      if(d<.02&&t<7.2){ vec3 p=ro+rd*t,n=vec3(0); for(int k=0;k<4;k++){ vec3 e=.5773*(2.*vec3(float(((k+3)>>1)&1),float((k>>1)&1),float(k&1))-1.); n+=e*mapa(p+e*.004); } n=normalize(n);
        vec3 l=normalize(vec3(.45,.7,-.9)); float dif=max(dot(n,l),0.),esp=pow(max(dot(reflect(-l,n),-rd),0.),18.);
        float barr=uBarrido*exp(-pow((p.x+p.y*.6-mix(-3.5,3.5,fract(uT*.16)))*2.6,2.));
        float ao=clamp(mapa(p+n*.30)/.30,0.,1.); ao=.18+.82*ao; float L=.10+.42*dif+.5*esp+.4*barr+.42*ruido(p.xy*2.6+vec2(uT*.35,-uT*.5))+fl*.6; L*=ao;
        vec4 tn=tinta(p,grad(.5+.27*p.x-.20*p.y+.08*sin(uT*.45))); cb+=tn.rgb*(.70+.5*L)*(.35+.65*ao)+esp*.25+barr*.12+fl*.3; luz+=min(L*tn.a,1.); cub+=1.; } } }
  if(cub>0.){ col=cb/cub; den=max(luz/4.,.07); modelo=1.; }
` : `
  Salida o=Salida(0.,0.,0.,0.); preparar(); campo(uv,cel,o); den=clamp(o.den,0.,1.); col=grad(o.g)*o.luz*(1.+fl); cod=o.cod;
`) + `
  if(uDesarma>0.&&h2(cel+17.)<uDesarma*smoothstep(.25,1.,sin(uT*.55))){ den=0.; col=vec3(0); modelo=0.; }
  if(den<.03&&uCapa>0&&uCapaInt>0.){ float v=0.,r=length(uv0); vec3 k=uAtras;
    if(uCapa==1){ float n=ruido(uv0*4.+vec2(uT*.10,-uT*.07))*.65+ruido(uv0*9.-uT*.13)*.35; v=smoothstep(.42,.85,n); cod=1.; }
    else if(uCapa==2){ for(int q=0;q<2;q++){ float s=h1(cel.x+float(q)*77.),vel=mix(5.,17.,s),lar=mix(12.,34.,h1(cel.x*1.7+float(q))),y=mod(cel.y+uT*vel+s*400.,uGrilla.y+lar+20.*s),c=1.-y/lar;
      if(c>0.&&h1(cel.x*3.1+float(q)*13.)>.45) v=max(v,c*c*(q==0?.75:.4)+step(y,1.)*.55); } k=mix(uAtras,grad(.5+uv0.x*.55),.6); cod=1.; }
    else if(uCapa==3){ v=pow(.5+.5*sin(r*17.-uT*1.5),8.)*exp(-r*1.1); cod=1.; }
    else if(uCapa==4){ float x=h2(cel); v=step(.985,x)*(.4+.6*abs(sin(uT*1.4+x*900.))); }
    else if(uCapa==6){ for(int q=0;q<3;q++){ float f=float(q),e=mix(34.,14.,f*.5); vec2 b=uv0*e+vec2(sin(uT*.5+f*2.)*.8+uT*.25,uT*(1.3+f*.5)),n=floor(b); if(h2(n+f*19.)>.80) v=max(v,smoothstep(.26+.06*f,.06,length(fract(b)-.5-(vec2(h2(n+3.),h2(n+8.))-.5)*.4))*(.45+.27*f)); } }
    else { v=step(mod(cel.x,8.),.5)*step(mod(cel.y,4.),.5)*(.45+.55*sin(uT*1.2+cel.x*.08+cel.y*.13)); }
    v*=uCapaInt*2.; col=k*v; den=v>.04?clamp(v*.7,.07,1.):0.; }
  if(fl>.045){ float yn=uv0.y+.5,asp=uRes.x/uRes.y,dir=h1(id+3.)-.5,x0=dir*asp*.95;
    for(int k=0;k<4;k++){ float s=id*5.+float(k)*2.3,bx=mix(x0*.25,x0,smoothstep(0.,1.,yn)),x=bx+quebrado(yn,s),nace=1.;
      if(k>0){ float yb=.35+.5*h1(s); x=bx+quebrado(yn,id*5.)+max(yb-yn,0.)*(h1(s+1.)-.5)*2.6+quebrado(yn,s)*.5*smoothstep(yb,yb-.1,yn); nace=step(yn,yb)*smoothstep(yb-.45,yb,yn); }
      float b=.010/(abs(uv0.x-x)+.004)*fl*step(1.-loc*9.,yn)*nace*(k==0?1.:.55); if(b>.12&&modelo<.5){ col+=mix(grad(.15+.5*yn),vec3(1),clamp(b*.6,0.,.85))*min(b,1.8); den=max(den,min(b*1.2,1.)); cod=0.; } } }
  float gl=den<.03?0.:cod>1.5?14.+cod:cod>.5?16.+floor(azar*24.):1.+floor(min(den,.999)*15.);
  sal=vec4(gl>0.?col:vec3(0),(gl+modelo*64.)/255.); }`;

const MEZCLA = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D uA,uB; uniform float uM,uT; out vec4 o;
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec2 t=vec2(textureSize(uA,0)); float u=h2(floor(gl_FragCoord.xy))*.55+.45*gl_FragCoord.x/t.x; float k=uM*1.12-u*1.0;
  vec4 a=texelFetch(uA,c,0),b=texelFetch(uB,c,0); o=k>0.?b:a; if(abs(k)<.05&&uM>0.&&uM<1.){ vec3 m=max(a.rgb,b.rgb); o=vec4(m*1.3+.05*max(m.r,max(m.g,m.b)),(16.+floor(h2(gl_FragCoord.xy+floor(uT*30.))*24.))/255.); } }`;
const HALO = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D uCel; uniform vec2 uGrilla; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy/uGrilla,px=1./uGrilla; vec3 s=vec3(0);
  for(int i=0;i<8;i++){ float a=float(i)*.7854+.3; vec2 d=vec2(cos(a),sin(a)*.57);
    s+=textureLod(uCel,uv+d*px*3.,1.5).rgb*.075+textureLod(uCel,uv+d*px*8.,3.).rgb*.05+textureLod(uCel,uv+d*px*18.,4.).rgb*.03; } o=vec4(s,1); }`;
const FINAL = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uCel,uAtlas,uHalo; uniform vec2 uRes,uCelda,uGrilla,uFoco; uniform float uT,uBrillo,uAb,uZoom,uN; uniform vec3 uFondo; out vec4 o;
vec4 celda(vec2 px,out float cub,out float m){ vec2 c=floor(px/uCelda); vec4 v=texelFetch(uCel,ivec2(clamp(c,vec2(0),uGrilla-1.)),0);
  float g=floor(v.a*255.+.5); m=step(64.,g); g-=64.*m; vec2 f=px/uCelda-c; f.y=1.-f.y; f=clamp(f,.004,.996); cub=textureLod(uAtlas,vec2((g+f.x)/40.,f.y),0.).r; return v; }
void main(){ vec2 px=uFoco+(gl_FragCoord.xy-uFoco)/uZoom,uv=px/uRes,q=(px-.5*uRes)/uN; float cub,m; vec4 v=celda(px,cub,m); vec3 c=v.rgb,cc=vec3(cub);
  if(uAb>.01){ vec2 d=normalize(q+1e-4)*uAb*length(q)*uCelda.y*.3; float cr,cb; vec4 a=celda(px+d,cr,m),b=celda(px-d,cb,m); c.r=a.r;c.b=b.b;cc.r=cr;cc.b=cb; }
  float L=dot(uFondo,vec3(.3,.59,.11)); vec3 h=textureLod(uHalo,uv,0.).rgb;
  if(L<.42){ vec3 s=c*cc+(m>.5?c*.10*(1.-cc):vec3(0)); o.rgb=uFondo*(1.-min(max(s.r,max(s.g,s.b))*1.1,1.))+s+h*uBrillo*.72; }
  else { float s=max(c.r,max(c.g,c.b)); vec3 t=s>0.?c/max(s,.001)*min(s,1.):vec3(0); t=mix(t,c,.5); float a=cub*(m>.5?1.:clamp(s*1.5,0.,1.)); o.rgb=mix(uFondo,min(t,1.),a)*(1.-.0*h); if(m>.5)o.rgb=mix(o.rgb,min(t,1.),.10*(1.-cub)); }
  o.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uT)*43758.5453)-.5)/255.*step(.004,max(o.r,max(o.g,o.b))); o.a=1.; }`;
const VERT = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';

// Mascota: se dibuja sobre las celdas ya hechas del fondo, sin tocar las que no ocupa. La estela no se mezcla (cada celda es una sola
// letra): se siembran signos con mas o menos frecuencia.
const MASCOTA = glsl => COMUN + `
uniform vec2 uP[24]; uniform vec3 uEst; uniform float uTam,uV,uEla,uBri;
vec3 tono(float x){ return grad(clamp(x,0.,1.)); }
vec2 rumbo(){ return normalize(uP[0]-uP[3]+vec2(1e-5,0.)); }
float camino(vec2 q,out float w){ float m=1e9,L=0.; w=0.; for(int i=0;i<23;i++){ vec2 a=uP[i],b=uP[i+1],d=b-a,r=q-a; float l=dot(d,d); if(l<1e-6)continue; float t=clamp(dot(r,d)/l,0.,1.); vec2 e=r-d*t; float s=dot(e,e); if(s<m){ m=s; L=(float(i)+t)*.25; w=sqrt(s)*(d.x*r.y-d.y*r.x<0.?1.:-1.); } } return L; }
// De perfil y derecha, mirando para donde nada: inc es cuanto se inclina al subir. Al darse vuelta se angosta, como si girara.
vec2 lado(vec2 r,float inc){ float s=uEst.x<0.?-1.:1.,e=max(.30,min(1.,abs(uEst.x)*2.2)),a=-uEst.y*inc; r.x*=s; r=vec2(cos(a)*r.x-sin(a)*r.y,sin(a)*r.x+cos(a)*r.y); r.x/=e; return r; }
${glsl}
void main(){ vec2 cel=floor(gl_FragCoord.xy); vec4 s=vec4(0.); float n=0.,bo=0.; vec2 c0=(cel+.5)*uCelda-.5*uRes;
  for(int i=0;i<4;i++){ vec4 c=bicho((c0+(vec2(float(i&1),float(i>>1))*.5-.25)*uCelda)/uTam); if(c.a>0.){ s+=c; n+=1.; } else if(c.a<0.)bo+=1.; }
  if(n>1.5){ s/=n; s.rgb*=uBri; float de=clamp(s.a*n*.25,0.,.999); sal=vec4(max(s.rgb,vec3(0.)),(s.a<.01?0.:1.+floor(de*15.)+64.)/255.); return; }
  if(bo+n>1.5){ sal=vec4(0.); return; }
  float w,L=camino(c0/uTam,w); vec4 e=estela(L,w)*uEla; if(L>5.7||e.a*1.5<h2(cel+floor(uT*5.+h2(cel)*7.)*.37))discard;
  sal=vec4(e.rgb/max(uEla,.01)*uBri*(.45+1.1*e.a),(16.+floor(h2(cel+floor(uT*3.)*.7)*24.))/255.); }`;

function fuente(id) { if (id[0] === '@') return MASCOTA(MAS[id.slice(1)].glsl); const e = ESC[id], pre = e.tipo === 'modelo' ? `const vec2 LIM=vec2(${e.lim.map(n => n.toFixed(3))}); const float PASO=${e.paso.toFixed(3)};\n` : 'void preparar(){}\n'; return COMUN + pre + e.glsl + (e.glsl.includes('vec4 tinta(') ? '' : '\nvec4 tinta(vec3 p,vec3 b){ return vec4(b,1.); }') + CUERPO(e.tipo); }

// Opciones de las mascotas y sus valores de fabrica. Motor.cs lee las mismas.
// ids: cuales (varias a la vez), cant: cuantas en total, colores: '' los suyos, 'fondo' los del fondo o cuatro propios, fuera: pantallas donde no entran.
const MASC = { ids: [], cant: 1, tam: 100, vel: 100, estela: 100, brillo: 100, colores: '', zona: 'todo', cada: 0, fuera: [], prot: true };
const ZONAS = { todo: [0, 1], arriba: [0, .42], medio: [.28, .72], abajo: [.58, 1] }, TAMS = [1, .8, .64, .9, .72, .56, .85, .68];
// cada: 0 siempre, 1 noventa segundos cada cuatro minutos, 2 un minuto cada quince. Aparece y se va creciendo y achicandose.
const presencia = (s, cada) => { if (!cada) return 1; const [P, n] = cada === 1 ? [240, 90] : [900, 60], f = s % P, x = Math.min(1, Math.max(0, Math.min(f, n - f) / 1.2)); return x * x * (3 - 2 * x); };

let cola = [];
class Motor {
  // o: {fps, dpr, celdaMin (alto minimo de letra en px), densidad (fija la de todas), zoom (atlas grande), conservar}
  constructor(canvas, cfg, o = {}) {
    this.cv = canvas; this.o = { fps: 60, dpr: 2, celdaMin: 0, ...o }; this.nivel = 0; this.sil = null;
    this.din = { zoom: 1, foco: [.5, .5], kern: 0, mouse: [0, 0], x: 0, y: 0, escala: 1, vel: 1, giro: null, brillo: 1 };
    this.t = o.t ?? 20 + Math.random() * 40; this.tg = o.tg ?? 0; this.mz = 1; this.progs = {}; this.activo = false; this.cuadros = 0;
    this.cfg = normalizar(cfg); this._bucle = this._bucle.bind(this); this.iniciar();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (this.cpu || this.muerto) return; this.perdido = true; cancelAnimationFrame(this.raf); clearTimeout(this.tPerd); this.tPerd = setTimeout(() => { if (this.perdido) this.aCPU('contexto perdido'); }, 4000); });
    canvas.addEventListener('webglcontextrestored', () => { if (this.cpu) return; this.perdido = false; this.progs = {}; this.iniciar(); if (this.activo) { this.activo = false; this.andar(); } else this.dibujar(); });
  }
  // Sin WebGL2 (o si la placa falla a mitad de camino) sigue el motor de respaldo, cpu.js. Un lienzo que ya fue de WebGL no se puede reusar: se cambia por uno igual.
  aCPU(por) { if (!K3RN.Respaldo || typeof Worker === 'undefined') throw new Error(por); console.warn('K3rn sigue sin placa de video: ' + por);
    if (this.gl) { const n = this.cv.cloneNode(); n.style.cssText = this.cv.style.cssText; this.cv.replaceWith(n); this.cv = n; this.gl = null; } this.perdido = false; this.cpu = new K3RN.Respaldo(this); this.programa(this.cfg.escena); this.medir(true); if (this.activo) { this.activo = false; this.andar(); } }
  primero() { if (this.visto) return; this.visto = true; this.o.alVer && this.o.alVer(this); }
  iniciar() {
    const gl = this.gl = K3RN.sinPlaca ? null : this.cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: !!this.o.conservar });
    if (!gl) return this.aCPU('sin-webgl2');
    this.flot = !!gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear'); this.par = gl.getExtension('KHR_parallel_shader_compile');
    this.pH = this._prog(HALO); this.pF = this._prog(FINAL); this.pM = this._prog(MEZCLA); this.programa(this.cfg.escena); this.atlasDe = ''; this.textoDe = ''; this.medir(true);
  }
  _prog(fs) { const gl = this.gl, p = gl.createProgram(), sh = []; for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); sh.push(h); }
    gl.linkProgram(p); let f = null; if (!this.par) { f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } const P = { p, sh, u: null, f }; if (f) cola.push([this, P]); return P; }
  // Mientras alguna compilacion siga en la cola de un navegador asi, dibujar tambien traba la pagina: ese rato el fondo espera quieto.
  _enCola() { if (this.par || !cola.length) return false; cola = cola.filter(([m, P]) => !m.muerto && !m.cpu && !m.perdido && !m._hecho(P)); return cola.length > 0; }
  // Termino de compilar? Firefox no tiene KHR_parallel_shader_compile y preguntarle por el programa lo congela: ahi se mira una marca puesta en la cola, detras de la compilacion.
  _hecho(P) { const gl = this.gl; if (P.u) return true; if (this.par) return gl.getProgramParameter(P.p, this.par.COMPLETION_STATUS_KHR); if (!P.f) return true; if (gl.getSyncParameter(P.f, gl.SYNC_STATUS) !== gl.SIGNALED) return false; gl.deleteSync(P.f); P.f = null; return true; }
  _u(P) { if (P.u) return P.u; const gl = this.gl; if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) { const m = P.sh.map(h => gl.getShaderInfoLog(h)).join('') + gl.getProgramInfoLog(P.p); throw new Error('shader: ' + m); }
    P.u = {}; const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P.p, i), k = a.name.replace('[0]', ''); P.u[k] = gl.getUniformLocation(P.p, a.name); } P.sh.forEach(h => gl.deleteShader(h)); P.sh = []; return P.u; }
  programa(id) { if (this.cpu) return this.cpu.programa(id); return this.progs[id] || (this.progs[id] = this._prog(fuente(id))); }
  // true cuando el shader ya compilo: evita el tiron de compilar en pleno scroll.
  listo(id) { if (this.cpu) return this.cpu.listo(id); if (this.perdido) return false; return this._hecho(this.programa(id)); }
  // Todo lo necesario para el proximo cuadro ya compilo? Las fotos (con ancho fijo) si esperan.
  _pronto() { if (this.perdido) return false; if (this.o.ancho) return true; this.armado = this.armado || [this.pH, this.pF, this.pM].every(P => this._hecho(P)); return this.armado && this.listo(this.cfg.escena); }
  // Cada fondo distinto deja su shader en la placa. Quien pasa por muchos (la galeria) pide guardar solo los ultimos: con cien acumulados el navegador se quedaba sin memoria.
  _olvida() { const max = this.o.guarda; if (!max || !this.gl) return; const usa = [this.cfg.escena, this.previa && this.previa.escena, ...(this.masc ? this.masc.ids : [])], l = Object.keys(this.progs); for (const id of l) { if (Object.keys(this.progs).length <= max) return; if (usa.includes(id)) continue; const P = this.progs[id]; P.f && this.gl.deleteSync(P.f); P.f = null; P.u = P.u || {}; P.sh.forEach(h => this.gl.deleteShader(h)); this.gl.deleteProgram(P.p); delete this.progs[id]; } }
  medir(fuerza) {
    const d = Math.min(g.devicePixelRatio || 1, this.o.dpr) * [1, .75, .55][this.nivel]; let W = this.o.ancho || Math.max(2, Math.round(this.cv.clientWidth * d)), H = this.o.alto || Math.max(2, Math.round(this.cv.clientHeight * d));
    const base = this.o.densidad || this.cfg.densidad; let ch = Math.max(this.o.celdaMin * d, base * Math.max(H / 1080, this.o.ancho ? 0 : .55)); if (this.cpu) [W, H, ch] = this.cpu.tam(W, H, ch); ch = Math.max(5, Math.round(ch)); const cw = Math.max(3, Math.round(ch * .5714));
    if (!fuerza && W === this.W && H === this.H && ch === this.ch) return; const gl = this.gl; this.W = W; this.H = H; if (gl) { this.cv.width = W; this.cv.height = H; } this.cw = cw; this.ch = ch; this.gx = Math.ceil(W / cw); this.gy = Math.ceil(H / ch); if (!gl) return;
    for (const x of this.tex || []) { gl.deleteTexture(x[0]); gl.deleteFramebuffer(x[1]); }
    this.tex = [0, 1, 2, 3].map(i => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, this.flot ? gl.RGBA16F : gl.RGBA8, this.gx, this.gy, 0, gl.RGBA, this.flot ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i === 3 ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
      const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); return [x, b]; });
  }
  _lienzoLetras() { const L = LETRAS[this.cfg.letras], k = this.o.zoom ? Math.max(1, Math.round(72 / this.ch)) : 1, clave = [this.cfg.letras, this.cw, this.ch, k].join(); if (clave === this.atlasDe) return null; this.atlasDe = clave;
    const cw = this.cw * k, ch = this.ch * k, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    const pinta = s => { c.width = cw * s.length; c.height = ch; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, ch); x.fillStyle = '#fff'; x.font = `600 ${Math.round(ch * .86)}px "Cascadia Mono",Consolas,Menlo,"DejaVu Sans Mono",monospace`; x.textAlign = 'center'; x.textBaseline = 'middle';
      s.forEach((q, i) => { x.save(); x.beginPath(); x.rect(i * cw, 0, cw, ch); x.clip(); x.fillText(q, (i + .5) * cw, ch * .54); x.restore(); }); };
    // La rampa se ordena por la tinta real de cada signo en esta fuente y tamano, no a ojo.
    const cand = [...L.rampa]; pinta(cand); const tinta = cand.map((q, i) => { const d = x.getImageData(i * cw, 0, cw, ch).data; let s = 0; for (let j = 0; j < d.length; j += 4) s += d[j]; return [s, q]; }).sort((a, b) => a[0] - b[0]);
    const sig = [...L.signos]; while (sig.length < 24) sig.push(...L.signos); pinta([' ', ...Array.from({ length: 15 }, (_, i) => tinta[Math.round(i * (tinta.length - 1) / 14)][1]), ...sig.slice(0, 24)]); return { c, x, k, cw, ch }; }
  hoja() { const h = this._lienzoLetras(); if (h) { const w = h.c.width, a = h.x.getImageData(0, 0, w, h.ch).data, d = new Uint8Array(w * h.ch); for (let i = 0; i < d.length; i++) d[i] = a[i * 4]; this.hojaCPU = { d, w, cw: h.cw, ch: h.ch }; } return this.hojaCPU; }
  _atlas() { const h = this._lienzoLetras(); if (!h) return; const { c, k } = h, gl = this.gl; if (this.atlas) gl.deleteTexture(this.atlas); this.atlas = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    const f = k > 1 ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); }
  // Texto libre: se dibuja en un canvas y se convierte en un campo de distancias para poder extruirlo en 3D.
  silueta(c) { c.img ? this._imagen(c.img) : this._texto(c.texto); }
  _texto(s) { if (s === this.textoDe) return; this.textoDe = s; const H = 96, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), F = '800 66px "Cascadia Mono",Consolas,Menlo,monospace';
    x.font = F; const W = Math.min(720, Math.ceil(x.measureText(s).width) + 30); c.width = W; c.height = H; x.font = F; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, W / 2, H * .52, W - 24);
    const a = x.getImageData(0, 0, W, H).data; this._silueta(W, H, i => a[i * 4 + 3] > 127, null, Math.min(1.9, 1.05 * W / H)); }
  _imagen(s) { if (s === this.textoDe) return; this.textoDe = s; const b = leerImagen(s), W = b[1], H = b[2], v = i => b[3 + i * 2] << 8 | b[4 + i * 2]; this._silueta(W, H, i => v(i) & 1, i => { const c = v(i); return [(c >> 11) / 31, (c >> 6 & 31) / 31, (c >> 1 & 31) / 31]; }, Math.min(1.5, 1.12 * W / H)); }
  // Textura con la distancia al borde (exacta, Felzenszwalb) y, si hay, el color de cada pixel.
  _silueta(W, H, esta, color, hw) { const INF = 1e9, edt = (f, n) => { const v = new Int32Array(n), z = new Float64Array(n + 1), d = new Float64Array(n); let k = 0; z[0] = -INF; z[1] = INF;
      for (let q = 1; q < n; q++) { let r; do { r = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } while (r <= z[k] && --k > -1); k++; v[k] = q; z[k] = r; z[k + 1] = INF; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; } return d; };
    const campo = dentro => { const m = new Float64Array(W * H); for (let i = 0; i < W * H; i++) m[i] = !!esta(i) === dentro ? 0 : 1e7; for (let i = 0; i < W; i++) { const col = new Float64Array(H); for (let j = 0; j < H; j++) col[j] = m[j * W + i]; const d = edt(col, H); for (let j = 0; j < H; j++) m[j * W + i] = d[j]; }
      for (let j = 0; j < H; j++) m.set(edt(m.slice(j * W, j * W + W), W), j * W); return m; };
    const af = campo(true), de = campo(false), esc = 2 * hw / W, px = new Float32Array(W * H * 4); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, o = ((H - 1 - j) * W + i) * 4; px[o] = (Math.sqrt(af[k]) - Math.sqrt(de[k])) * esc; if (color) px.set(color(k), o + 1); }
    this.txTam = [hw, hw * H / W]; this.sil = { px, W, H, tam: this.txTam }; const gl = this.gl; if (!gl) return; if (this.txT) gl.deleteTexture(this.txT); this.txT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.txT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.FLOAT, px);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); }
  _tx(n, x) { this.gl.activeTexture(this.gl.TEXTURE0 + n); this.gl.bindTexture(this.gl.TEXTURE_2D, x); }
  _pase(P, b, w, h, pon) { const gl = this.gl, u = this._u(P); gl.useProgram(P.p); pon(u, gl); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  get N() { return Math.min(this.H, this.W / 1.25); }
  _escena(cfg, destino) { const D = this.din; const forma = cfg.escena === 'texto' || cfg.escena === 'imagen'; if (forma) this.silueta(cfg); this._tx(0, null); this._tx(1, null); this._tx(2, null); this._tx(3, forma ? this.txT : null);
    this._pase(this.programa(cfg.escena), destino, this.gx, this.gy, (u, gl) => { const f = (k, ...v) => u[k] && gl['uniform' + v.length + 'f'](u[k], ...v);
      f('uRes', this.W, this.H); f('uCelda', this.cw, this.ch); f('uGrilla', this.gx, this.gy); f('uN', this.N); f('uT', this.t); f('uTg', girar(this.tg, cfg.ritmo)); f('uPos', cfg.x + D.x, cfg.y + D.y); f('uEscala', cfg.escala * D.escala); f('uIncl', cfg.inclina); f('uMouse', ...D.mouse);
      f('uCapaInt', cfg.capaInt); f('uRayos', cfg.rayos); f('uGlitch', cfg.glitch); f('uBarrido', cfg.barrido); f('uKern', D.kern); for (const k of [...DE_IMAGEN, ...ANIMA]) f('u' + k[0].toUpperCase() + k.slice(1), cfg[k]); cfg.c.forEach((c, i) => f('uC' + i, ...rgb(c))); f('uAtras', ...rgb(cfg.atras)); if (u.uCapa) gl.uniform1i(u.uCapa, CAPAS.indexOf(cfg.capa));
      if (u.uTexto) { gl.uniform1i(u.uTexto, 3); f('uTextoTam', ...this.txTam); } if (u.uHora) { const d = new Date(), h = d.getHours(), m = d.getMinutes(); gl.uniform4i(u.uHora, h / 10 | 0, h % 10, m / 10 | 0, m % 10); } }); }
  // Sin nada compilado todavia no se dibuja, pero tampoco se espera: se reintenta en un rato y la pagina sigue respondiendo.
  dibujar() { if (this.cpu) return this.cpu.dibujar(); if (!this._pronto() || (!this.o.ancho && this._enCola())) { if (!this.activo && !this.tPron) this.tPron = setTimeout(() => { this.tPron = 0; this.muerto || this.dibujar(); }, 40); return; }
    try { this._cuadro(); } catch (e) { if (this.o.ancho || !/^shader/.test(e.message)) throw e; return this.aCPU(e.message.slice(0, 300)); } this.primero(); }
  _cuadro() { const gl = this.gl, T = this.tex, mez = this.previa && this.mz < 1; this._atlas(); this._escena(this.cfg, T[0][1]); let cel = T[0][0];
    if (mez) { this._escena(this.previa, T[1][1]); this._tx(3, null); this._tx(0, T[1][0]); this._tx(1, T[0][0]); for (const n of [0, 1]) { gl.activeTexture(gl.TEXTURE0 + n); gl.generateMipmap(gl.TEXTURE_2D); } this._pase(this.pM, T[2][1], this.gx, this.gy, (u, q) => { q.uniform1i(u.uA, 0); q.uniform1i(u.uB, 1); q.uniform1f(u.uM, this.mz); q.uniform1f(u.uT, this.t); }); cel = T[2][0]; }
    if (this.masc) this._mascotas(cel === T[0][0] ? T[0][1] : T[2][1]);
    this._tx(1, null); this._tx(0, cel); gl.generateMipmap(gl.TEXTURE_2D); this._pase(this.pH, T[3][1], this.gx, this.gy, (u, q) => { q.uniform1i(u.uCel, 0); q.uniform2f(u.uGrilla, this.gx, this.gy); });
    this._tx(1, this.atlas); this._tx(2, T[3][0]); const D = this.din, c = this.cfg, k = mez ? this.mz : 1, a = this.previa || c, li = (p, q) => p + (q - p) * k, fa = rgb(a.fondo), fb = rgb(c.fondo), gol = c.rayos * Math.exp(-(this.t % 4.6) * 6);
    this._pase(this.pF, null, this.W, this.H, (u, q) => { q.uniform1i(u.uCel, 0); q.uniform1i(u.uAtlas, 1); q.uniform1i(u.uHalo, 2); q.uniform2f(u.uRes, this.W, this.H); q.uniform2f(u.uCelda, this.cw, this.ch); q.uniform2f(u.uGrilla, this.gx, this.gy); q.uniform2f(u.uFoco, D.foco[0] * this.W, (1 - D.foco[1]) * this.H);
      q.uniform1f(u.uT, this.t); q.uniform1f(u.uN, this.N); q.uniform1f(u.uZoom, D.zoom); q.uniform1f(u.uBrillo, li(a.brillo, c.brillo) * D.brillo); q.uniform1f(u.uAb, c.glitch * .35 + gol * 1.6); q.uniform3f(u.uFondo, ...fb.map((v, i) => li(fa[i], v))); }); this.cuadros++; }
  // Mascotas: las opciones de MASC mas { pantallas: [[x, y, ancho, alto, piso]], claves: id de cada una, yo: indice de la de este lienzo }.
  mascota(o) { const ids = o && Array.isArray(o.ids) && MAS ? o.ids.map(String).filter(i => Object.hasOwn(MAS, i)) : [], c = { ...MASC, ...o }, fuera = Array.isArray(c.fuera) ? c.fuera : [], yo = o && Array.isArray(o.pantallas) && o.pantallas[o.yo], p = yo ? o.pantallas.filter((_, i) => !fuera.includes((o.claves || [])[i])) : [];
    if (!ids.length || !p.includes(yo)) { this.masc = null; return; } const num = (k, a, b) => Math.min(b, Math.max(a, +c[k] || 0));
    this.masc = { ids: ids.map(i => '@' + i), cant: Math.round(num('cant', 1, 8)), vuelta: CAM.vuelta(p, ZONAS[c.zona]), yo, tam: p.reduce((s, x) => s + Math.min(x[3], x[2] / 1.25), 0) / p.length * .078 * num('tam', 30, 300) / 100 * (o.aumento || 1), vel: num('vel', 10, 400) / 100, ela: num('estela', 0, 200) / 100, bri: num('brillo', 30, 200) / 100, colores: c.colores, cada: c.cada | 0 }; this.masc.ids.forEach(i => this.programa(i)); }
  // Cada una como { id, u: uniformes, caja: [x0, y0, x1, y1] en celdas }. Solo se pinta esa caja: en la pantalla donde no esta no cuesta nada.
  lasMascotas() { const M = this.masc, e = this.W / M.yo[2], cx = M.yo[0] + M.yo[2] / 2, cy = M.yo[1] + M.yo[3] / 2, seg = (performance.timeOrigin + performance.now()) / 1000 % 864000, l = [], aho = presencia(seg, M.cada); if (aho < .06) return l; for (let i = 0; i < M.cant; i++) { const id = M.ids[i % M.ids.length], m = MAS[id.slice(1)], tam = M.tam * (m.tam || 1) * TAMS[i] * aho, d = CAM.donde(m, M.vuelta, seg * M.vel, i, tam), p = d.pts; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let j = 0; j < p.length; j += 2) { p[j] = (p[j] - cx) / tam; p[j + 1] = (cy - p[j + 1]) / tam; x0 = Math.min(x0, p[j]); x1 = Math.max(x1, p[j]); y0 = Math.min(y0, p[j + 1]); y1 = Math.max(y1, p[j + 1]); }
      const T = tam * e, cel = (v, t, c) => Math.floor((v * T + t / 2) / c), a = Math.max(0, cel(x0 - 2, this.W, this.cw)), b = Math.max(0, cel(y0 - 2, this.H, this.ch)), c = Math.min(this.gx, cel(x1 + 2, this.W, this.cw) + 1), f = Math.min(this.gy, cel(y1 + 2.2, this.H, this.ch) + 1); if (c <= a || f <= b) continue;
      const u = { uRes: [this.W, this.H], uCelda: [this.cw, this.ch], uT: [(seg + i * 3.3) % 3220], uTam: [T], uV: [i], uEst: d.est, uCiclo: [0], uEla: [M.ela], uBri: [M.bri], uP: p }; (Array.isArray(M.colores) && M.colores.length === 4 ? M.colores : M.colores === 'fondo' ? this.cfg.c : m.c).forEach((h, j) => { u['uC' + j] = rgb(h); }); l.push({ id, u, caja: [a, b, c, f] }); } return l; }
  _mascotas(destino) { this._tx(1, null); this._tx(0, null); for (const x of this.lasMascotas()) { if (!this.listo(x.id)) continue; const P = this.programa(x.id), gl = this.gl, u = this._u(P), [a, b, c, d] = x.caja; gl.useProgram(P.p); for (const k in x.u) if (u[k]) { const v = x.u[k]; k === 'uP' ? gl.uniform2fv(u.uP, v) : gl['uniform' + v.length + 'fv'](u[k], v); } gl.bindFramebuffer(gl.FRAMEBUFFER, destino); gl.viewport(a, b, c - a, d - b); gl.drawArrays(gl.TRIANGLES, 0, 3); } }
  _bucle(a) { this.raf = requestAnimationFrame(this._bucle); this._ritmo(a); const dt = a - this.ult; if (dt < 1000 / (this.nivel > 1 ? Math.min(30, this.o.fps) : this.o.fps) - 1.5) return; this.ult = a; this.paso(Math.min(dt, 100) / 1000); }
  // Si el equipo no llega a unos 26 cuadros por segundo (30 no cuenta: es el tope que ponen algunos navegadores con bateria) de forma sostenida, baja la resolucion; al segundo escalon, tambien los cuadros. No vuelve a subir: ir y venir se nota mas.
  _ritmo(a) { const d = a - this.antes; this.antes = a; if (this.cpu || this.o.ancho || this.o.fija || this.nivel > 1 || !(d < 250) || !this.visto) return; this.sR = (this.sR || 0) + d; this.nR = (this.nR || 0) + 1; if (this.nR < 45) return; const p = this.sR / this.nR; this.sR = this.nR = 0; if (p > 38) { if (++this.malos > 1) { this.malos = 0; this.nivel++; this.medir(); } } else this.malos = 0; }
  paso(s) { const D = this.din, TAU = Math.PI * 2; this.t = (this.t + s * this.cfg.vel * D.vel) % 3220; this.tg = (this.tg + s * .7 * (D.giro ?? this.cfg.giro) * D.vel + TAU) % TAU; if (this.mz < 1) this.mz = Math.min(1, this.mz + s / this.dur); this.alPaso && this.alPaso(s); this.dibujar(); }
  andar() { if (this.activo) return; this.activo = true; this.antes = NaN; this.malos = 0; this.ult = performance.now(); this.raf = requestAnimationFrame(this._bucle); }
  parar() { this.activo = false; cancelAnimationFrame(this.raf); }
  // Cambia de fondo; con dur > 0 los caracteres se disuelven de uno a otro.
  poner(cfg, dur = 0) { cfg = normalizar(cfg); if (dur > 0) { this.previa = this.mz < 1 && this.mz < .5 && this.previa ? this.previa : this.cfg; this.mz = 0; this.dur = dur; } else { this.previa = null; this.mz = 1; } this.cfg = cfg; if (this.o.guarda && this.gl && this.progs[cfg.escena]) { const P = this.progs[cfg.escena]; delete this.progs[cfg.escena]; this.progs[cfg.escena] = P; } this.programa(cfg.escena); this._olvida(); this.medir(); if (!this.activo && dur === 0) this.dibujar(); }
  destruir() { this.parar(); this.muerto = true; if (this.cpu) this.cpu.cerrar(); else this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
// Imagen fija a la resolucion que se pida.
function foto(cfg, ancho, alto, t = 27.9, tg = .35, tipo = 'image/png') { const c = document.createElement('canvas'), m = new Motor(c, cfg, { ancho, alto, t, tg, conservar: true }); if (m.cpu) return new Promise(r => { m.cpu.espera = r; m.dibujar(); }).then(() => new Promise(r => m.cv.toBlob(b => { m.destruir(); r(b); }, tipo, .9))); m.dibujar(); return new Promise(r => c.toBlob(b => { m.destruir(); r(b); }, tipo, .9)); }
const K3RN = g.K3RN = { ESCENAS: ESC, MASCOTAS: MAS, MASC, TAMS, girar, DE_IMAGEN, ANIMA, CAPAS, LETRAS, BASE, RANGO, normalizar, codificar, decodificar, Motor, foto, leerImagen, fuente, PASES: { VERT, HALO, FINAL, MEZCLA }, sinPlaca: false };
// ?motor=cpu fuerza el respaldo: sirve para probarlo y para quien tenga problemas con su placa.
try { K3RN.sinPlaca = /[?&]motor=cpu\b/.test(location.search) && typeof document !== 'undefined'; } catch { }
})(typeof window === 'undefined' ? self : window);
