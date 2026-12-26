// Respaldo de K3rn sin placa de video. Hay navegadores sin WebGL2 (aceleracion apagada, driver en la lista negra, modo privado
// estricto) y ahi la pagina quedaba en negro. Este archivo traduce las MISMAS escenas GLSL a JavaScript y las dibuja en un hilo
// aparte: ningun fondo se escribe dos veces. Cargado en la pagina define K3RN.Respaldo; dentro del Worker, dibuja.
(function (g) {
'use strict';
const enWorker = typeof document === 'undefined' && typeof importScripts === 'function';

// ---------------------------------------------------------------- Traductor de GLSL
// Cada vec se parte en numeros sueltos (sin objetos por medio): es lo que lo hace viable en tiempo real.
const N = { void: 0, float: 1, int: 1, bool: 1, vec2: 2, vec3: 3, vec4: 4, ivec2: 2, ivec3: 3, ivec4: 4, bvec2: 2, bvec3: 3, bvec4: 4, mat2: 4, sampler2D: 1 };
const EJE = { x: 0, y: 1, z: 2, w: 3, r: 0, g: 1, b: 2, a: 3 }, PRE = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
function traducir(src) {
  src = src.replace(/\/\/.*|^\s*#version.*$|precision \w+ \w+;/gm, ''); const def = {}; src = src.replace(/^\s*#define (\w+) (.*)$/gm, (_, k, v) => { def[k] = v; return ''; });
  for (const k in def) src = src.replace(RegExp('\\b' + k + '\\b', 'g'), def[k]);
  const tk = src.match(/(?:\d+\.\d*|\.\d+|\d+)(?:e[+-]?\d+)?|\w+|<<=|>>=|[+\-*/%&|^=!<>]=|&&|\|\||\+\+|--|<<|>>|[^\s]/g); let p = 0, uid = 0, out = [], fnRet = null, fnOut = [];
  const structs = {}, tipos = { ...N }, fns = {}, modulo = [], unif = {}, listas = []; let amb = [{}];
  const ve = k => tk[p + (k || 0)], come = t => { if (tk[p] !== t) throw Error('esperaba ' + t + ' y vino ' + tk.slice(p - 6, p + 4).join(' ')); p++; }, si = t => tk[p] === t && (p++, true);
  const simple = s => /^-?[\w$.]+$/.test(s), tmp = s => { if (simple(s)) return s; const n = 't' + uid++; out.push(`let ${n}=${s};`); return n; }, fija = e => ({ ...e, c: e.c.map(tmp) }), copia = e => ({ t: e.t, c: e.c.map(s => { if (/^-?[\d.]/.test(s)) return s; const n = 't' + uid++; out.push(`let ${n}=${s};`); return n; }) });
  const busca = n => { for (let i = amb.length - 1; i >= 0; i--) if (Object.hasOwn(amb[i], n)) return amb[i][n]; throw Error('no existe ' + n); };
  const base = t => /^(i|int$)/.test(t) ? 'i' : /^b/.test(t) ? 'b' : 'f', vec = (n, b = 'f') => n === 1 ? { f: 'float', i: 'int', b: 'bool' }[b] : ({ f: '', i: 'i', b: 'b' }[b]) + 'vec' + n, F = (...c) => ({ t: vec(c.length), c });
  const aparte = f => { const v = out; out = []; const r = f(), o = out; out = v; return [r, o]; }, num = e => base(e.t) === 'b' ? e.c.map(s => `+(${s})`) : e.c;
  const par = s => simple(s) && s[0] !== '-' ? s : `(${s})`;
  function binaria(op, a, b) {
    if (op === '==' || op === '!=') { const r = a.c.map((s, i) => `${par(s)}==${par(b.c[i])}`).join('&&'); return { t: 'bool', c: [op === '==' ? r : `!(${r})`] }; }
    if (/^[<>]=?$/.test(op)) return { t: 'bool', c: [par(a.c[0]) + op + par(b.c[0])] };
    if (/^(&|\||\^|<<|>>|%)$/.test(op)) return { t: 'int', c: [par(a.c[0]) + op + par(b.c[0])] };
    if (op === '*' && (a.t === 'mat2' || b.t === 'mat2') && a.c.length > 1 && b.c.length > 1) { a = fija(a); b = fija(b); const A = a.c, B = b.c, m = (x, y, z, w) => `${par(x)}*${par(y)}+${par(z)}*${par(w)}`;
      if (a.t !== 'mat2') return F(m(A[0], B[0], A[1], B[1]), m(A[0], B[2], A[1], B[3])); if (b.t !== 'mat2') return F(m(A[0], B[0], A[2], B[1]), m(A[1], B[0], A[3], B[1]));
      return { t: 'mat2', c: [m(A[0], B[0], A[2], B[1]), m(A[1], B[0], A[3], B[1]), m(A[0], B[2], A[2], B[3]), m(A[1], B[2], A[3], B[3])] }; }
    const n = Math.max(a.c.length, b.c.length); if (a.c.length < n) a = fija(a); if (b.c.length < n) b = fija(b); const ent = base(a.t) === 'i' && base(b.t) === 'i';
    const t = a.c.length >= b.c.length ? a.t : b.t; return { t, c: Array.from({ length: n }, (_, i) => { const s = par(a.c[a.c.length === 1 ? 0 : i]) + op + par(b.c[b.c.length === 1 ? 0 : i]); return ent && op === '/' ? `(${s}|0)` : s; }) };
  }
  const cada = (es, f) => { const n = Math.max(...es.map(e => e.c.length)); es = es.map(e => fija(e)); return { t: vec(n), c: Array.from({ length: n }, (_, i) => f(...es.map(e => par(e.c[e.c.length === 1 ? 0 : i])))) }; };
  const M1 = { sin: 'Math.sin', cos: 'Math.cos', tan: 'Math.tan', floor: 'Math.floor', sqrt: 'Math.sqrt', exp: 'Math.exp', abs: 'Math.abs', log: 'Math.log', sign: 'Math.sign', ceil: 'Math.ceil', asin: 'Math.asin', acos: 'Math.acos' };
  const punto = (a, b) => a.c.map((s, i) => `${par(s)}*${par(b.c[i])}`).join('+');
  const BI = { fract: a => cada([a], x => `${x}-Math.floor(${x})`), exp2: a => cada([a], x => `Math.pow(2,${x})`), pow: (a, b) => cada([a, b], (x, y) => y === '2.' ? `${x}*${x}` : `Math.pow(${x},${y})`), min: (a, b) => cada([a, b], (x, y) => `(${x}<${y}?${x}:${y})`), max: (a, b) => cada([a, b], (x, y) => `(${x}>${y}?${x}:${y})`),
    mod: (a, b) => cada([a, b], (x, y) => `${x}-${y}*Math.floor(${x}/${y})`), step: (a, b) => cada([a, b], (x, y) => `(${y}<${x}?0:1)`), clamp: (a, b, c) => cada([a, b, c], (x, y, z) => `(${x}<${y}?${y}:${x}>${z}?${z}:${x})`), mix: (a, b, c) => cada([a, b, c], (x, y, z) => `${x}+(${y}-${x})*${z}`),
    smoothstep: (a, b, c) => { const q = cada([a, b, c], (x, y, z) => `SS(${x},${y},${z})`); return q; }, atan: (a, b) => cada(b ? [a, b] : [a], (x, y) => y ? `Math.atan2(${x},${y})` : `Math.atan(${x})`), dot: (a, b) => { a = fija(a); b = fija(b); return F(punto(a, b)); }, length: a => { a = fija(a); return F(`Math.sqrt(${punto(a, a)})`); }, distance: (a, b) => BI.length(binaria('-', a, b)),
    normalize: a => { a = fija(a); const k = tmp(`1/Math.sqrt(${punto(a, a)})`); return { t: a.t, c: a.c.map(s => `${par(s)}*${k}`) }; }, cross: (a, b) => { a = fija(a).c.map(par); b = fija(b).c.map(par); return F(`${a[1]}*${b[2]}-${a[2]}*${b[1]}`, `${a[2]}*${b[0]}-${a[0]}*${b[2]}`, `${a[0]}*${b[1]}-${a[1]}*${b[0]}`); },
    reflect: (i, n) => { i = fija(i); n = fija(n); const k = tmp(`2*(${punto(i, n)})`); return { t: i.t, c: i.c.map((s, j) => `${par(s)}-${k}*${par(n.c[j])}`) }; }, all: a => ({ t: 'bool', c: [a.c.map(par).join('&&')] }), any: a => ({ t: 'bool', c: [a.c.map(par).join('||')] }), not: a => ({ t: a.t, c: a.c.map(s => `!(${s})`) }),
    textureLod: (s, q) => { q = fija(q); out.push(`TX(${q.c[0]},${q.c[1]});`); return copia({ t: 'vec4', c: ['R0', 'R1', 'R2', 'R3'] }); } };
  function construir(t, as) { const n = tipos[t]; if (structs[t]) return { t, c: as.flatMap(a => a.c) }; if (as.length === 1 && as[0].c.length === 1 && n > 1) { const s = tmp(num(as[0])[0]); return { t, c: t === 'mat2' ? [s, '0', '0', s] : Array(n).fill(s) }; }
    let c = as.flatMap(num).slice(0, n); if (t === 'int' && as[0].t === 'float') c = [`Math.trunc(${c[0]})`]; if (t === 'bool' && base(as[0].t) !== 'b') c = [`${par(c[0])}!=0`]; if (base(t) === 'b' && n > 1) c = as.flatMap(a => a.c); return { t, c }; }
  function args() { const l = []; come('('); if (si(')')) return l; do l.push(asigna()); while (si(',')); come(')'); return l; }
  function llamar(n, as) { if (tipos[n] !== undefined) return construir(n, as); const f = Object.hasOwn(fns, n) && fns[n]; if (!f) { if (M1[n]) return cada(as, x => `${M1[n]}(${x})`); if (BI[n]) return BI[n](...as); throw Error('funcion ' + n); }
    const js = `f_${n}(${as.flatMap((a, i) => f.par[i].t === 'float' || !base(a.t) === 'b' ? num(a) : a.c).join(',')})`; let r = { t: 'void', c: [] }; if (f.t === 'void') out.push(js + ';'); else if (tipos[f.t] === 1) { const x = 't' + uid++; out.push(`let ${x}=${js};`); r = { t: f.t, c: [x] }; } else { out.push(js + ';'); r = copia({ t: f.t, c: ['R0', 'R1', 'R2', 'R3'].slice(0, tipos[f.t]) }); }
    f.par.forEach((q, i) => { if (q.sale) as[i].c.forEach((s, k) => out.push(`${s}=O_${n}_${i}_${k};`)); }); return r; }
  function primaria() { const t = ve();
    if (t === '(') { p++; const e = coma(); come(')'); return sufijo({ t: e.t, c: e.c.map(s => simple(s) ? s : `(${s})`), lv: e.lv }); } if (/^[\d.]/.test(t)) { p++; return { t: /[.e]/.test(t) ? 'float' : 'int', c: [t] }; } if (t === 'true' || t === 'false') { p++; return { t: 'bool', c: [t] }; }
    p++; if (ve() === '[' && tipos[t] !== undefined) { p++; while (ve() !== ']') p++; p++; return { t, lista: args() }; } if (ve() === '(') return sufijo(llamar(t, args())); return sufijo(busca(t)); }
  function sufijo(e) { for (;;) {
      if (si('.')) { const s = tk[p++]; if (structs[e.t]) { const i = structs[e.t].indexOf(s); e = { t: 'float', c: [e.c[i]] }; } else e = { t: vec(s.length, base(e.t)), c: [...s].map(q => e.c[EJE[q]]) }; }
      else if (si('[')) { const i = coma(); come(']'); if (e.arr) { const n = tipos[e.t], k = /^\d+$/.test(i.c[0]) ? +i.c[0] * n : tmp(n === 1 ? i.c[0] : `(${i.c[0]})*${n}`); e = { t: e.t, c: Array.from({ length: n }, (_, q) => `${e.arr}[${typeof k === 'number' ? k + q : q ? k + '+' + q : k}]`) }; } else e = { t: vec(1, base(e.t)), c: [`[${e.c}][${i.c[0]}]`] }; }
      else if (ve() === '++' || ve() === '--') { const o = tk[p++], v = tmp(e.c[0] + '+0'); out.push(e.c[0] + o + ';'); e = { t: e.t, c: [v] }; } else return e; } }
  function unaria() { if (si('-')) { const e = unaria(); return { t: e.t, c: e.c.map(s => /^[\d.]+$/.test(s) ? '-' + s : `-${par(s)}`) }; } if (si('+')) return unaria(); if (si('!')) return { t: 'bool', c: [`!${par(unaria().c[0])}`] }; if (ve() === '++' || ve() === '--') { const o = tk[p++], e = unaria(); out.push(e.c[0] + o + ';'); return e; } return primaria(); }
  function nivel(k) { if (k === PRE.length) return unaria(); let a = nivel(k + 1); while (PRE[k].includes(ve())) { const op = tk[p++];
      if (k < 2) { const [b, o] = aparte(() => nivel(k + 1)); if (!o.length) a = { t: 'bool', c: [par(a.c[0]) + op + par(b.c[0])] }; else { const v = 't' + uid++; out.push(`let ${v}=${a.c[0]};if(${op === '&&' ? v : '!' + v}){`, ...o, `${v}=${b.c[0]};}`); a = { t: 'bool', c: [v] }; } }
      else { const antes = out.length; const izq = a; const [b, o] = aparte(() => nivel(k + 1)); if (o.length) { a = fija(izq); } out.push(...o); a = binaria(op, a, b); } } return a; }
  function ternaria() { const c = nivel(0); if (!si('?')) return c; const q = tmp(c.c[0]), [a, oa] = aparte(() => asigna()); come(':'); const [b, ob] = aparte(() => asigna()); if (!oa.length && !ob.length) return { t: a.t === 'int' && b.t === 'float' ? 'float' : a.t, c: a.c.map((s, i) => `(${q}?${s}:${b.c[i]})`) };
    const v = a.c.map(() => 't' + uid++); out.push(`let ${v};if(${q}){`, ...oa, v.map((x, i) => `${x}=${a.c[i]};`).join(''), '}else{', ...ob, v.map((x, i) => `${x}=${b.c[i]};`).join(''), '}'); return { t: a.t, c: v }; }
  function asigna() { const a = ternaria(), op = ve(); if (!/^([+\-*/%&|^]|<<|>>)?=$/.test(op) || op === '==') return a; p++; let b = asigna(); if (op !== '=') b = binaria(op.slice(0, -1), a, b); poner(a, b); return a; }
  function poner(a, b) { if (b.c.length < a.c.length) b = { t: a.t, c: a.c.map(() => b.c[0]) }; const v = a.c.length > 1 ? b.c.map(tmp) : b.c, seguro = a.c.length > 1 && v.some(s => a.c.includes(s.replace('-', ''))) ? copia({ t: a.t, c: v }).c : v; a.c.forEach((s, i) => out.push(`${s}=${seguro[i]};`)); }
  function coma() { let e = asigna(); while (si(',')) e = asigna(); return e; }
  const esTipo = () => (tipos[ve()] !== undefined && /^\w+$/.test(ve(1)) && !/^\d/.test(ve(1))) || ve() === 'const';
  function declarar(glob) { si('const'); const t = tk[p++], n = tipos[t]; do { const nom = tk[p++], id = nom + '$' + uid++;
      if (si('[')) { const k = +tk[p++]; come(']'); modulo.push(`const ${id}=new Float64Array(${k * n});`); const v = { t, arr: id }; if (si('=')) { const e = asigna(); e.lista.forEach((x, i) => x.c.forEach((s, j) => out.push(`${id}[${i * n + j}]=${s};`))); } amb[amb.length - 1][nom] = v; continue; }
      const c = n === 1 ? [id] : Array.from({ length: n }, (_, i) => id + '_' + i); let v = null; if (si('=')) { v = asigna(); if (v.c.length < n) v = { t, c: c.map(() => v.c[0]) }; } if (glob) { modulo.push(`let ${c.map(x => x + '=0')};`); if (v) c.forEach((x, i) => out.push(`${x}=${v.c[i]};`)); } else out.push(`let ${c.map((x, i) => x + '=' + (v ? v.c[i] : 0))};`); amb[amb.length - 1][nom] = { t, c }; } while (si(',')); come(';'); }
  const salidas = () => fnOut.join('');
  function sentencia() { if (si(';')) return; if (si('{')) { amb.push({}); out.push('{'); while (!si('}')) sentencia(); out.push('}'); amb.pop(); return; } if (esTipo()) return declarar();
    if (si('if')) { come('('); const c = coma(); come(')'); out.push(`if(${c.c[0]}){`); amb.push({}); sentencia(); amb.pop(); out.push('}'); if (si('else')) { out.push('else{'); amb.push({}); sentencia(); amb.pop(); out.push('}'); } return; }
    if (si('for')) { const L = 'c' + uid++; come('('); amb.push({}); out.push('{'); if (esTipo()) declarar(); else if (!si(';')) { coma(); come(';'); } const [c, oc] = aparte(() => ve() === ';' ? { c: ['true'] } : coma()); come(';'); const [, op] = aparte(() => ve() === ')' ? 0 : coma()); come(')');
      out.push('for(;;){', ...oc, `if(!(${c.c[0]}))break;${L}:{`); const v = sentencia.L; sentencia.L = L; sentencia(); sentencia.L = v; out.push('}', ...op, '}}'); amb.pop(); return; }
    if (si('return')) { if (si(';')) { out.push(salidas() + 'return;'); return; } const e = coma(); come(';'); if (tipos[fnRet] === 1) { const v = fnOut.length ? tmp(e.c[0]) : e.c[0]; out.push(salidas() + `return ${v};`); } else { const v = e.c.map(tmp); out.push(salidas() + v.map((s, i) => `R${i}=${s};`).join('') + 'return;'); } return; }
    if (si('discard')) { come(';'); out.push('S3=-1;return;'); return; } if (si('break')) { come(';'); out.push('break;'); return; } if (si('continue')) { come(';'); out.push(`break ${sentencia.L};`); return; } coma(); come(';'); }
  while (p < tk.length) {
    if (si('struct')) { const n = tk[p++], campos = []; come('{'); while (!si('}')) { p++; do campos.push(tk[p++]); while (si(',')); come(';'); } come(';'); structs[n] = campos; tipos[n] = campos.length; continue; }
    if (si('uniform')) { const t = tk[p++], n = tipos[t]; do { const nom = tk[p++], c = n === 1 ? [nom] : Array.from({ length: n }, (_, i) => nom + '_' + i); if (si('[')) { const k = +tk[p++]; come(']'); modulo.push(`const ${nom}=new Float64Array(${k * n});`); amb[0][nom] = { t, arr: nom }; listas.push(nom); continue; } amb[0][nom] = { t, c }; unif[nom] = c; if (t !== 'sampler2D') modulo.push(`let ${c.map(x => x + '=0')};`); } while (si(',')); come(';'); continue; }
    if (si('out')) { const t = tk[p++], nom = tk[p++]; come(';'); amb[0][nom] = { t, c: ['S0', 'S1', 'S2', 'S3'] }; continue; } if (si(';')) continue;
    if (ve() !== 'const' && ve(2) === '(') { const t = tk[p++], n = tk[p++], ps = []; come('('); amb.push({}); const nombres = []; fnOut = []; if (!si(')')) { do { let m = ''; if (['in', 'out', 'inout'].includes(ve())) m = tk[p++]; const pt = tk[p++], pn = tk[p++], id = pn + '$' + uid++, k = tipos[pt], c = k === 1 ? [id] : Array.from({ length: k }, (_, i) => id + '_' + i), i = ps.length; ps.push({ t: pt, sale: m !== '' && m !== 'in' }); amb[amb.length - 1][pn] = { t: pt, c }; nombres.push(...c); if (ps[i].sale) { modulo.push(`let ${c.map((_, q) => `O_${n}_${i}_${q}=0`)};`); fnOut.push(...c.map((s, q) => `O_${n}_${i}_${q}=${s};`)); } } while (si(',')); come(')'); }
      fns[n] = { t, par: ps }; fnRet = t; const [, o] = aparte(() => { come('{'); while (!si('}')) sentencia(); }); amb.pop(); modulo.push(`function f_${n}(${nombres}){${o.join('')}${salidas()}}`); fnOut = []; continue; }
    declarar(true); }
  return `'use strict';let R0=0,R1=0,R2=0,R3=0,S0=0,S1=0,S2=0,S3=0,gl_x=0,gl_y=0,Tp=null,Tw=1,Th=1;
const SS=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
function TX(u,v){u=u*Tw-.5;v=v*Th-.5;u=u<0?0:u>Tw-1.001?Tw-1.001:u;v=v<0?0:v>Th-1.001?Th-1.001:v;const i=u|0,j=v|0,a=u-i,b=v-j,k=(j*Tw+i)*4,l=k+Tw*4,p=(1-a)*(1-b),q=a*(1-b),r=(1-a)*b,s=a*b;R0=Tp[k]*p+Tp[k+4]*q+Tp[l]*r+Tp[l+4]*s;R1=Tp[k+1]*p+Tp[k+5]*q+Tp[l+1]*r+Tp[l+5]*s;R2=Tp[k+2]*p+Tp[k+6]*q+Tp[l+2]*r+Tp[l+6]*s;R3=Tp[k+3]*p+Tp[k+7]*q+Tp[l+3]*r+Tp[l+7]*s}
${modulo.join('\n')}
${out.join('')}
return {textura(p,w,h){Tp=p;Tw=w;Th=h},pon(o){${Object.entries(unif).filter(([, c]) => c).map(([n, c]) => c[0] === 'uTexto' ? '' : `if(o.${n}){${c.map((x, i) => `${x}=+o.${n}[${i}];`).join('')}}`).join('')}${listas.map(n => `if(o.${n})${n}.set(o.${n});`).join('')}},
// Una mascota: solo su caja, y S3 < 0 deja lo que habia.
encima(sal,gx,x0,y0,x1,y1){for(let j=y0;j<y1;j++){gl_y=j+.5;for(let i=x0;i<x1;i++){gl_x=i+.5;f_main();if(S3>=0){const k=(j*gx+i)*4;sal[k]=S0;sal[k+1]=S1;sal[k+2]=S2;sal[k+3]=S3}}}},
cuadro(sal,gx,gy){${fns.preparar ? 'f_preparar();' : ''}for(let j=0,k=0;j<gy;j++){gl_y=j+.5;for(let i=0;i<gx;i++,k+=4){gl_x=i+.5;f_main();sal[k]=S0;sal[k+1]=S1;sal[k+2]=S2;sal[k+3]=S3}}}}`;
}
// Una sola muestra por letra (la placa usa cuatro) y preparar() una vez por cuadro: el resto es la escena tal cual.
function aCPU(src) { const cambia = (a, b) => { if (!src.includes(a)) throw Error('cpu.js no reconoce el cuerpo: ' + a); src = src.replace(a, b); };
  if (src.includes('vec2 s=vec2(float(i&1)')) { cambia('for(int i=0;i<4;i++){ vec2 s=vec2(float(i&1),float(i>>1))*.5-.25;', 'for(int i=0;i<1;i++){ vec2 s=vec2(0.);'); cambia('luz/4.', 'luz'); cambia('LIM.y){ preparar();', 'LIM.y){'); } else if (!src.includes('uP[24]')) cambia('preparar(); campo(', 'campo(');
  return traducir(src.replace('floor(gl_FragCoord.xy)', 'vec2(gl_x,gl_y)-.5').replace('uniform vec2 uRes', 'float gl_x,gl_y; uniform vec2 uRes')).replace(/gl_([xy])\$\d+/g, 'gl_$1').replace(/^let gl_[xy]=0;$/gm, ''); }

if (enWorker) { // ------------------------------------------------ Hilo que dibuja
  const base = location.href.replace(/[^/]*$/, ''); importScripts(base + 'escenas.js', base + 'mascotas.js', base + 'k3rn.js'); const progs = {}, prog = id => progs[id] || (progs[id] = new Function(aCPU(g.K3RN.fuente(id)))());
  let at = null, A = null, B = null, halo = null, tn = 0; const azar = (x, y) => { const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return q - Math.floor(q); };
  const escena = (e, sal, gx, gy, tex) => { const P = prog(e.id); if (tex) P.textura(tex.px, tex.W, tex.H); P.pon(e.u); P.cuadro(sal, gx, gy); };
  onmessage = ({ data: d }) => { if (d.calienta) { try { prog(d.calienta); } catch { } return postMessage({ listo: d.calienta }); }
    const t0 = performance.now(); try { if (d.atlas) at = d.atlas; const { gx, gy, W, H, cw, ch } = d, n = gx * gy * 4; if (!A || A.length !== n) { A = new Float32Array(n); B = new Float32Array(n); halo = new Uint8ClampedArray(n); }
      escena(d.esc, A, gx, gy, d.tex); let C = A; if (d.previa) { escena(d.previa, B, gx, gy, d.tex); const s = d.mz * 1.12; tn++; // disolver: igual que MEZCLA
        for (let j = 0, k = 0; j < gy; j++) for (let i = 0; i < gx; i++, k += 4) { const q = s - azar(i, j) * .55 - .45 * i / gx; if (q <= 0) { A[k] = B[k]; A[k + 1] = B[k + 1]; A[k + 2] = B[k + 2]; A[k + 3] = B[k + 3]; } if (q > -.05 && q < .05) A[k + 3] = (16 + Math.floor(azar(i + tn, j) * 24)) / 255; } }
      if (d.masc) { const P = prog(d.masc.id); for (const x of d.masc.l) { P.pon(x.u); P.encima(C, gx, ...x.caja); } }
      // Resplandor: tres desenfoques de caja sobre la grilla, de dos en dos celdas
      const hw = gx >> 1, hh = gy >> 1; let h = new Float32Array(hw * hh * 3); for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) { const k = (j * 2 * gx + i * 2) * 4, o = (j * hw + i) * 3; for (let q = 0; q < 3; q++) h[o + q] = Math.min(4, (C[k + q] + C[k + 4 + q] + C[k + gx * 4 + q] + C[k + gx * 4 + 4 + q]) / 4); }
      const difu = (f, r, ancho, alto, dx, dy) => { const z = new Float32Array(f.length); for (let j = 0; j < alto; j++) for (let q = 0; q < 3; q++) { let s = 0; const e = (j * dy) * 3 + q; for (let i = -r; i < ancho; i++) { if (i + r < ancho) s += f[e + (i + r) * dx * 3]; if (i - r - 1 >= 0) s -= f[e + (i - r - 1) * dx * 3]; if (i >= 0) z[e + i * dx * 3] = s / (2 * r + 1); } } return z; };
      const caja = (f, r) => difu(difu(f, r, hw, hh, 1, hw), Math.max(1, Math.round(r * .57)), hh, hw, hw, 1), h1 = caja(caja(h, 2), 2), h2 = caja(caja(h1, 6), 5); const hs = new Uint8ClampedArray(hw * hh * 4), br = d.brillo * .72 * 255; for (let k = 0, o = 0; k < hs.length; k += 4, o += 3) { for (let q = 0; q < 3; q++) hs[k + q] = (h1[o + q] * .75 + h2[o + q] * .55) * br; hs[k + 3] = 255; }
      // Letras: se copia cada una de la hoja de signos. Con zoom, solo las celdas que se ven.
      const px = d.px ? new Uint32Array(d.px) : new Uint32Array(W * H); px.fill(0); const { zoom: z, fx, fy } = d, aw = at.w, D = at.d, kx = at.cw / (cw * z), ky = at.ch / (ch * z), claro = d.claro;
      for (let j = 0; j < gy; j++) { const top = H - (fy + ((j + 1) * ch - fy) * z), y0 = Math.max(0, Math.ceil(top - .5)), y1 = Math.min(H, Math.ceil(top + ch * z - .5)); if (y1 <= y0) continue; for (let i = 0; i < gx; i++) { const k = (j * gx + i) * 4; let q = Math.round(C[k + 3] * 255); if (q < 1) continue; const izq = fx + (i * cw - fx) * z, x0 = Math.max(0, Math.ceil(izq - .5)), x1 = Math.min(W, Math.ceil(izq + cw * z - .5)); if (x1 <= x0) continue; const m = q >= 64; if (m) q -= 64;
          let r = C[k], v = C[k + 1], b = C[k + 2]; r = r > 0 ? r * 255 : 0; v = v > 0 ? v * 255 : 0; b = b > 0 ? b * 255 : 0; // pasan de 255 a proposito: se recortan despues de aplicar la letra, como en la placa
          const s = Math.max(r, v, b) / 255, R = r > 255 ? 255 : r, V = v > 255 ? 255 : v, B = b > 255 ? 255 : b, f = claro ? (m ? 1 : Math.min(1, s * 1.5)) : 1;
          for (let y = y0; y < y1; y++) { const ay = Math.min(at.ch - 1, (y + .5 - top) * ky | 0) * aw + q * at.cw; for (let x = x0; x < x1; x++) { const c = D[ay + Math.min(at.cw - 1, (x + .5 - izq) * kx | 0)] / 255; if (claro) { const a = m ? Math.max(c, .1) : c * f; px[y * W + x] = (a * 255 | 0) << 24 | (B | 0) << 16 | (V | 0) << 8 | (R | 0); } else { const e = m ? c + .1 * (1 - c) : c; const er = r * e, ev = v * e, eb = b * e; px[y * W + x] = 0xff000000 | (eb > 255 ? 255 : eb) << 16 | (ev > 255 ? 255 : ev) << 8 | (er > 255 ? 255 : er); } } } } }
      postMessage({ px: px.buffer, W, H, halo: hs.buffer, hw, hh, ms: performance.now() - t0 }, [px.buffer, hs.buffer]);
    } catch (e) { postMessage({ error: String(e && e.message || e), ms: 0 }); } };
  return;
}

// ---------------------------------------------------------------- Lado de la pagina
const K = g.K3RN; if (!K) { g.K3RN_TRADUCIR = aCPU; return; } const YO = document.currentScript.src, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
K.Respaldo = class { // la mitad de un Motor: cuando no hay WebGL2, Motor le pasa a esta clase todo lo que era de la placa
  constructor(m) { this.m = m; this.w = new Worker(YO); this.x = m.cv.getContext('2d', { alpha: false }); this.listos = {}; this.ocupado = this.pide = false; this.capa = document.createElement('canvas'); this.hal = document.createElement('canvas'); this.grueso = 1; this.media = 0; this.n = 0; this.w.onmessage = ({ data: d }) => d.listo ? (this.listos[d.listo] = 1) : this.llego(d); this.w.onerror = () => { this.roto = true; }; }
  programa(id) { if (this.listos[id] === undefined) { this.listos[id] = 0; this.w.postMessage({ calienta: id }); } }
  listo(id) { this.programa(id); return !!this.listos[id]; }
  // Menos letras y mas grandes que con placa: el costo es por letra. Si el equipo no llega, se agrandan otro poco.
  tam(w, h, ch) { const o = this.m.o, d = o.ancho ? 1 : Math.min(o.dpr, Math.sqrt(9e5 / Math.max(1, w * h))), cel = Math.sqrt(w * h * d * d / .5714 / (o.ancho ? 16000 : 9000)) * this.grueso; return [Math.max(2, Math.round(w * d)), Math.max(2, Math.round(h * d)), Math.max(ch * d, Math.min(cel, h * d / 12))]; }
  uniformes(c) { const m = this.m, D = m.din, u = { uRes: [m.W, m.H], uCelda: [m.cw, m.ch], uGrilla: [m.gx, m.gy], uN: [m.N], uT: [m.t], uTg: [K.girar(m.tg, c.ritmo)], uPos: [c.x + D.x, c.y + D.y], uEscala: [c.escala * D.escala], uIncl: [c.inclina], uMouse: D.mouse, uKern: [D.kern], uCapa: [K.CAPAS.indexOf(c.capa)], uAtras: rgb(c.atras), uSon: new Float32Array(64), uHay: [0] };
    for (const k of ['capaInt', 'rayos', 'glitch', 'barrido', ...K.DE_IMAGEN, ...K.ANIMA]) u['u' + k[0].toUpperCase() + k.slice(1)] = [c[k]]; c.c.forEach((h, i) => { u['uC' + i] = rgb(h); }); const d = new Date(), h = d.getHours(), n = d.getMinutes(); u.uHora = [h / 10 | 0, h % 10, n / 10 | 0, n % 10]; if (m.sil) u.uTextoTam = m.sil.tam; return { id: c.escena, u }; }
  dibujar() { if (this.ocupado) { this.pide = true; return; } if (!(this.m.gx > 3 && this.m.gy > 3)) return; /* Recien abierta la pagina el lienzo todavia mide cero: sin celdas no hay halo que armar y ImageData tira error. */ const m = this.m, c = m.cfg, mez = m.previa && m.mz < 1, a = m.previa || c, k = mez ? m.mz : 1, D = m.din, forma = c.escena === 'texto' || c.escena === 'imagen' ? c : mez && (a.escena === 'texto' || a.escena === 'imagen') ? a : null; if (forma) m.silueta(forma);
    const hoja = m.hoja(), nueva = hoja !== this.hoja, fb = rgb(c.fondo), fa = rgb(a.fondo); this.hoja = hoja; this.fondo = fb.map((v, i) => fa[i] + (v - fa[i]) * k); const claro = this.fondo[0] * .3 + this.fondo[1] * .59 + this.fondo[2] * .11 >= .42; this.claro = claro;
    const e = { masc: m.masc ? { id: m.masc.id, l: m.lasMascotas() } : null, esc: this.uniformes(c), previa: mez ? this.uniformes(a) : null, mz: m.mz, gx: m.gx, gy: m.gy, W: m.W, H: m.H, cw: m.cw, ch: m.ch, brillo: (a.brillo + (c.brillo - a.brillo) * k) * D.brillo, zoom: D.zoom, fx: D.foco[0] * m.W, fy: (1 - D.foco[1]) * m.H, claro, atlas: nueva ? hoja : null, tex: forma ? m.sil : null, px: this.libre && this.libre.byteLength === m.W * m.H * 4 ? this.libre : null };
    this.ocupado = true; this.w.postMessage(e, e.px ? [e.px] : []); this.libre = null; }
  llego(d) { this.ocupado = false; if (d.error) { if (!this.aviso) console.warn('respaldo: ' + d.error); this.aviso = 1; } else { const m = this.m, x = this.x, c = this.capa, h = this.hal; if (c.width !== d.W || c.height !== d.H) { c.width = d.W; c.height = d.H; } if (h.width !== d.hw || h.height !== d.hh) { h.width = d.hw; h.height = d.hh; }
      if (m.cv.width !== d.W) m.cv.width = d.W; if (m.cv.height !== d.H) m.cv.height = d.H;
      c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d.px), d.W, d.H), 0, 0); h.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d.halo), d.hw, d.hh), 0, 0); this.libre = d.px; x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgb(${this.fondo.map(v => Math.round(v * 255))})`; x.fillRect(0, 0, d.W, d.H);
      if (!this.claro) { x.globalCompositeOperation = 'lighter'; x.save(); x.translate(0, d.H); x.scale(1, -1); x.imageSmoothingEnabled = true; x.drawImage(h, 0, 0, d.W, d.H); x.restore(); } x.drawImage(c, 0, 0); m.cuadros++; m.primero();
      this.media += (d.ms - this.media) * .2; if (++this.n > 12 && this.media > 55 && this.grueso < 1.8 && !m.o.ancho) { this.grueso *= 1.2; this.n = 0; m.medir(); } }
    const r = this.espera; this.espera = null; r && r(); if (this.pide) { this.pide = false; if (!this.m.activo) this.dibujar(); } }
  cerrar() { this.w.terminate(); }
};
})(typeof window === 'undefined' ? self : window);
