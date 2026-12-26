// Mascotas: bichos que andan por encima de cualquier fondo y cruzan de una pantalla a otra.
// El recorrido sale solo del reloj, sin guardar estado: cada pantalla (y en Mac cada pagina, que es un proceso aparte) calcula por su
// cuenta el mismo punto, asi la mascota que sale por un borde es la misma que entra por el de al lado. Motor.cs repite estas cuentas.
// Cada una define bicho(q): color y tinta en q, medido en cuerpos desde el centro de la pantalla. Tinta < 0 borra lo de atras (el borde
// que la separa del fondo) y 0 es nada. estela(L,w) es lo que deja: L cuerpos hacia atras por el camino, w al costado.
(function (g) {
const P = (nombre, c, glsl, o = {}) => ({ nombre, c: c.split(' ').map(x => '#' + x), glsl, anda: 'nada', ...o });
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
vec4 estela(float L,float w){ return vec4(0.); }`, { anda: 'camina', tam: .95 }),

bit: P('Claudito', 'e8926f d97757 c4613f ffd9b8', `
vec4 bicho(vec2 q){ float di=uEst.x<0.?-1.:1.,an=uEst.y,ai=uEst.z,qu=(1.-an)*(1.-ai); vec2 p=(q-uP[0])*vec2(di,1.); p.y-=.10*abs(sin(uT*9.))*an; float re=.03*sin(uT*2.6)*qu; vec2 c=vec2(p.x/(1.+re*.6),(p.y-.02)/(1.-re));
  float d=caja2(c-vec2(0.,.80),vec2(.72,.46)); d=min(d,caja2(vec2(abs(c.x)-.82,c.y-.72-.26*ai-.06*sin(uT*9.)*an),vec2(.16,.12))); for(int i=0;i<4;i++){ float f=float(i),x=f<1.5?-.58+f*.30:.28+(f-2.)*.30,l=max(0.,sin(uT*9.+f*2.4))*.16*an+.06*ai*sin(f*2.+uT*14.); d=min(d,caja2(c-vec2(x,.22+l),vec2(.085,.22))); }
  if(d<0.){ bool pes=fract(uT*.26)<.035||fract(uT*.26+.055)<.02; vec2 e=vec2(abs(c.x-.05-.07*sin(floor(uT*.8)*2.1)*qu-.05*(1.-qu))-.33,c.y-.92); if(abs(e.x)<.09&&abs(e.y)<(pes?.03:.17))return vec4(vec3(.02),.001); return vec4(mix(uC1,uC0,smoothstep(.2,1.2,c.y))*1.08,1.); }
  if(qu>.5){ vec2 z=p-vec2(0.,1.72+.06*sin(uT*3.)); float r=length(z),a=atan(z.y,z.x)+uT*1.4; if(r<.27*(.40+.60*pow(abs(cos(a*3.)),2.5)))return vec4(uC3,.9); }
  return d<.13&&p.y>-.02?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(mix(uC3,uC1,min(1.,L*.3)),.20*exp(-L*.45)*smoothstep(1.3,.2,abs(w-.55))*smoothstep(.6,1.4,L)); }`, { anda: 'camina', tam: .8 }),
trepamuros: P('Trepamuros', 'ffffff ff3b4e b3122e 3d4470', `
// Cuelga de uP[1] (donde se pego la telaraña). uEst: hacia donde va, angulo del cuerpo, 1 si tiene telaraña en la mano.
vec4 bicho(vec2 q){ float di=uEst.x<0.?-1.:1.,a=uEst.y; vec2 up=vec2(-sin(a),cos(a)),de=vec2(cos(a),sin(a)),r=q-uP[0],p=vec2(dot(r,de)*di,dot(r,up)); vec2 ma=uP[0]+up*1.02; float pi=.10*sin(uT*2.6);
  vec2 c=p-vec2(.25,.56); float ca=length(c/vec2(.94,1.06))-.27; if(ca<0.){ vec2 o=c-vec2(.05,.0); o.x=abs(o.x)-.115; o*=rot(-.45); float oj=length(o/vec2(.095,.135)); return oj<1.?vec4(uC0*1.15,1.):oj<1.45?vec4(vec3(.02),.001):vec4(uC1*(.75+.5*smoothstep(-.3,.3,c.y)),.86); }
  float br=min(seg(p,vec2(.02,.28),vec2(0.,1.02))-.085,min(seg(p,vec2(.10,.24),vec2(.46,.08+pi)),seg(p,vec2(.46,.08+pi),vec2(.72,.34+pi)))-.075); float to=seg(p,vec2(.06,.22),vec2(-.05,-.22))-mix(.17,.23,smoothstep(-.2,.3,p.y));
  vec2 r1=vec2(.34,-.44+pi),t1=vec2(.06,-.86+pi),r2=vec2(-.16,-.66),t2=vec2(-.46,-1.02-pi); float m1=min(seg(p,vec2(0.,-.24),r1),seg(p,r1,t1))-.10,m2=min(seg(p,vec2(-.08,-.24),r2),seg(p,r2,t2))-.10; float pie=min(length(p-t1)-.17,length(p-t2)-.17),d=min(min(br,to),min(m1,m2));
  if(min(d,pie)<0.){ if(pie<0.||br<0.)return vec4(uC1*(br<0.?.95:.8),.82); if(to<0.)return vec4(abs(p.x-.02)<.15&&p.y>-.14?uC1*.9:uC3*1.05,p.y<-.15&&p.y>-.21?.2:.78); return vec4(uC3*1.15,.7); }
  if(uEst.z>.5&&seg(q,ma,uP[1])<.030)return vec4(uC0*.85,.42); return min(min(d,pie),ca)<.12?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(0.); }`, { anda: 'balancea', tam: .95 }),

arana: P('Arañita', 'ffffff d9b8ff 8a5cf0 45308c', `
vec4 bicho(vec2 q){ vec2 p=q-uP[0]; float mu=.5+.5*uEst.z,d=length((p-vec2(0.,.10))/vec2(.54,.50))-1.; float pa=9.; for(int i=0;i<4;i++){ float f=float(i),s=sin(uT*(2.+5.*uEst.z)+f*1.7+(p.x<0.?1.6:0.))*.07*(.4+mu); vec2 a=vec2(.36,.20-.13*f),b=vec2(.82+.05*f*(3.-f),.52-.30*f+s),c=vec2(1.02-.10*abs(f-1.),.10-.36*f+s*2.); vec2 z=vec2(abs(p.x),p.y); pa=min(pa,min(seg(z,a,b),seg(z,b,c))-.045); }
  if(d<0.){ vec2 o=vec2(abs(p.x)-.20,p.y-.12); float pes=fract(uT*.19)<.03?.15:1.; if(length(o/vec2(.155,.185*pes))<1.)return length((o-vec2(-.03+.05*uEst.x*sign(p.x),-.03))/vec2(.075,.10))<1.?vec4(vec3(.02),.001):vec4(uC0,1.); if(abs(p.y+.20+.5*p.x*p.x*-1.)<.025&&abs(p.x)<.13)return vec4(vec3(.02),.001); if(length(vec2(abs(p.x)-.36,p.y+.10)/vec2(.08,.05))<1.)return vec4(1.,.5,.7,.8); float l=.5+.5*p.y/.6; return vec4(mix(uC3,uC1,l*.8+.1)*1.05,.60+.30*l); }
  if(pa<0.)return vec4(uC2*.95,.68); if(p.y>.5&&seg(q,uP[0],uP[1])<.028)return vec4(uC0*.8,.36); return d<.20?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(0.); }`, { anda: 'cuelga', tam: .8 }),

tortuga: P('Tortuga', 'e9ffc2 8fe36b 2fae7a 1b6a5c', `
vec4 bicho(vec2 q){ vec2 h=rumbo(),r=q-uP[0],p=vec2(dot(r,h),dot(r,vec2(-h.y,h.x))),z=vec2(p.x,abs(p.y)); float al=sin(uT*2.1),c=length(p/vec2(.76,.62)); if(c<1.){ vec2 k=p*4.3; float v=cos(k.x*1.9)+cos(k.x*.95+k.y*1.65)+cos(k.x*.95-k.y*1.65),li=smoothstep(-.1,-.9,v),lu=sqrt(1.-c*c); return c>.86?vec4(uC1*.8,.75):vec4(mix(mix(uC3,uC2,lu),uC0,li*.75)*(.75+.45*lu),clamp(.42+.25*lu+.3*li,0.,1.)); }
  vec2 a=vec2(.44,.42),b=vec2(.46+.18*al,.86),t=vec2(.16+.42*al,1.26-.10*abs(al)); float al1=min(seg(z,a,b)-.17,seg(z,b,t)-.11),at=seg(z,vec2(-.55,.36),vec2(-.92-.08*al,.58+.06*al))-.12,ca=length((p-vec2(1.,.04*sin(uT*1.3)))/vec2(1.25,1.))-.23,co=seg(p,vec2(-.7,0.),vec2(-.95,0.))-.05,d=min(min(al1,at),min(ca,co));
  if(d<0.){ if(length(z-vec2(1.10,.15))<.055)return vec4(vec3(.02),.001); float m=smoothstep(.45,.6,ruido(p*7.)); return vec4(mix(uC1,uC2,m*.7),.62+.25*(1.-m)); } return d<.12||c<1.16?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ float b=step(.72,h2(floor(vec2(L*3.-uT*.6,w*4.)))); return vec4(mix(uC0,vec3(.5,.9,1.),.6),b*.55*exp(-L*.4)*smoothstep(.8,.3,abs(w))*smoothstep(1.,1.8,L)); }`),

manta: P('Mantarraya', 'dff6ff 6fc3ff 3569d6 1c2f7a', `
vec4 bicho(vec2 q){ vec2 h=rumbo(),r=q-uP[0],p=vec2(dot(r,h),dot(r,vec2(-h.y,h.x))); float al=cos(uT*1.9),a=abs(p.y)/(1.42*(.86+.14*al)),on=.16*al*a*a; float x=p.x+on,f=.52-.66*a*a,b=-.50+.52*a-.12*sin(a*3.14),d=a<1.?max(x-f,b-x):9.; float cu=seg(vec2(p.x,abs(p.y)),vec2(.44,.17),vec2(.74,.21))-.065;
  if(d<0.||cu<0.){ if(length(vec2(p.x-.36,abs(p.y)-.27))<.05)return vec4(vec3(.02),.001); float ma=smoothstep(.09,.05,abs(length(vec2(x-.02,abs(p.y)-.42))-.17))+step(.80,ruido(p*9.+3.))*step(a,.8),bo=smoothstep(-.10,-.02,d),lu=.5+.5*al*(a-.4); return vec4(mix(mix(uC2,uC1,.25+.5*lu*a+.2*(1.-a)),uC0,clamp(ma*.8+bo*.5,0.,1.)),clamp(.50+.20*lu+.3*ma+.2*bo,0.,1.)); }
  float w,L=camino(q,w); if(L>.4&&L<2.5&&abs(w-.05*sin(L*4.-uT*3.))<.055*(1.15-L*.35))return vec4(uC1*.8,.55); return d<.10?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ float l=exp(-pow((abs(w)-1.05)*5.,2.)); return vec4(uC1,l*.42*exp(-L*.35)*smoothstep(.3,1.,L)); }`, { tam: 1.05 }),

ballena: P('Ballena', 'f2fbff 8fc8ea 4a86c9 234a86', `
vec4 bicho(vec2 q){ vec2 p=lado(q-uP[0],.55); float co=.13*sin(uT*2.),d=(length((p-vec2(.12,0.))/vec2(1.02,.60))-1.)*.6; float t=clamp((-.55-p.x)/.85,0.,1.); float ej=.06+t*t*(.36+co); if(p.x<-.40&&p.x>-1.42)d=min(d,abs(p.y-ej)-mix(.40,.09,sqrt(t))); vec2 co1=vec2(-1.36,.42+co); d=min(d,min(seg(p,co1,co1+vec2(-.34,.24+co*.6)),seg(p,co1,co1+vec2(.10,.40+co*.6)))-.10); float al=seg(p,vec2(.18,-.36),vec2(-.10,-.74-.12*sin(uT*2.+1.)))-.10;
  if(min(d,al)<0.){ if(length(p-vec2(.66,-.04))<.058)return vec4(length(p-vec2(.68,-.01))<.025?vec3(1.):vec3(.02),length(p-vec2(.68,-.01))<.025?1.:.001); float bo=p.y+.20-.16*smoothstep(.3,1.1,p.x); if(al<0.&&d>-.1)return vec4(uC2*.95,.62); if(abs(bo)<.022&&p.x>.45)return vec4(uC3*.5,.05); if(bo<0.&&p.x>-.62){ float s=step(.55,fract(p.y*8.5+p.x*.5)); return vec4(mix(uC1,uC0,.5+.5*s),.62+.32*s); } if(length(vec2(p.x-.50,p.y+.13)/vec2(.09,.045))<1.)return vec4(1.,.6,.7,.7); float l=smoothstep(-.2,.6,p.y); return vec4(mix(uC2,uC1,l*.75)*1.02,.60+.28*l); }
  vec2 z=p-vec2(.26,.60); float e=smoothstep(0.,.08,fract(uT*.14))*smoothstep(.42,.30,fract(uT*.14)); if(e>.05&&z.y>0.){ float ch=z.y<.36*e&&abs(z.x)<.055?0.:abs(length(vec2(abs(z.x)-.24,z.y-.36*e))-.24)-.055; if(ch<=0.&&(z.y>.36*e||abs(z.x)<.06||(abs(z.x)>.24&&z.y>.10)))return vec4(uC0,.5+.4*h2(floor(vec2(z.x*9.,z.y*9.-uT*5.)))); }
  return min(d,al)<.10?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ float b=step(.80,h2(floor(vec2(L*2.6-uT*.5,w*3.6)))); return vec4(uC1,b*.6*exp(-L*.33)*smoothstep(1.,.3,abs(w))*smoothstep(1.4,2.2,L)); }`, { tam: 1.2 }),

ajolote: P('Ajolote', 'fff0f4 ffb8cf ff7ba8 c93f7c', `
vec4 bicho(vec2 q){ vec2 h=rumbo(),r=q-uP[0],p=vec2(dot(r,h),dot(r,vec2(-h.y,h.x))),z=vec2(p.x,abs(p.y)); float ca=(length((p-vec2(.28,0.))/vec2(.50,.47))-1.)*.45; float w,L=camino(q,w); w-=.13*sin(L*2.4-uT*3.6)*smoothstep(.3,1.8,L); float R=.31*pow(max(0.,1.-L/2.9),.55),cu=L>.05&&L<2.85?abs(w)-R:9.,al=L>1.1&&L<2.9?abs(w)-R-.12*sin((L-1.1)*1.74):9.;
  float br=9.,pl=9.; for(int i=0;i<3;i++){ float f=float(i),o=.07*sin(uT*2.4+f*1.3); vec2 a=vec2(.12-.10*f,.40-.03*f),b=vec2(.10-.34*f+o,.86-.07*f); vec2 d=b-a; float t=clamp(dot(z-a,d)/dot(d,d),0.,1.),s=length(z-a-d*t); br=min(br,s-.045); pl=min(pl,s-.13*step(.25,t)*(.55+.45*sin(t*26.))); }
  if(ca<0.){ if(length(z-vec2(.46,.33))<.062)return vec4(vec3(.02),.001); if(abs(length(p-vec2(.50,0.))-.17)<.022&&p.x>.56)return vec4(uC3*.6,.05); if(length((z-vec2(.60,.24))/vec2(.05,.075))<1.)return vec4(uC2,.6); return vec4(mix(uC1,uC0,smoothstep(0.,-.35,ca))*1.02,.86); }
  if(br<0.||pl<0.)return vec4(br<0.?uC2:uC3*1.1,br<0.?.85:.6); if(cu<0.)return vec4(mix(uC0,uC1,clamp(L*.35+abs(w)*1.4,0.,1.)),.80); if(al<0.)return vec4(uC2*.9,.45); for(int i=0;i<2;i++){ float c=i==0?.45:1.35,a=.16*sin(uT*3.6+float(i)*2.5+(w>0.?0.:3.1)); if(seg(vec2(L-c,abs(w)),vec2(0.,R*.7),vec2(a,R+.24))<.065)return vec4(uC1,.7); }
  return min(ca,cu)<.10?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(uC1,.34*exp(-L*.4)*step(.7,h2(floor(vec2(L*3.-uT*.5,w*4.))))*smoothstep(.7,.2,abs(w))*2.); }`),

viborita: P('Viborita', 'eaffb0 9dff57 35d06a 128a5a', `
vec4 bicho(vec2 q){ vec2 h=rumbo(),r=q-uP[0],p=vec2(dot(r,h),dot(r,vec2(-h.y,h.x))),z=vec2(p.x,abs(p.y)); float ca=caja2(p-vec2(.12,0.),vec2(.32,.36)); if(ca<0.){ vec2 o=abs(z-vec2(.22,.19)); if(max(o.x,o.y)<.10)return p.x>.20?vec4(vec3(.02),.001):vec4(vec3(1.),1.); return vec4(uC1,.95); }
  if(fract(uT*.7)<.35&&p.x>.40&&p.x<.86&&abs(z.y-max(0.,p.x-.66)*.7)<.035)return vec4(1.,.25,.35,.9);
  float w,L=camino(q,w); if(L>.22&&L<5.6){ float b=(L-.22)*2.05,f=fract(b),an=.30-.012*floor(b); if(abs(w)<an&&f>.14){ float d=mod(floor(b),2.); return vec4(tono(.28+.055*b)*(d>.5?1.:.78),d>.5?.86:.62); } if(abs(w)<an+.10)return vec4(0.,0.,0.,-1.); } return ca<.12?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(0.); }`),

cohete: P('Cohete', 'ffffff ffd166 ff6b4a 5a7dff', `
vec4 bicho(vec2 q){ vec2 h=rumbo(),r=q-uP[0],p=vec2(dot(r,h),dot(r,vec2(-h.y,h.x))),z=vec2(p.x,abs(p.y)); float cu=max((length((p-vec2(.05,0.))/vec2(1.05,.40))-1.)*.4,-.66-p.x),al=max(max(p.x+.18,-1.-p.x),z.y-.30-.62*(-.18-p.x)*(1.+.3*p.x)),bo=caja2(p-vec2(-.72,0.),vec2(.09,.22));
  if(cu<0.){ float v=length(p-vec2(.36,0.)); if(v<.17)return v<.11?vec4(length(p-vec2(.40,.04))<.035?vec3(1.):vec3(.35,.8,1.),length(p-vec2(.40,.04))<.035?1.:.45):vec4(uC3,.9); if(p.x>.72||abs(p.x+.36)<.06)return vec4(uC2,.88); return vec4(uC0*(.62+.38*smoothstep(.4,-.25,p.y)),.90-.25*smoothstep(-.1,.38,p.y)); }
  if(al<0.&&z.y>.1)return vec4(uC2*.95,.80); if(bo<0.)return vec4(uC3*.7,.6); float la=.85+.22*sin(uT*23.)+.18*ruido(vec2(uT*9.,p.y*4.)),f=(-.78-p.x)/la; if(f>0.&&f<1.&&z.y<.26*sqrt(1.-f)*(1.-.35*f)){ float n=z.y/.26+f; return vec4(mix(uC0,mix(uC1,uC2,smoothstep(.4,1.1,n)),smoothstep(.1,.5,n))*1.25,clamp(1.1-f*.7,.2,1.)); }
  return min(cu,al)<.09?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ float an=.20+.16*L,n=ruido(vec2(L*2.4-uT*2.,w*3.)); return vec4(mix(uC1,vec3(.45,.45,.55),clamp(L*.35,0.,1.)),.75*smoothstep(an,.0,abs(w))*exp(-L*.30)*(.4+.8*n)*smoothstep(1.4,2.2,L)); }`),

ovni: P('Ovni', 'd8ffe8 5cf0b0 8f9dff 4a4f8f', `
vec4 bicho(vec2 q){ float a=-uEst.x*.13; vec2 p=q-uP[0]-vec2(0.,.10*sin(uT*2.3)); p=vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y); float pl=length(p/vec2(1.12,.31)),cu=length((p-vec2(0.,.16))/vec2(.50,.56));
  if(pl<1.&&!(cu<1.&&p.y>.20)){ for(int i=0;i<5;i++){ float x=-.80+.40*float(i); if(length((p-vec2(x,-.04-.03*(1.-x*x)))/vec2(.085,.075))<1.)return vec4(mix(uC1,vec3(1.,.9,.4),step(.5,fract(uT*1.3+float(i)*.2)))*1.2,1.); } float l=smoothstep(-.3,.3,p.y); return vec4(mix(uC3,uC2,l)*(.8+.45*l),.45+.40*l); }
  if(cu<1.&&p.y>.10){ vec2 c=p-vec2(.03*sin(uT*1.1),.36); float k=length(c/vec2(.22,.21)); if(k<1.){ vec2 o=vec2(abs(c.x)-.09,c.y+.01); o*=rot(.5); return length(o/vec2(.045,.085))<1.?vec4(vec3(.02),.001):vec4(uC1,.95); } if(length((p-vec2(0.,.10))/vec2(.20,.14))<1.)return vec4(uC1*.8,.7); return cu>.87?vec4(uC0*.9,.55):vec4(uC2*.35,.10); }
  float e=smoothstep(.0,.05,fract(uT*.09))*smoothstep(.45,.38,fract(uT*.09)),y=-.27-p.y; if(e>.02&&y>0.&&y<1.6*e&&abs(p.x)<.24+.34*y){ float b=.5+.5*sin(y*13.+uT*7.); return vec4(uC1*(.35+.5*b),(.14+.30*b)*(1.-y*.42)); }
  return pl<1.18||cu<1.14&&p.y>.1?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(tono(.3+.12*L),.34*exp(-L*.5)*smoothstep(.9,.2,abs(w))*smoothstep(.6,1.4,L)*(.5+.5*sin(L*9.-uT*8.))); }`),

murcielago: P('Murciélago', 'ffe066 c79bff 7a4fd0 3a2470', `
vec4 bicho(vec2 q){ float fl=sin(uT*7.5); vec2 p=q-uP[0]-vec2(0.,-.10*fl); float x=abs(p.x); vec2 z=vec2(x,p.y); float cu=(length(p/vec2(.30,.40))-1.)*.3,or=max(abs(x-.17)+.42*(p.y-.62),.28-p.y); if(p.y<.62)cu=min(cu,or-.0);
  float X=1.34*(.88-.12*fl),u=x/X,su=.20+.34*sin(u*2.7)+fl*.62*u*u-.18*u,in_=su-.62*(1.-u*.80)-.02+.13*abs(sin(u*9.42)),al=u<1.?max(p.y-su,in_-p.y):9.;
  if(cu<0.){ vec2 o=vec2(x-.115,p.y-.13); float pes=fract(uT*.23)<.04?.2:1.; if(length(o/vec2(.075,.085*pes))<1.)return vec4(uC0*1.2,1.); if(p.y<-.02&&p.y>-.12&&abs(x-.055)<.028-.2*(-.02-p.y))return vec4(vec3(1.),1.); return vec4(mix(uC2,uC1,smoothstep(-.4,.4,p.y)*.5),.80); }
  if(al<0.){ float ve=smoothstep(.10,.03,abs(fract(u*3.+.0)-.5)*2.-.0*u); return vec4(mix(uC3,uC2,.65+.5*u+.3*smoothstep(-.09,0.,p.y-su))*1.1,.62+.30*smoothstep(-.10,0.,p.y-su)+.25*(1.-ve)*step(.9,abs(fract(u*3.)-.5)*2.)); } return cu<.09||al<.08?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(uC2,.26*exp(-L*.6)*exp(-w*w*5.)); }`, { tam: 1.2 }),

pinguino: P('Pingüino', 'ffffff ffb02e ff4a5a 2f3a63', `
vec4 bicho(vec2 q){ float di=uEst.x<0.?-1.:1.,an=uEst.y,ai=uEst.z,fa=uT*8.; vec2 p=(q-uP[0])*vec2(di,1.); float a=.15*sin(fa)*an+.25*ai; vec2 r=p; p=vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y); float re=.02*sin(uT*2.2)*(1.-an);
  float pie=min(caja2(r-vec2(-.17,.05+.13*max(0.,sin(fa))*an+.10*ai),vec2(.15,.05)),caja2(r-vec2(.21,.05+.13*max(0.,-sin(fa))*an+.16*ai),vec2(.15,.05))); if(pie<0.)return vec4(uC1,.9);
  vec2 b=p-vec2(0.,.62+re),c=p-vec2(.05,1.18+re); float cu=(length(b/vec2(.50,.60))-1.)*.5,ca=(length(c/vec2(.39,.36))-1.)*.36,al=seg(p,vec2(-.12,.88),vec2(-.42-.22*abs(sin(fa*.5))*an-.4*ai,.48+.45*ai))-.10; float bu=abs(p.y-.94-.10*p.x)-.075; 
  float pi=max(abs(c.y+.05)-.10*(1.-(c.x-.30)/.30),-(c.x-.28)); if(c.x>.28&&c.x<.60&&pi<0.)return vec4(uC1*(c.y>-.05?1.:.8),.9);
  if((bu<0.&&abs(p.x)<.44)||(seg(p,vec2(-.30,.90),vec2(-.62-.05*an,.80+.10*sin(uT*5.)*(.3+an)))-.075<0.))return vec4(uC2*(step(.5,fract(p.x*4.))*.25+.8),.86);
  if(ca<0.){ vec2 o=c-vec2(.17,.06); bool pes=fract(uT*.22)<.035; if(length(o/vec2(.055,pes?.015:.075))<1.)return vec4(vec3(.02),.001); if(length((c-vec2(.17,-.11))/vec2(.08,.05))<1.)return vec4(1.,.55,.65,.8); if(length((c-vec2(.19,-.02))/vec2(.24,.25))<1.)return vec4(uC0,.95); return vec4(uC3*1.15,.62); }
  if(al<0.)return vec4(uC3*1.35,.72); if(cu<0.)return length((b-vec2(.13,-.05))/vec2(.36,.52))<1.?vec4(uC0*(.85+.15*p.y),.93):vec4(uC3*1.1,.58); return min(cu,ca)<.08&&p.y>0.?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(0.); }`, { anda: 'camina', tam: .92 }),

dino: P('Dino', 'f4ffb8 8fe05a 3fae5a ff8a4a', `
vec4 bicho(vec2 q){ float di=uEst.x<0.?-1.:1.,an=uEst.y,ai=uEst.z,fa=uT*8.5; vec2 p=(q-uP[0])*vec2(di,1.); p.y-=.05*abs(sin(fa))*an; float re=.02*sin(uT*2.); vec2 c=p-vec2(.46,1.38+re+.03*sin(fa)*an); float ab=(.5+.5*sin(uT*.9))*step(.75,sin(uT*.31))*.12+.10*ai;
  float cu=(length((p-vec2(-.04,.72+re))/vec2(.50,.42))-1.)*.42,ne=seg(p,vec2(.12,.88),vec2(.30,1.26))-.24,d=smin(cu,ne,.12); vec2 a=vec2(-.32,.66); for(int i=0;i<4;i++){ float f=float(i); vec2 n=a+vec2(-.25,.05+.05*f+.05*sin(uT*2.4-f*.9)); d=min(d,seg(p,a,n)-(.21-.045*f)); a=n; }
  float su=caja2(c-vec2(.03,.07),vec2(.33,.15))-.09,ma=caja2(c-vec2(.06,-.17-ab),vec2(.26,.04))-.06; float pa=9.; for(int i=0;i<2;i++){ float s=fa+float(i)*3.14; vec2 o=vec2(-.14+.20*float(i),.50),f=o+vec2(.22*sin(s)*an+.12*ai,-.40+.14*max(0.,cos(s))*an+.10*ai); pa=min(pa,min(seg(p,o,f)-.13,seg(p,f,f+vec2(.14,0.))-.075)); } float br=min(seg(p,vec2(.36,.86),vec2(.56,.78)),seg(p,vec2(.56,.78),vec2(.60,.68+.04*sin(uT*3.))))-.05;
  float cuerpo=min(min(d,pa),min(su,ma)); if(min(cuerpo,br)<0.){ if(su<0.){ vec2 o=c-vec2(-.02,.13); if(length(o)<.085)return length(o-vec2(.02,0.))<.05&&!(fract(uT*.2)<.03)?vec4(vec3(.02),.001):vec4(vec3(1.),1.); if(length(c-vec2(.36,.14))<.03)return vec4(vec3(.05),.02); if(c.y<-.05&&c.x>-.05&&fract(c.x*9.)<.45)return vec4(vec3(1.),1.); }
    if(br<0.)return vec4(uC1*1.1,.9); if(length((p-vec2(.14,.66))/vec2(.24,.34))<1.&&pa>0.)return vec4(uC0,.55+.35*step(.45,fract(p.y*9.))); float m=smoothstep(.60,.70,ruido(p*4.5+2.)); return vec4(mix(mix(uC2,uC1,smoothstep(.2,1.5,p.y)),uC2*.8,m),.80-.25*m); }
  // Pinches del lomo
  vec2 l=p-vec2(-.18,.98); float pin=max(cuerpo-.13,.0); if(cuerpo<.14&&p.x<.25&&p.y>.55&&fract((p.x-p.y*.6)*4.6)<.62-cuerpo*3.)return vec4(uC3,.85); return cuerpo<.11&&p.y>-.02?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(0.); }`, { anda: 'camina' }),

gelatina: P('Gelatina', 'f0fff8 7df5c8 28c8a0 0f7a78', `
vec4 bicho(vec2 q){ float di=uEst.x<0.?-1.:1.,an=uEst.y,ai=uEst.z,sa=abs(sin(uT*4.6)); vec2 p=(q-uP[0])*vec2(di,1.); p.y-=.55*sa*an; float e=an*(.30*sa-.20*(1.-smoothstep(0.,.35,sa)))+.22*ai+.05*sin(uT*2.6)*(1.-an); vec2 c=vec2(p.x*(1.+e*.55),p.y/(1.+e)); c.x+=.05*sin(c.y*5.+uT*5.);
  float d=max((length((c-vec2(0.,.34))/vec2(.80,.72))-1.)*.7,-c.y); if(d<0.){ vec2 o=vec2(abs(c.x-.14)-.21,c.y-.50); bool pes=fract(uT*.24)<.035; if(length(o/vec2(.065,pes?.018:.105))<1.)return vec4(vec3(.02),.001); if(abs(c.y-.36-1.6*(c.x-.14)*(c.x-.14))<.028&&abs(c.x-.14)<.12)return vec4(vec3(.02),.001); if(length((vec2(abs(c.x-.14),c.y)-vec2(.37,.36))/vec2(.075,.045))<1.)return vec4(1.,.55,.7,.8);
    if(length((c-vec2(-.36,.76))*rot(-.6)/vec2(.17,.07))<1.)return vec4(uC0*1.15,1.); float bu=0.; for(int i=0;i<4;i++){ float f=float(i); vec2 b=vec2(-.45+.29*f,.10+fract(uT*.16+f*.37)*.75); bu=max(bu,smoothstep(.035,.0,abs(length(c-b)-.06))); } float bo=smoothstep(-.16,0.,d); return vec4(mix(mix(uC3,uC2,c.y),uC1,bo*.8+bu*.6),clamp(.34+.45*bo+.35*bu,0.,1.)); }
  return d<.10&&p.y>-.02?vec4(0.,0.,0.,-1.):vec4(0.); }
