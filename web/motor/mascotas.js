// Mascotas: bichos que andan por encima de cualquier fondo y cruzan de una pantalla a otra.
// El recorrido sale solo del reloj, sin guardar estado: cada pantalla (y en Mac cada pagina, que es un proceso aparte) calcula por su
// cuenta el mismo punto, asi la mascota que sale por un borde es la misma que entra por el de al lado. Motor.cs repite estas cuentas.
// Cada una define bicho(q): color y tinta en q, medido en cuerpos desde el centro de la pantalla. Tinta < 0 borra lo de atras (el borde
// que la separa del fondo) y 0 es nada. estela(L,w) es lo que deja: L cuerpos hacia atras por el camino, w al costado.
(function (g) {
const P = (nombre, c, glsl, o = {}) => ({ nombre, c: c.split(' ').map(x => '#' + x), glsl, camina: false, ...o });
g.K3RN_MASCOTAS = {
medusa: P('Medusa', 'fff2ff ff9ee8 9a7bff 3f8fff', `
vec4 bicho(vec2 q){ vec2 h=rumbo(),r=q-uP[0],p=vec2(dot(r,vec2(h.y,-h.x)),dot(r,h)); float s=sin(uT*2.3),R=.86+.13*s,H=.92-.11*s,bo=-.10+.05*sin(p.x*15.); float d=length(p/vec2(R,H));
  if(p.y>bo&&d<1.){ float ve=pow(abs(cos(p.x/R*7./(.4+sqrt(max(0.,1.-p.y*p.y/H/H))))),5.); float l=.30+.62*smoothstep(.62,1.,d)+.30*ve*(1.-d)+.55*exp(-dot(p-vec2(0.,.30),p-vec2(0.,.30))*9.); return vec4(tono(.05+.75*(1.-d)+.10*s)*(.45+.75*l),clamp(l,.2,1.)); }
  float w,L=camino(q,w); if(L>.05&&L<4.2){ float m=0.; for(int j=-2;j<3;j++){ float f=float(j),lar=j==0?2.5:abs(f)<1.5?4.1:3.2; if(L>lar)continue; float c=f*.33*R*exp(-L*.22)+.15*sin(L*2.3-uT*3.1+f*1.6)*min(L,1.3),an=(j==0?.13:.055)*(1.-L/lar*.7); m=max(m,smoothstep(an+.05,an*.4,abs(w-c))*(1.-L/lar*.8)); } if(m>.12)return vec4(tono(.35+.15*L)*(.35+.8*m),m); }
  return p.y>bo&&d<1.14?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ float a=exp(-L*.36)*exp(-w*w*1.4)*(.40+.35*sin(L*3.-uT*2.)); return vec4(tono(.45+.10*L),a*.55); }`),

dragon: P('Dragón', 'fff6a8 ffb12e ff4a2b a31346', `
vec4 bicho(vec2 q){ vec2 h=rumbo(),r=q-uP[0]; vec2 p=vec2(dot(r,h),dot(r,vec2(-h.y,h.x))); float ap=abs(p.y);
  // Cabeza: craneo, hocico, cuernos y bigotes
  float ca=min(length((p-vec2(.02,0.))/vec2(1.12,1.))-.40,length((p-vec2(.52,0.))/vec2(1.5,1.))-.21); float cu=seg(vec2(p.x,ap),vec2(-.12,.24),vec2(-.72,.52))-.055*(1.+p.x*.6); float bi=abs(ap-(.16+.20*sin((p.x-.6)*2.6-uT*2.6)*max(0.,p.x-.55)+.55*max(0.,p.x-.62)))-.028; if(p.x<.60||p.x>1.35)bi=9.;
  if(ca<0.||cu<0.||bi<0.){ float oj=length(vec2(p.x-.20,ap-.21)); if(oj<.095)return vec4(oj<.05?vec3(.05):vec3(1.),oj<.05?.05:1.); float na=length(vec2(p.x-.80,ap-.08)); if(na<.05)return vec4(tono(1.),.3); return ca<0.?vec4(tono(.18+.35*ap)*1.05,.78+.2*smoothstep(-.3,0.,ca)):vec4(tono(.02),.85); }
  float w,L=camino(q,w); w-=.11*sin(L*2.0-uT*3.4)*smoothstep(.2,1.6,L); float R=.36*smoothstep(-.4,.5,L)*pow(max(0.,1.-L/5.7),.62); float aw=abs(w);
  if(L>.0&&L<5.65){ if(aw<R){ float e=.5+.5*sin(L*17.-aw/R*2.6),lu=sqrt(max(0.,1.-aw*aw/R/R)); return vec4(tono(.22+.12*L+.18*(1.-e))*(.40+.70*lu),clamp(.30+.35*lu+.35*e,0.,1.)); }
    float cr=R+.17*(1.-L/5.7)*(1.-abs(fract(L*3.1)-.5)*2.); if(w>0.&&aw<cr)return vec4(tono(.03),.7);
    // Patas y punta de la cola
    for(int i=0;i<2;i++){ float c=i==0?1.15:3.1,a=.34*sin(uT*3.4+float(i)*3.); float d=seg(vec2(L-c,aw),vec2(0.,R*.6),vec2(a*sign(w),R+.30))-.07; if(d<0.)return vec4(tono(.30),.75); }
    if(L>4.9){ float f=(L-4.9)/.75; if(aw<.24*sin(f*3.1)*(.75+.25*sin(w*40.)))return vec4(tono(.05+.3*f),.85); }
    if(aw<R+.13&&aw>=R)return vec4(0.,0.,0.,-1.); }
  return ca<.10?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(tono(.1+.12*L),.17*exp(-w*w*2.2)*exp(-L*.12)); }`),

koi: P('Koi', 'ffffff ffe9dc ff7a33 e03a1c', `
vec4 bicho(vec2 q){ float w,L=camino(q,w); vec2 h=rumbo(),r=q-uP[0]; float a=dot(r,h); if(a>0.&&L<.12){ L=-a; w=dot(r,vec2(-h.y,h.x)); } w-=.17*sin(L*2.1-uT*4.2)*smoothstep(.0,2.4,L); float aw=abs(w),x=(L+.55)/2.75;
  float R=x>0.&&x<1.?.47*pow(sin(3.1416*pow(x,.62)),.85)+.02:0.; float man=smoothstep(.46,.56,ruido(vec2(L*1.6+4.7*uV,w*1.7+uV*3.)));
  if(aw<R){ if(length(vec2(L+.27,aw-.21))<.055)return vec4(vec3(.03),.03); float lu=sqrt(max(0.,1.-aw*aw/R/R)),es=.5+.5*sin(L*20.)*sin(w*22.); vec3 c=mix(uC0,mix(uC2,uC3,aw/R),man); return vec4(c*(.50+.55*lu),clamp(.45+.35*lu+.20*es-(aw<.04&&L>.1?-.2:0.),0.,1.)); }
  // Aletas de seda: pecho, vientre y cola
  float f=0.; for(int i=0;i<2;i++){ float c=i==0?.18:1.15,t=i==0?.72:.42; vec2 z=vec2(L-c,aw-R*.72); float an=atan(z.x,z.y)-.55-.25*sin(uT*3.2+float(i)*2.),d=length(z)/t; if(z.y>0.&&abs(an)<.62&&d<1.)f=max(f,(1.-d*.6)*(.55+.45*sin(an*24.))); }
  if(L>1.95&&L<3.3){ float t=(L-1.95)/1.35,e=.09+.62*t*t+.10*t; if(aw<e&&aw>e*.16*step(.35,t))f=max(f,(1.-t*.65)*(.60+.40*sin(w/e*17.))); }
  if(f>.05)return vec4(mix(uC1,uC2,.35+.4*man)*(.35+.65*f),clamp(f*.85,.1,1.)); return aw<R+.10&&R>.05?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ float on=pow(.5+.5*sin(L*5.2-uT*2.6-abs(w)*4.5),3.); return vec4(mix(uC0,vec3(.45,.75,1.),.75),on*.45*exp(-L*.28)*smoothstep(.55+.24*L,.2,abs(w))*smoothstep(1.8,3.,L)); }`),

mariposa: P('Mariposa', 'fff4b8 ffb347 ff5fa2 7a5cff', `
vec4 bicho(vec2 q){ vec2 h=normalize(rumbo()+vec2(0.,.75)),r=q-uP[0]-vec2(0.,.20*sin(uT*5.3)); vec2 p=vec2(dot(r,vec2(h.y,-h.x)),dot(r,h)); float al=.22+.78*abs(cos(uT*5.3)),x=abs(p.x)/al; 
  if(abs(p.x)<.065&&abs(p.y)<.46)return vec4(uC0*.95,.9); float an=min(seg(vec2(abs(p.x),p.y),vec2(.03,.42),vec2(.22,.80)),length(vec2(abs(p.x)-.23,p.y-.82))-.03)-.018; if(an<0.)return vec4(uC0,.8);
  vec2 s=vec2(x,p.y)-vec2(.52,.33),i=vec2(x,p.y)-vec2(.42,-.38); s*=rot(.55); i*=rot(-.5); float A=length(s/vec2(.60,.40)),B=length(i/vec2(.44,.36)),d=min(A,B);
  if(d<1.&&x>.04){ float ve=.5+.5*sin(atan(p.y+.02,x)*22.),bo=smoothstep(.74,.86,d),lu=step(.90,d)*0.+smoothstep(.10,.06,abs(length(A<B?s-vec2(.20,.05):i)-.13)); vec3 c=mix(tono(.15+.75*d),uC3*.85,bo); c=mix(c,uC0,max(lu*.8,bo*step(.55,ve)*step(.86,d)*.0)); return vec4(c*(.62+.45*al),clamp(.42+.28*ve+.30*bo+.3*lu,0.,1.)); }
  return d<1.16&&x>.04?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ float n=.17*sin(L*3.4-uT*.8); return vec4(tono(.2+.13*L),.42*exp(-L*.33)*exp(-pow((w-n)*2.6,2.))*smoothstep(.2,.9,L)); }`, { tam: .82 }),

fantasma: P('Fantasmita', 'ffffff e4dcff b39dff 6a52c8', `
vec4 bicho(vec2 q){ vec2 p=q-uP[0]-vec2(0.,.12*sin(uT*2.)); p.x+=-.16*uEst.x*smoothstep(.5,-1.1,p.y); float an=.72+.05*smoothstep(0.,-.8,p.y),pi=-.86+.13*sin(p.x*8.5+uT*4.),d=p.y>.18?length((p-vec2(0.,.18))/vec2(.72,.80))-1.:max(abs(p.x)/an-1.,(pi-p.y)*1.5);
  float br=length((vec2(abs(p.x),p.y)-vec2(.80,-.10-.10*sin(uT*3.+sign(p.x))))/vec2(.20,.15))-1.; if(d<0.||br<0.){ vec2 o=p-vec2(.12*uEst.x,.22+.05*uEst.y); float pes=fract(uT*.23)<.03?.25:1.; vec2 e=vec2(abs(o.x)-.26,o.y); if(length(e/vec2(.105,.175*pes))<1.)return vec4(length(e-vec2(.03,.07))<.045?vec3(1.):vec3(.0),length(e-vec2(.03,.07))<.045?1.:0.001); if(length((o-vec2(0.,-.27))/vec2(.085,.07+.035*sin(uT*1.7)))<1.)return vec4(uC3*.4,.12);
    if(length((vec2(abs(o.x),o.y)-vec2(.45,-.17))/vec2(.12,.06))<1.)return vec4(1.,.55,.72,.7); float l=.62+.30*smoothstep(-.9,.9,p.y+p.x*-.4); return vec4(mix(uC2,uC0,l),clamp(l+.12*smoothstep(-.25,0.,d),0.,1.)); }
  return d<.17?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(tono(.4+.12*L),.40*exp(-L*.5)*exp(-w*w*2.6)*(.6+.4*sin(L*5.-uT*4.))); }`),

gatito: P('Gatito', 'ffd9a0 ff9d4d d9662b fff3e0', `
vec4 bicho(vec2 q){ float di=uEst.x<0.?-1.:1.,an=uEst.y,ai=uEst.z,fa=uT*8.; vec2 p=(q-uP[0])*vec2(di,1.); p.y-=.05*abs(sin(fa))*an; float se=(1.-an)*(1.-ai); vec2 b=p-vec2(-.05-.02*se,.62-.04*se),c=p-vec2(.62-.16*se,1.02+.12*se+.03*sin(uT*2.)); 
  float d=smin(length(b/vec2(1.45,1.))-.36-.05*se,length(c/vec2(1.12,1.))-.33,.16); vec2 o=vec2(abs(c.x)-.20,c.y-.30); float or=max(abs(o.x)+.62*o.y-.15,-o.y-.14); d=min(d,or);
  // Cola: un arco que se menea
  vec2 a=vec2(-.52,.62); for(int i=0;i<5;i++){ float f=float(i),g=2.55-f*.32+.32*sin(uT*2.2-f*.7)-.4*ai; vec2 n=a+.21*vec2(cos(g),sin(g)); d=min(d,seg(p,a,n)-.078); a=n; }
  float pa=9.; for(int i=0;i<4;i++){ float f=float(i),x=(i<2?-.40:.30)+mod(f,2.)*.17,s=fa+(i==0||i==3?0.:3.14),dx=.17*sin(s)*an+(i<2?-.22:.24)*ai,up=.12*max(0.,cos(s))*an+.10*ai; pa=min(pa,seg(p,vec2(x,.42),vec2(x+dx,.07+up))-.085); } d=min(d,pa);
  if(d<0.){ vec2 e=vec2(abs(c.x-.07)-.15,c.y-.03); bool pes=fract(uT*.21)<.03||se>.5&&sin(uT*.4)>.6; if(length(e/vec2(.055,pes?.018:.085))<1.)return vec4(vec3(.02),.001); if(length((c-vec2(.07,-.08))/vec2(.055,.035))<1.)return vec4(1.,.45,.55,1.);
    float ho=length((c-vec2(.07,-.12))/vec2(.17,.11)); if(ho<1.)return vec4(uC3,.95); if(abs(c.y+.12-.05*abs(c.x))<.018&&abs(c.x-.07)<.45&&abs(c.x-.07)>.2)return vec4(uC3,.6); float ra=step(.45,sin(p.x*17.+sin(p.y*5.)))*step(.62,p.y)*step(length(c),9.)*step(.36,length(c)); bool bl=pa<0.&&p.y<.16||length((b-vec2(.14,-.24))/vec2(.42,.13))<1.; float l=.62+.32*smoothstep(.1,1.3,p.y); return vec4((bl?uC3:mix(mix(uC1,uC0,l*.55),uC2,ra))*(.55+.5*l),clamp(l+.10,0.,1.)); }
  return d<.13&&p.y>-.02?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(0.); }`, { camina: true, tam: .95 }),

bit: P('Claudito', 'e8926f d97757 c4613f ffd9b8', `
vec4 bicho(vec2 q){ float di=uEst.x<0.?-1.:1.,an=uEst.y,ai=uEst.z,qu=(1.-an)*(1.-ai); vec2 p=(q-uP[0])*vec2(di,1.); p.y-=.10*abs(sin(uT*9.))*an; float re=.03*sin(uT*2.6)*qu; vec2 c=vec2(p.x/(1.+re*.6),(p.y-.02)/(1.-re));
  float d=caja2(c-vec2(0.,.80),vec2(.72,.46)); d=min(d,caja2(vec2(abs(c.x)-.82,c.y-.72-.26*ai-.06*sin(uT*9.)*an),vec2(.16,.12))); for(int i=0;i<4;i++){ float f=float(i),x=f<1.5?-.58+f*.30:.28+(f-2.)*.30,l=max(0.,sin(uT*9.+f*2.4))*.16*an+.06*ai*sin(f*2.+uT*14.); d=min(d,caja2(c-vec2(x,.22+l),vec2(.085,.22))); }
  if(d<0.){ bool pes=fract(uT*.26)<.035||fract(uT*.26+.055)<.02; vec2 e=vec2(abs(c.x-.05-.07*sin(floor(uT*.8)*2.1)*qu-.05*(1.-qu))-.33,c.y-.92); if(abs(e.x)<.09&&abs(e.y)<(pes?.03:.17))return vec4(vec3(.02),.001); return vec4(mix(uC1,uC0,smoothstep(.2,1.2,c.y))*1.08,1.); }
  if(qu>.5){ vec2 z=p-vec2(0.,1.72+.06*sin(uT*3.)); float r=length(z),a=atan(z.y,z.x)+uT*1.4; if(r<.27*(.40+.60*pow(abs(cos(a*3.)),2.5)))return vec4(uC3,.9); }
  return d<.13&&p.y>-.02?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(mix(uC3,uC1,min(1.,L*.3)),.20*exp(-L*.45)*smoothstep(1.3,.2,abs(w-.55))*smoothstep(.6,1.4,L)); }`, { camina: true, tam: .8 }),
};

// ---------------------------------------------------------------- Recorrido
const NP = 24, SEP = .25, az = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// pantallas: [x, y, ancho, alto, piso] con la y para abajo. Devuelve la vuelta que las visita a todas pasando solo por bordes que se tocan:
// en linea recta entre dos monitores de distinto alto la mascota se perdia por el hueco que no es de ninguno.
function vuelta(ps) { const v = [], fue = new Set(), toca = (a, b) => { const x0 = Math.max(a[0], b[0]), x1 = Math.min(a[0] + a[2], b[0] + b[2]), y0 = Math.max(a[1], b[1]), y1 = Math.min(a[1] + a[3], b[1] + b[3]); return (Math.abs(x1 - x0) < 3 && y1 - y0 > 80) || (Math.abs(y1 - y0) < 3 && x1 - x0 > 80) ? [(x0 + x1) / 2, (y0 + y1) / 2] : null; };
  const ir = i => { fue.add(i); for (let n = 0; n < 3; n++) v.push({ s: ps[i] }); ps.forEach((q, j) => { if (fue.has(j)) return; const b = toca(ps[i], q); if (!b) return; v.push({ b }, { b }); ir(j); v.push({ b }, { b }, { s: ps[i] }, { s: ps[i] }); }); };
  ps.forEach((_, i) => { if (!fue.has(i)) ir(i); }); return v; }
// Las paradas para nadar giran por la pantalla como dos pendulos de distinto ritmo: al azar, a veces quedaba una detras de la otra y la
// mascota se doblaba en el lugar.
function parada(v, k, n, piso) { const p = v[((k % v.length) + v.length) % v.length]; if (p.b) return p.b; const s = p.s, a = az(k * 1.31 + n * 57), b = az(k * 2.17 + n * 91 + 5); return piso ? [s[0] + s[2] * (.10 + .80 * a), s[4]] : [s[0] + s[2] * (.5 + .49 * Math.cos(k * .83 + n * 2.1) + .05 * (a - .5)), s[1] + s[3] * (.5 + .47 * Math.sin(k * 1.27 + n * 1.3) + .06 * (b - .5))]; }
// Nada: curva B cubica entre paradas, sin quiebres ni frenadas.
const DN = 3.7; function nada(v, t, n) { const c = t / DN, k = Math.floor(c), f = c - k, w = [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6]; let x = 0, y = 0; for (let i = 0; i < 4; i++) { const p = parada(v, k + i, n); x += p[0] * w[i]; y += p[1] * w[i]; } return [x, y]; }
// Camina por el piso de cada pantalla; para pasar a otra, salta.
const DC = 8; function camina(v, t, n, tam) { const c = t / DC, k = Math.floor(c), f = c - k, a = parada(v, k, n, 1), b = parada(v, k + 1, n, 1), di = b[0] < a[0] ? -1 : 1, otra = v[((k % v.length) + v.length) % v.length].s !== v[(((k + 1) % v.length) + v.length) % v.length].s;
  if (!otra) { const u = Math.min(1, Math.max(0, (f - .25) / .72)), an = u > 0 && u < 1 ? 1 : 0; return [a[0] + (b[0] - a[0]) * u, a[1], di, an, 0]; }
  const u = Math.min(1, Math.max(0, (f - .30) / .28)), alto = Math.max(tam * 2.5, Math.abs(b[0] - a[0]) * .16); return [a[0] + (b[0] - a[0]) * suave(u) * .35 + (b[0] - a[0]) * u * .65, a[1] + (b[1] - a[1]) * u - alto * 4 * u * (1 - u), di, 0, u > 0 && u < 1 ? 1 : 0]; }
// Donde esta la numero n en el segundo t: 24 puntos del camino hacia atras (en pixeles) y su estado.
function donde(m, vu, t, n, tam) { const pts = new Float32Array(NP * 2); t += 5000 + n * 1371.7; if (m.camina) { const v = vu.filter(p => p.s), e = camina(v, t, n, tam); for (let i = 0; i < NP; i++) { const p = i ? camina(v, t - i * .09, n, tam) : e; pts[i * 2] = p[0]; pts[i * 2 + 1] = p[1]; } return { pts, est: [e[2], e[3], e[4]] }; }
  // Los puntos van a distancia pareja, no a tiempo parejo: si no, el cuerpo del dragon se estiraba al acelerar.
  let a = nada(vu, t, n), q = 1, falta = tam * SEP; pts[0] = a[0]; pts[1] = a[1]; for (let s = 1; s < 700 && q < NP; s++) { const b = nada(vu, t - s * .05, n); let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); while (d >= falta && q < NP) { const f = falta / d; a = [a[0] + dx * f, a[1] + dy * f]; pts[q * 2] = a[0]; pts[q * 2 + 1] = a[1]; q++; dx = b[0] - a[0]; dy = b[1] - a[1]; d = Math.hypot(dx, dy); falta = tam * SEP; } falta -= d; a = b; } for (; q < NP; q++) { pts[q * 2] = a[0]; pts[q * 2 + 1] = a[1]; }
  const x = pts[0] - pts[6], y = pts[7] - pts[1], l = Math.hypot(x, y) || 1; return { pts, est: [x / l, y / l, 0] }; }
g.K3RN_CAMINO = { vuelta, donde, NP };
})(typeof window !== 'undefined' ? window : globalThis);
