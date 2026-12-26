// Barra de scroll de la portada: letras apagadas en toda la altura y encendidas donde estas. Va en el head para sacar la del sistema
// antes del primer dibujo, asi la pagina no salta de ancho. Con el dedo o en pantallas chicas queda la del equipo.
(() => {
'use strict';
if (!matchMedia('(hover: hover) and (pointer: fine) and (min-width: 821px)').matches) return;
const R = document.documentElement; R.classList.add('riel');
const NOMBRES = { hero: 'Inicio', indice: 'Destacados', galeria: 'Galería', toque: 'Tu texto', imagen: 'Tu imagen', mascotas: 'Mascotas', escenario: 'En tu escritorio', descargar: 'Descargar', dudas: 'Dudas' }, FILA = 12, SIGNOS = '@#%&$8WBM0';
addEventListener('DOMContentLoaded', () => {
  const caja = document.createElement('div'); caja.id = 'riel'; caja.setAttribute('aria-hidden', 'true'); caja.innerHTML = '<pre class="off"></pre><i><pre class="on"></pre></i><b></b>'; document.body.append(caja);
  const [off, per, eti] = caja.children, on = per.firstChild; let vh = 1, tope = 1, alto = 1, secs = [], dada = -1, pedido = 0, agarre = null, nombre = '';
  const lugar = y => Math.min(1, Math.max(0, y / tope)) * (vh - alto);
  const pinta = () => { pedido = 0; const y = lugar(scrollY); if (y === dada) return; dada = y; per.style.transform = `translate3d(0,${y}px,0)`; on.style.transform = `translate3d(0,${-y}px,0)`; eti.style.transform = `translate3d(0,${Math.min(vh - 34, Math.max(4, y + alto / 2 - 16))}px,0)`;
    const m = scrollY + vh * .5; let n = ''; for (const s of secs) if (m >= s.t) n = s.n; if (n !== nombre) eti.textContent = nombre = n; };
  const pide = () => { if (!pedido) pedido = requestAnimationFrame(pinta); };
  const mide = () => { vh = innerHeight; const H = R.scrollHeight; tope = Math.max(1, H - vh); alto = Math.round(Math.max(96, vh * vh / H) / FILA) * FILA; secs = Object.keys(NOMBRES).map(i => [i, document.getElementById(i)]).filter(x => x[1]).map(([i, e]) => ({ n: NOMBRES[i], t: e.getBoundingClientRect().top + scrollY }));
    const filas = Math.ceil(vh / FILA), marcas = new Set(secs.map(s => Math.round((lugar(s.t) + alto / 2) / FILA))); let a = '', b = '', q = 7;
    for (let i = 0; i < filas; i++) { a += (marcas.has(i) ? '---' : i % 2 ? ' . ' : ' : ') + '\n'; for (let j = 0; j < 3; j++) { q = (q * 73 + 41) % 997; b += SIGNOS[q % SIGNOS.length]; } b += '\n'; }
    if (off.textContent !== a) off.textContent = a; if (on.textContent !== b) on.textContent = b; per.style.height = alto + 'px'; caja.style.display = H > vh + 4 ? '' : 'none'; dada = -1; pide(); };
  const lleva = e => scrollTo({ top: (e.clientY - agarre) / Math.max(1, vh - alto) * tope, behavior: 'instant' });
  caja.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); caja.setPointerCapture(e.pointerId); const y = lugar(scrollY); agarre = e.clientY >= y && e.clientY <= y + alto ? e.clientY - y : alto / 2; caja.classList.add('lleva'); lleva(e); });
  caja.addEventListener('pointermove', e => { if (agarre !== null) lleva(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) caja.addEventListener(t, () => { agarre = null; caja.classList.remove('lleva'); });
  addEventListener('scroll', pide, { passive: true }); addEventListener('resize', mide); new ResizeObserver(mide).observe(document.body); mide();
});
})();
