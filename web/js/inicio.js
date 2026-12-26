(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], F = K3RN_FONDOS, por = id => F.find(f => f.id === id);
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), tramo = (p, a, b) => lim((p - a) / (b - a)), suave = x => x * x * (3 - 2 * x), movil = matchMedia('(max-width: 820px)').matches;
// Las animaciones corren siempre, tambien con «efectos de animacion» apagado en Windows. Frenarlas es una decision de la persona: boton Pausar.
let quieto = false; try { quieto = localStorage.getItem('k3rn-quieto') === '1'; } catch { }
const verPausa = () => { document.documentElement.classList.toggle('quieto', quieto); const t = (quieto ? 'Reanudar' : 'Pausar') + ' animaciones'; $$('.pausa').forEach(b => { const s = b.querySelector('span'); if (s) s.textContent = t; else { b.title = t; b.setAttribute('aria-label', t); } }); }; verPausa();
$$('.pausa').forEach(b => { b.onclick = () => { quieto = !quieto; try { localStorage.setItem('k3rn-quieto', quieto ? '1' : '0'); } catch { } verPausa(); if (quieto) mg && mg.parar(); }; });
const estudio = f => '/estudio?f=' + (f.id && por(f.id) ? f.id : '') , enlace = c => '/estudio?c=' + K3RN.codificar(c);

