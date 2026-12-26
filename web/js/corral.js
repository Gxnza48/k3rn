// Maqueta de las pantallas con sus fondos y una mascota suelta que las cruza. La usan la portada y la app (ahi, con tus monitores).
// Cada pantalla es un motor aparte, igual que en el escritorio: si aca la mascota cruza bien, alla tambien.
window.K3RN_CORRAL = function (cont, o = {}) {
  const K = window.K3RN; let ps = [], ms = [], masc = null, anda = false; const cada = f => ms.forEach((m, i) => m && f(m, i));
  const suelta1 = (m, i) => m.mascota(masc && { ...masc, pantallas: ps.map(p => [p.x, p.y, p.ancho, p.alto, p.y + p.alto * .985]), claves: ps.map(p => p.id), yo: i, cada: 0, aumento: o.aumento || 2.1 }), suelta = () => cada(suelta1), marcha = () => cada(m => { if (!anda) m.parar(); else m.andar(); });
  // De a una pantalla, cuando la anterior ya se ve: las tres compilando juntas clavaban Firefox dos segundos.
  let turno = 0; const lista1 = m => !m || m.cpu || (m.visto && (!m.masc || m.masc.ids.every(i => m.listo(i))));
  function arma(i, t) { if (t !== turno || i >= ps.length) return; if (o.espera && o.espera()) { setTimeout(() => arma(i, t), 150); return; } let m = null; try { m = new K.Motor(cont.children[i].firstChild, ps[i].fondo, { dpr: 1.5, celdaMin: 5, fps: o.fps || 40, t: 27.9, tg: .3 }); } catch { } ms[i] = m; if (m) { suelta1(m, i); if (anda) m.andar(); else m.dibujar(); } const desde = Date.now(), mira = () => t !== turno ? 0 : lista1(m) || Date.now() - desde > 5000 ? setTimeout(() => arma(i + 1, t), 120) : setTimeout(mira, 60); mira(); }
  // lista: [{ x, y, ancho, alto, fondo }] en pixeles reales. Si las medidas no cambiaron, solo se cambian los fondos.
  function pantallas(lista) { const medida = l => JSON.stringify(l.map(p => [p.x, p.y, p.ancho, p.alto])), igual = medida(lista) === medida(ps); ps = lista;
    if (!igual) { cada(m => m.destruir()); const x0 = Math.min(...ps.map(p => p.x)), y0 = Math.min(...ps.map(p => p.y)), W = Math.max(...ps.map(p => p.x + p.ancho)) - x0, H = Math.max(...ps.map(p => p.y + p.alto)) - y0; cont.style.setProperty('--w', W); cont.style.setProperty('--h', H);
      cont.replaceChildren(...ps.map(p => { const d = document.createElement('div'), c = document.createElement('canvas'); d.style.cssText = `left:${(p.x - x0) / W * 100}%;top:${(p.y - y0) / H * 100}%;width:${p.ancho / W * 100}%;height:${p.alto / H * 100}%`; d.append(c); return d; }));
      ms = ps.map(() => null); arma(0, ++turno); }
    else cada((m, i) => { const f = K.normalizar(ps[i].fondo); if (JSON.stringify(f) !== JSON.stringify(m.cfg)) m.poner(f, 0); }); }
  new ResizeObserver(() => cada(m => { m.medir(); if (!anda) m.dibujar(); })).observe(cont);
  return { pantallas, mascota(x) { masc = x; suelta(); if (!anda) cada(m => m.dibujar()); }, andar() { if (!anda) { anda = true; marcha(); } }, parar() { if (anda) { anda = false; marcha(); } }, get motores() { return ms; }, get listo() { return ms.length > 0 && ms.every(m => m && lista1(m)); } };
};