vec4 estela(float L,float w){ return vec4(uC2,.30*exp(-L*.7)*step(abs(w+.02),.12)); }`, { anda: 'camina', tam: .85 }),
};
// ---------------------------------------------------------------- Recorrido
const NP = 24, SEP = .25, az = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// pantallas: [x, y, ancho, alto, piso] con la y para abajo. Devuelve la vuelta que las visita a todas pasando solo por bordes que se tocan:
// en linea recta entre dos monitores de distinto alto la mascota se perdia por el hueco que no es de ninguno.
function vuelta(ps, zona = [0, 1]) { const v = [], fue = new Set(), toca = (a, b) => { const x0 = Math.max(a[0], b[0]), x1 = Math.min(a[0] + a[2], b[0] + b[2]), y0 = Math.max(a[1], b[1]), y1 = Math.min(a[1] + a[3], b[1] + b[3]); return (Math.abs(x1 - x0) < 3 && y1 - y0 > 80) || (Math.abs(y1 - y0) < 3 && x1 - x0 > 80) ? [(x0 + x1) / 2, (y0 + y1) / 2] : null; };
  const ir = i => { fue.add(i); for (let n = 0; n < 3; n++) v.push({ s: ps[i] }); ps.forEach((q, j) => { if (fue.has(j)) return; const b = toca(ps[i], q); if (!b) return; v.push({ b }, { b }); ir(j); v.push({ b }, { b }, { s: ps[i] }, { s: ps[i] }); }); };
  ps.forEach((_, i) => { if (!fue.has(i)) ir(i); }); v.zona = zona; return v; }
// Las paradas para nadar giran por la pantalla como dos pendulos de distinto ritmo: al azar, a veces quedaba una detras de la otra y la
// mascota se doblaba en el lugar.
function parada(v, k, n, piso) { const p = v[((k % v.length) + v.length) % v.length]; if (p.b) return p.b; const s = p.s, a = az(k * 1.31 + n * 57), b = az(k * 2.17 + n * 91 + 5); return piso ? [s[0] + s[2] * (.10 + .80 * a), s[4]] : [s[0] + s[2] * (.5 + .49 * Math.cos(k * .83 + n * 2.1) + .05 * (a - .5)), s[1] + s[3] * (v.zona[0] + (v.zona[1] - v.zona[0]) * (.5 + .47 * Math.sin(k * 1.27 + n * 1.3) + .06 * (b - .5)))]; }
// Nada: curva B cubica entre paradas, sin quiebres ni frenadas.
const DN = 3.7; function nada(v, t, n) { const c = t / DN, k = Math.floor(c), f = c - k, w = [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6]; let x = 0, y = 0; for (let i = 0; i < 4; i++) { const p = parada(v, k + i, n); x += p[0] * w[i]; y += p[1] * w[i]; } return [x, y]; }
// Camina por el piso de cada pantalla; para pasar a otra, salta.
const DC = 8; function camina(v, t, n, tam) { const c = t / DC, k = Math.floor(c), f = c - k, a = parada(v, k, n, 1), b = parada(v, k + 1, n, 1), di = b[0] < a[0] ? -1 : 1, otra = v[((k % v.length) + v.length) % v.length].s !== v[(((k + 1) % v.length) + v.length) % v.length].s;
  if (!otra) { const u = Math.min(1, Math.max(0, (f - .25) / .72)), an = u > 0 && u < 1 ? 1 : 0; return [a[0] + (b[0] - a[0]) * u, a[1], di, an, 0]; }
  const u = Math.min(1, Math.max(0, (f - .30) / .28)), alto = Math.max(tam * 2.5, Math.abs(b[0] - a[0]) * .16); return [a[0] + (b[0] - a[0]) * suave(u) * .35 + (b[0] - a[0]) * u * .65, a[1] + (b[1] - a[1]) * u - alto * 4 * u * (1 - u), di, 0, u > 0 && u < 1 ? 1 : 0]; }
// Se balancea: dos telarañas por tramo, pegadas al borde de arriba de la pantalla que tenga encima. Entre una y otra vuela, y a veces da
// una vuelta en el aire. Devuelve x, y, hacia donde va, angulo, si tiene telaraña y donde esta pegada.
const DB = 2.5; function balancea(v, t, n, tam) { const c = t / DB, g0 = Math.floor(c), e = c - g0, mod = (k, m) => ((k % m) + m) % m, lugar = j => { const s = v[mod(j, v.length)].s; return [s[0] + s[2] * ((mod(j, 2) ? .80 : .20) + .16 * (az(j * 1.31 + n * 57) - .5)), s]; };
  const cuelga = g => { const k = Math.floor(g / 2), i = g - 2 * k, a = lugar(k), b = lugar(k + 1), x = a[0] + (b[0] - a[0]) * (i + .5) / 2, s = x >= a[1][0] && x <= a[1][0] + a[1][2] && i < 1 ? a[1] : b[1], R = Math.max(tam * 2.5, s[3] * (.30 + .14 * az(g * .73 + n * 31))); return { x, y: s[1], R, di: b[0] < a[0] ? -1 : 1, an: Math.max(.28, Math.asin(Math.min(.80, Math.abs(b[0] - a[0]) * .21 / R))) }; };
  const en = (h, u) => { const a = -h.di * h.an * Math.cos(Math.PI * u); return [h.x + h.R * Math.sin(a), h.y + h.R * Math.cos(a), a]; }, h = cuelga(g0); if (e < .74) { const p = en(h, .10 + .80 * e / .74); return [p[0], p[1], h.di, p[2], 1, h.x, h.y]; }
  const j = cuelga(g0 + 1), u = (e - .74) / .26, a = en(h, .90), b = en(j, .10), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u - tam * 1.1 * 4 * u * (1 - u), gi = az(g0 * 3.7 + n) > .55 ? -h.di * Math.PI * 2 * suave(u) : 0, w = Math.max(0, (u - .55) / .45); return [x, y, h.di, a[2] + (b[2] - a[2]) * u + gi, w > 0 ? 1 : 0, x + (j.x - x) * w, y + (j.y - y) * w]; }
// Baja por un hilo desde el borde de arriba, se queda un rato mirando y vuelve a subir. La proxima vez, en otro lado.
const DA = 18; function cuelga(v, t, n, tam) { const c = t / DA, k = Math.floor(c), f = c - k, s = v[((k % v.length) + v.length) % v.length].s, x = s[0] + s[2] * (.10 + .80 * az(k * 1.31 + n * 57)), la = s[3] * (.22 + .45 * az(k * 2.17 + n * 91 + 5)), b = suave(f / .30) * (1 - suave((f - .82) / .14)), y = s[1] - tam * 1.4 + (la + tam * 1.4) * b, a = .10 * Math.sin(t * 1.3); return [x + la * b * Math.sin(a), y, Math.sin(t * .7), a, f < .30 || f > .82 ? 1 : 0, x, s[1] - 4]; }
// Donde esta la numero n en el segundo t: 24 puntos del camino hacia atras (en pixeles) y su estado.
function donde(m, vu, t, n, tam) { const pts = new Float32Array(NP * 2); t += 5000 + n * 1371.7; if (m.anda === 'camina') { const v = vu.filter(p => p.s), e = camina(v, t, n, tam); for (let i = 0; i < NP; i++) { const p = i ? camina(v, t - i * .09, n, tam) : e; pts[i * 2] = p[0]; pts[i * 2 + 1] = p[1]; } return { pts, est: [e[2], e[3], e[4]] }; }
  if (m.anda !== 'nada') { const e = (m.anda === 'cuelga' ? cuelga : balancea)(vu.filter(p => p.s), t, n, tam); for (let i = 0; i < NP; i++) { pts[i * 2] = e[i ? 5 : 0]; pts[i * 2 + 1] = e[i ? 6 : 1]; } return { pts, est: [e[2], e[3], e[4]] }; }
  // Los puntos van a distancia pareja, no a tiempo parejo: si no, el cuerpo del dragon se estiraba al acelerar.
  let a = nada(vu, t, n), q = 1, falta = tam * SEP; pts[0] = a[0]; pts[1] = a[1]; for (let s = 1; s < 700 && q < NP; s++) { const b = nada(vu, t - s * .05, n); let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); while (d >= falta && q < NP) { const f = falta / d; a = [a[0] + dx * f, a[1] + dy * f]; pts[q * 2] = a[0]; pts[q * 2 + 1] = a[1]; q++; dx = b[0] - a[0]; dy = b[1] - a[1]; d = Math.hypot(dx, dy); falta = tam * SEP; } falta -= d; a = b; } for (; q < NP; q++) { pts[q * 2] = a[0]; pts[q * 2 + 1] = a[1]; }
  const x = pts[0] - pts[6], y = pts[7] - pts[1], l = Math.hypot(x, y) || 1; return { pts, est: [x / l, y / l, 0] }; }
g.K3RN_CAMINO = { vuelta, donde, NP };
})(typeof window !== 'undefined' ? window : globalThis);