// --- Contenido
// En las fiestas (8 de diciembre a 6 de enero) nieva sobre el titulo y el indice arranca con los navidenos. Despues se apaga solo.
const hoy = new Date(), md = (hoy.getMonth() + 1) * 100 + hoy.getDate(), fiestas = md >= 1208 || md <= 106;
const DEST = [...(fiestas ? ['nevada', 'copas'] : ['eclipse', 'medusas']), 'noche-estrellada', 'horizonte', 'companero', 'faroles', 'memento', 'sakura', 'tormenta', 'pileta', 'gato', 'hilos', 'donut', 'pulsar'].map(por);
const lista = $('#lista'); DEST.forEach(f => { const li = document.createElement('li'); li.textContent = f.nombre; lista.append(li); }); const items = [...lista.children];
$('#indice').style.height = `calc(100vh + ${DEST.length * (movil ? 34 : 48)}vh)`;
const muro = $('#muro'); F.forEach((f, i) => { const a = document.createElement('a'), im = document.createElement('img'), s = document.createElement('span'); a.href = estudio(f); a.dataset.i = i; im.sizes = '(max-width: 820px) 50vw, ' + ([1, 8].includes((i + 1) % 10) ? '50vw' : '25vw'); im.srcset = `/posters/m/${f.id}.webp 600w, /posters/${f.id}.webp 1200w`; im.src = `/posters/${f.id}.webp`; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.width = 960; im.height = 600; s.textContent = f.nombre; a.append(im, s); muro.append(a); });
const tarjetas = [...muro.children]; for (const g of ['Todos', 'Nuevos', ...Object.keys(K3RN_GRUPOS)]) { const b = document.createElement('button'), l = g === 'Nuevos' ? K3RN_NUEVOS : K3RN_GRUPOS[g]; b.type = 'button'; b.textContent = g; b.setAttribute('aria-pressed', !l); b.onclick = () => { $$('#filtros button').forEach(x => x.setAttribute('aria-pressed', x === b)); mirar(null); muro.classList.toggle('pocos', !!l); muro.replaceChildren(...(l ? tarjetas.filter(a => l.includes(F[a.dataset.i].id)) : tarjetas)); medir(); }; $('#filtros').append(b); }
const TINTAS = [['Atardecer', ['#fff573', '#ff9e33', '#ff548f', '#cc9eff']], ['Menta', ['#d0ff8a', '#6be08f', '#1fb8b0', '#1f5fae']], ['Hielo', ['#ffffff', '#9fdcff', '#5a8cff', '#b06bff']], ['Brasa', ['#fff06b', '#ff9a1f', '#ff3d1f', '#8a0f2e']], ['Papel', ['#ffffff', '#e4e4ea', '#b4b4c4', '#70707f']]];
const YM = movil ? .42 : 0, mio = { ...por('hola-mundo'), texto: 'tu nombre', c: TINTAS[0][1], capa: 'puntos', atras: '#3a3a44', x: 0, y: .02, escala: movil ? 1.02 : 1, nombre: 'Mi fondo' }; let mioVer = 0;
TINTAS.forEach(([n, c], i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', n); b.setAttribute('aria-pressed', i === 0); b.style.background = `linear-gradient(135deg,${c})`; b.onclick = () => { $$('.tintas button').forEach(x => x.setAttribute('aria-pressed', x === b)); mio.c = c; mioVer++; }; $('#tintas').append(b); });
if (movil) { $('#t-texto').value = mio.texto = 'hola'; } // en vertical, nueve letras quedan ilegibles
$('#t-texto').oninput = e => { mio.texto = e.target.value.trim() ? e.target.value : 'K3rn'; mioVer++; }; $('#t-giro').oninput = e => { mio.giro = +e.target.value; mioVer++; }; $('#t-dens').oninput = e => { dens = +e.target.value; mio.densidad = dens; mioVer++; };
$('#t-abrir').onclick = e => { e.currentTarget.href = enlace({ ...mio, escala: 1 }); };
{ // Cada sistema recibe su instalador. El iPad dice ser una Mac, pero tiene pantalla tactil; en un celular se ofrece el Estudio.
  const ua = navigator.userAgent, mac = /Macintosh/.test(ua) && navigator.maxTouchPoints < 2, win = /Windows/.test(ua), a = $('a[data-bajar][download]'), otro = $('#otro');
  if (mac) { a.href = '/descargas/K3rn.dmg'; a.textContent = 'Descargar para Mac'; otro.href = '/descargas/K3rn-Setup.exe'; otro.textContent = 'Descargar para Windows'; $('.hero-pie [data-bajar]').textContent = 'Descargar para Mac'; $('#datos-app').textContent = $('#datos-mac').textContent; }
  else if (!win) { a.removeAttribute('download'); a.href = '/estudio'; a.textContent = 'Abrir el Estudio'; $('.hero-pie [data-bajar]').textContent = 'Descargar'; otro.remove(); $('#datos-app').textContent = 'La app es para Windows y Mac. Desde aquí puedes crear tu fondo, copiar el enlace y abrirlo después en tu computadora.'; } }

// --- Motor de fondo
// Escribir un estilo igual al que ya estaba tambien cuesta: se anota el ultimo.
const estilo = (e, k, v) => { const c = e.k3 || (e.k3 = {}); if (c[k] !== v) { c[k] = v; e.style[k] = v; } };
let m = null, dens = 13, clave = ''; const DB = movil ? 15 : 13;
try { m = new K3RN.Motor($('#lienzo'), por('k3rn'), { zoom: true, dpr: movil ? 1.5 : 1.25, densidad: DB, t: 20, tg: 0, alVer: () => { document.documentElement.classList.add('ya'); estilo(m.cv, 'opacity', 1); preparar(); } }); } catch (e) { document.documentElement.classList.add('sin-gl'); console.warn(e.message); }
const HERO = { ...por('k3rn'), ...(fiestas ? { capa: 'nieve', atras: '#8f98b0', capaInt: .34 } : {}), y: movil ? .4 : .13, escala: movil ? .95 : .9 }, CIERRE = { ...HERO, y: movil ? .3 : .15 };
const tinta = c => c.forEach((v, i) => document.documentElement.style.setProperty('--c' + i, v));
function poner(k, cfg, dur) { if (k === clave || !m) return; if (dur > 0 && !m.listo(cfg.escena)) return; clave = k; m.poner(cfg, quieto ? 0 : dur); tinta(cfg.c); }

const sec = Object.fromEntries(['hero', 'indice', 'galeria', 'toque', 'imagen', 'mascotas', 'escenario', 'descargar', 'dudas'].map(i => [i, document.getElementById(i)])); let geo = {}, altoItem = 1, vh = innerHeight, y = scrollY, ys = scrollY, mx = 0, my = 0, tx = 0, ty = 0;
const medir = () => { vh = innerHeight; for (const k in sec) { const r = sec[k].getBoundingClientRect(); geo[k] = { t: r.top + scrollY, h: r.height }; } altoItem = items[0].offsetHeight; m && m.medir(); };
addEventListener('resize', medir); addEventListener('load', medir); document.fonts?.ready.then(medir); new ResizeObserver(medir).observe(document.body); medir();
addEventListener('scroll', () => { y = scrollY; }, { passive: true }); addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2; } }, { passive: true });
const P = k => lim((ys - geo[k].t) / Math.max(1, geo[k].h - vh));
const pie = $('.hero-pie'), f1 = $('#f1'), f2 = $('#f2'), ver = (el, o, d = 0) => { estilo(el, 'opacity', o); estilo(el, 'visibility', o < .01 ? 'hidden' : 'visible'); estilo(el, 'transform', d ? `translateY(${d}px)` : ''); };
let activo = -1;

