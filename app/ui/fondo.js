// Pagina que se dibuja detras de los iconos. Solo recibe ordenes de la app.
(() => { let m = null, pausa = false, antes = null, r; const c = document.getElementById('c');
const cual = f => (f && f.id && !f.escena ? K3RN_FONDOS.find(x => x.id === f.id) : f) || K3RN_FONDOS[0];
chrome.webview.addEventListener('message', e => { const d = e.data; if (d.t === 'pausa') { pausa = true; m && m.parar(); } else if (d.t === 'sigue') { pausa = false; m && m.andar(); }
  else if (d.t === 'fondo') { const f = K3RN.normalizar(cual(d.fondo)), fps = Math.min(240, Math.max(15, +d.fps || 60)); if (!m) { m = new K3RN.Motor(c, f, { dpr: Math.min(2, Math.sqrt(9e6 / (innerWidth * innerHeight))), fps, fija: true }); window.K3RN_MOTOR = m; m.dibujar(); } else { m.o.fps = fps; if (JSON.stringify(f) !== antes) { const otra = m.cfg.escena !== f.escena; m.poner(f, otra && !pausa ? .8 : 0); } } m.mascota(d.mascota || null); antes = JSON.stringify(f); if (!pausa) m.andar(); } });
addEventListener('resize', () => { clearTimeout(r); r = setTimeout(() => { if (m) { m.medir(); m.dibujar(); } }, 200); }); })();