function cuadro() {
  requestAnimationFrame(cuadro); ys += (y - ys) * (quieto ? 1 : .14); if (Math.abs(y - ys) < .3) ys = y; mx += (tx - mx) * .06; my += (ty - my) * .06;
  const medio = ys + vh * .5, tapado = (ys >= geo.galeria.t && ys + vh <= geo.galeria.t + geo.galeria.h) || (ys >= geo.imagen.t && ys + vh <= geo.escenario.t + geo.escenario.h) || ys >= geo.dudas.t;
  if (m) { (tapado || document.hidden || quieto) ? m.parar() : m.andar(); const D = m.din; D.mouse = [mx * .55, my * .5]; D.x = D.y = 0; D.escala = 1; D.brillo = 1; D.giro = null; let op = 1; const od = m.o.densidad;
    if (medio < geo.indice.t) { // Portada: kerning -> entrar en un caracter -> salir en otro lado
      const p = P('hero'), k = suave(tramo(p, 0, .32)) * .62, z1 = tramo(p, .24, .5), z2 = tramo(p, .66, .9), z = p < .58 ? Math.pow(20, suave(z1)) : Math.pow(20, 1 - suave(z2)); m.o.densidad = DB; D.kern = k; if (p > .3) m.programa(DEST[0].escena); D.zoom = quieto ? 1 : z;
      const N = m.N / m.W * innerWidth, fz = 1.5 / 4.83 * N * HERO.escala, cx = innerWidth / 2, cy = vh / 2 - HERO.y * N; D.foco = p < .58 ? [(cx + (-.48 * (1 + k) + .06) * fz) / innerWidth, (cy - .07 * fz) / vh] : [.5, .53]; if (p < .58) D.mouse = [mx * .55 * (1 - z1), my * .5 * (1 - z1)];
      if (p < .58) poner('hero', HERO, clave === '' || clave === 'horizonte-h' ? 0 : .8); else poner('horizonte-h', por('horizonte'), clave === 'hero' ? 0 : .8);
      op = 1 - .72 * tramo(p, .42, .5) * (1 - tramo(p, .64, .74)); ver(pie, 1 - tramo(p, .05, .16), -80 * tramo(p, .05, .18)); ver(f1, tramo(p, .46, .51) * (1 - tramo(p, .62, .67)), 0); ver(f2, tramo(p, .86, .93), 0); }
    else if (medio < geo.galeria.t + vh * .5) { m.o.densidad = DB; D.zoom = 1; const i = Math.min(DEST.length - 1, Math.floor(P('indice') * DEST.length * .9999)), f = DEST[i]; poner('i-' + f.id, f, .75); D.x = movil ? 0 : (K3RN.ESCENAS[f.escena].tipo === 'modelo' ? .30 : 0);
      if (i !== activo) { activo = i; items.forEach((li, j) => li.classList.toggle('va', j === i)); $('#ficha-dato').textContent = `${F.indexOf(f) + 1} de ${F.length}: ${K3RN.ESCENAS[f.escena].nombre}`; $('#ficha-link').href = estudio(f); for (const j of [i + 1, i + 2]) DEST[j] && m.programa(DEST[j].escena); }
      estilo(lista, 'transform', `translateY(${-(P('indice') * (DEST.length - 1) + .5) * altoItem}px)`); }
    else if (medio < geo.escenario.t + geo.escenario.h * .4) { m.o.densidad = dens; D.zoom = 1; D.y = YM; if (clave.startsWith('mio-') && clave !== 'mio-' + mioVer) { clave = 'mio-' + mioVer; m.poner(mio, 0); tinta(mio.c); } else poner('mio-' + mioVer, mio, .8); if (!m.listo('texto')) m.programa('texto'); }
    else { m.o.densidad = DB; D.zoom = 1; D.kern = quieto ? 0 : 1.1 * (1 - suave(lim((ys + vh * .9 - geo.descargar.t) / (geo.descargar.h * .8)))); poner('cierre', CIERRE, .8); }
    if (m.visto) estilo(m.cv, 'opacity', op); if (od !== m.o.densidad) m.medir(); }
  escenario(); conImagen(); conMascotas();
}

// --- Dos pantallas, un juego y el protector
let m1, m2, paso = -1, gpu = 7; function crearPantallas() { if (m2) return true; if (m2 === false) return false; try { const o = { dpr: 1.25, celdaMin: movil ? 5 : 7, fps: 40 }; m1 = m1 || new K3RN.Motor($('#m1'), por('etiqueta'), { ...o, tg: 0 }); m2 = new K3RN.Motor($('#m2'), por('tormenta'), { ...o, t: 27.9, tg: 0 }); return true; } catch { return m2 = false; } }
function escenario() { const g = geo.escenario, cerca = ys + vh * 1.4 > g.t && ys < g.t + g.h; if (!cerca) { m1 && (m1.parar(), m2.parar()); return; }
  if (!crearPantallas()) return;
  const p = P('escenario'), n = p < .34 ? 0 : p < .68 ? 1 : 2, jugando = n === 1; if (n !== paso) { paso = n; $$('.pasos>div').forEach((d, i) => d.classList.toggle('va', i === n)); $('#juego').classList.toggle('va', jugando); $('#clave').classList.toggle('va', n === 2); m1.poner(por(n === 2 ? 'galaxia' : 'etiqueta'), quieto ? 0 : .7); }
  (jugando || quieto || document.hidden) ? (m1.parar(), m2.parar()) : (m1.andar(), m2.andar()); const meta = jugando ? 0 : 7; gpu += (meta - gpu) * .09; if (Math.abs(meta - gpu) < .4) gpu = meta; const s = Math.round(gpu) + ' %'; if ($('#gpu').textContent !== s) $('#gpu').textContent = s; }

// --- Imagen propia: el mismo conversor del Estudio. Los ejemplos son emojis del sistema, dibujados en un lienzo.
let mi = null, cImg = null; const vista = $('#i-vista'), avisa = t => { $('#i-aviso').textContent = t; }, PRUEBA = $('#i-aviso').textContent;
const cfgImg = (img, nombre) => ({ ...por('etiqueta'), id: undefined, nombre, escena: 'imagen', img, densidad: movil ? 9 : 10, capa: fiestas ? 'nieve' : 'puntos', atras: fiestas ? '#6f7890' : '#33333c', brillo: .45, relieve: .3, volumen: .6, movim: 0 });
function usarImg(fuente, nombre) { let r = { img: null }; try { r = K3RN.convertir(fuente, .14); } catch { } if (!r.img) return avisa('No encontré un objeto en esa imagen. Prueba con otra, mejor si tiene fondo liso.'); cImg = cfgImg(r.img, nombre); if (mi) { mi.poner(cImg, quieto ? 0 : .6); quieto && mi.dibujar(); } return true; }
const deEmoji = e => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 220; x.font = '158px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(e, 110, 116); return c; };
const EJ = [...(fiestas ? [['🎅', 'Papá Noel'], ['🦌', 'Reno']] : [['🦁', 'León'], ['🚀', 'Cohete']]), ['🍕', 'Pizza'], ['🐙', 'Pulpo'], ['🍔', 'Hamburguesa'], ['🐸', 'Rana']], marcar = b => $$('#i-prueba button').forEach(x => x.setAttribute('aria-pressed', x === b));
EJ.forEach(([e, n], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = e; b.setAttribute('aria-label', n); b.setAttribute('aria-pressed', !i); b.onclick = () => { if (usarImg(deEmoji(e), n)) { marcar(b); avisa(PRUEBA); } }; $('#i-prueba').append(b); });
async function deArchivo(f) { if (!f) return; if (!/^image[/]/.test(f.type) || f.size > 40e6) return avisa('Ese archivo no es una imagen que pueda leer.'); avisa('Convirtiendo'); try { const b = await createImageBitmap(f), ok = usarImg(b, f.name.replace(/[.][^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 40) || 'Mi imagen'); b.close(); if (ok) { marcar(null); avisa('Listo. En el Estudio le cambias volumen, colores y movimiento.'); } } catch { avisa('No pude leer esa imagen.'); } }
$('#i-elegir').onclick = () => $('#i-archivo').click(); $('#i-archivo').onchange = e => { deArchivo(e.target.files[0]); e.target.value = ''; };
$('#i-abrir').onclick = () => { if (!cImg && !usarImg(deEmoji(EJ[0][0]), EJ[0][1])) return; try { localStorage.setItem('k3rn-img', JSON.stringify(cImg)); location.href = '/estudio?img'; } catch { location.href = '/estudio?subir'; } };
// Se puede soltar en cualquier parte de la pagina: sin esto, el navegador se iba de la web para abrir el archivo.
addEventListener('dragover', e => { if ([...e.dataTransfer.items].some(i => i.kind === 'file')) { e.preventDefault(); vista.classList.add('encima'); } }); addEventListener('dragleave', e => { if (!e.relatedTarget) vista.classList.remove('encima'); });
addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); vista.classList.remove('encima'); vista.scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' }); deArchivo(f); });
function crearImg() { if (mi) return true; if (mi === false) return false; if (!cImg) usarImg(deEmoji(EJ[0][0]), EJ[0][1]); try { mi = new K3RN.Motor($('#i-lienzo'), cImg || por('regalo'), { dpr: 1.25, celdaMin: 6, fps: 60, t: 27.9, tg: 0 }); mi.dibujar(); return true; } catch { return mi = false; } }
function conImagen() { const g = geo.imagen; if (ys + vh * 1.3 < g.t || ys > g.t + g.h) { mi && mi.parar(); return; } if (mi === false) return;
  if (!crearImg()) return;
  quieto || document.hidden ? mi.parar() : mi.andar(); }
// --- Mascotas: tres monitores de mentira y una que los cruza. Se arma en los ratos libres, como el resto.
let corral = null, bicho = 'medusa'; const PANT = movil ? [{ x: 0, y: 0, ancho: 1920, alto: 1080, fondo: 'pileta' }, { x: 0, y: 1080, ancho: 1920, alto: 1080, fondo: 'noche-estrellada' }] : [{ x: 0, y: 0, ancho: 1080, alto: 1700, fondo: 'charco' }, { x: 1080, y: 180, ancho: 2240, alto: 1260, fondo: 'noche-estrellada' }, { x: 3320, y: 560, ancho: 1500, alto: 940, fondo: 'pileta' }];
Object.entries(K3RN.MASCOTAS).forEach(([i, x]) => { const b = document.createElement('button'); b.type = 'button'; const g = document.createElement('img'); g.src = '/posters/mascotas/' + i + '.webp'; g.alt = ''; g.loading = 'lazy'; g.width = g.height = 72; b.append(g, x.nombre); b.setAttribute('aria-pressed', i === bicho); b.onclick = () => { bicho = i; $$('#bichos button').forEach(y => y.setAttribute('aria-pressed', y === b)); corral && corral.mascota({ ids: [i] }); }; $('#bichos').append(b); });
// Firefox compila en el mismo hilo que mueve la pagina, medio segundo por fondo: ahi se espera a que el scroll este quieto.
let movio = 0; addEventListener('scroll', () => { movio = performance.now(); }, { passive: true }); const enMarcha = () => !!m && !m.cpu && !m.par && performance.now() - movio < 450;
function crearCorral() { if (corral) return; corral = K3RN_CORRAL($('#corral'), { fps: 40, aumento: movil ? 1.9 : 1.7, espera: enMarcha }); corral.mascota({ ids: [bicho] }); corral.pantallas(PANT.map(p => ({ ...p, fondo: por(p.fondo) }))); }
function conMascotas() { const g = geo.mascotas; if (ys + vh * 1.15 < g.t || ys > g.t + g.h) { corral && corral.parar(); return; } if (!corral) { if (Math.abs(y - ys) > 40) return; crearCorral(); } quieto || document.hidden ? corral.parar() : corral.andar(); }
// Todo lo de mas abajo se arma de a una cosa, en los ratos libres y apenas se ve la portada. Antes se armaba al llegar
// con el scroll y la pagina se congelaba hasta un segundo.
function preparar() { if (m.cpu) return; const libre = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 60), listo = x => x && (x.visto || x.cpu);
  const pasos = [...DEST.slice(0, 3).map(f => () => { m.programa(f.escena); return () => m.listo(f.escena); }), () => { m.programa('texto'); return () => m.listo('texto'); }, () => { m.silueta(mio); }, () => { if (!cImg) usarImg(deEmoji(EJ[0][0]), EJ[0][1]); }, () => { crearImg(); return () => !mi || listo(mi); }, () => { crearPantallas(); m1 && m1.dibujar(); return () => !m1 || listo(m1); }, () => { m2 && m2.dibujar(); return () => !m2 || listo(m2); }, () => { const t = Date.now(); crearCorral(); return () => corral.listo || Date.now() - t > 9000; }, ...DEST.slice(3).map(f => () => { m.programa(f.escena); return () => m.listo(f.escena); })];
  const sigue = () => { if (enMarcha()) { setTimeout(sigue, 200); return; } const p = pasos.shift(); if (!p) return; let ok; try { ok = p(); } catch { } const mira = () => (!ok || ok() ? (m.par ? libre(sigue) : setTimeout(() => libre(sigue), 350)) : setTimeout(mira, 60)); mira(); }; libre(sigue); }
requestAnimationFrame(cuadro);

// --- Galeria: un unico motor que salta a la tarjeta que se esta mirando
// Mientras la pagina se mueve no arranca ninguno: con el mouse quieto y la rueda girando pasan decenas de tarjetas por debajo, y
// cada una compilaba su fondo (diez segundos trabada en una pasada). Al frenar, se anima la que quedo bajo el mouse.
let mg, en = null, esp, rueda = 0, px = -1, py = -1, tacto = null;
const mostrar = k => { k.cv.style.opacity = 1; };
const mirar = a => { clearTimeout(esp); if (a === en) { if (en && mg && !quieto) mg.andar(); return; } if (en) { en = null; if (mg) { mg.parar(); mg.cv.remove(); } } if (!a) return;
  esp = setTimeout(() => { en = a; const f = F[a.dataset.i]; try {
    // El poster queda a la vista hasta que el fondo tiene su primer cuadro: nunca se ve un hueco negro.
    if (!mg) { const c = document.createElement('canvas'); c.style.opacity = 0; a.insertBefore(c, a.lastChild); mg = new K3RN.Motor(c, f, { dpr: 1.25, celdaMin: 6, fps: 50, t: 27.9, tg: .35, guarda: 8, alVer: mostrar }); mg.dibujar(); }
    else { mg.cv.style.opacity = 0; mg.visto = false; a.insertBefore(mg.cv, a.lastChild); mg.t = 27.9; mg.tg = .35; mg.poner(f, 0); }
    if (!quieto) mg.andar(); } catch { } }, 90); };
const bajoMouse = () => { if (tacto) return tacto; const e = px < 0 ? null : document.elementFromPoint(px, py); return e ? e.closest('#muro a') : null; };
addEventListener('scroll', () => { clearTimeout(rueda); clearTimeout(esp); if (en && mg) mg.parar(); rueda = setTimeout(() => { rueda = 0; mirar(bajoMouse()); }, 170); }, { passive: true });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { px = e.clientX; py = e.clientY; } }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { px = -1; });
muro.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && !rueda) mirar(e.target.closest('a')); }); muro.addEventListener('pointerleave', () => { if (!rueda) mirar(null); }); muro.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) mirar(e.target.closest('a')); });
if (matchMedia('(hover: none)').matches) { const io = new IntersectionObserver(v => { for (const x of v) { if (x.isIntersecting) tacto = x.target; else if (tacto === x.target) tacto = null; } }, { rootMargin: '-46% 0px -46% 0px' }); $$('#muro a').forEach(a => io.observe(a)); }
window.__k = { get m() { return m; }, get mg() { return mg; }, get corral() { return corral; }, geo };
})();

// macOS bloquea la primera apertura sin explicar como seguir: los pasos aparecen junto con la descarga.
{ const d = document.querySelector('#pasos-mac'), abre = () => d.showModal(); document.querySelectorAll('a[href$="K3rn.dmg"]').forEach(a => a.addEventListener('click', () => setTimeout(abre, 400))); document.querySelector('#ver-pasos').onclick = abre; document.querySelector('#pm-cerrar').onclick = () => d.close();
  document.querySelector('#pm-copiar').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(document.querySelector('#pm-orden').textContent); b.textContent = 'Copiado'; } catch { getSelection().selectAllChildren(document.querySelector('#pm-orden')); b.textContent = 'Cópialo a mano'; } setTimeout(() => { b.textContent = 'Copiar'; }, 2500); }; }
