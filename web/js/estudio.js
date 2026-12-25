(() => { 'use strict'; const $ = i => document.getElementById(i), K = K3RN, F = K3RN_FONDOS, q = new URLSearchParams(location.search);
const borrador = () => { try { return JSON.parse(localStorage.getItem('k3rn-img')); } catch { return null; } };
let cfg = (q.has('img') && borrador()) || (q.get('c') && K.decodificar(q.get('c'))) || F.find(f => f.id === q.get('f')) || F[0]; const partida = F.find(f => f.id === q.get('f'))?.id || (q.get('c') || q.has('img') ? '' : F[0].id); cfg = K.normalizar(cfg);
const base = $('base'); base.append(new Option('Fondo propio', '')); F.forEach(f => base.append(new Option(f.nombre, f.id))); base.value = partida;
let m; try { m = new K.Motor($('vista'), cfg, { dpr: 1.5, t: 27.9, tg: .1, celdaMin: 8 }); m.dibujar(); } catch { $('aviso').textContent = 'Tu navegador no puede mostrar el fondo. Prueba con una versión más nueva.'; }
// Mismo boton y misma memoria que la portada.
let quieto = false; try { quieto = localStorage.getItem('k3rn-quieto') === '1'; } catch { } const marcha = () => { $('pausa').textContent = quieto ? 'Reanudar' : 'Pausar'; m && (quieto || document.hidden ? m.parar() : m.andar()); }; $('pausa').onclick = () => { quieto = !quieto; try { localStorage.setItem('k3rn-quieto', quieto ? '1' : '0'); } catch { } marcha(); }; marcha();
new ResizeObserver(() => { if (m) { m.medir(); m.dibujar(); } }).observe($('vista')); document.addEventListener('visibilitychange', marcha);
const pila = []; let ultima = '', tUrl; const recordar = k => { if (k !== ultima || k === '*') { pila.push(cfg); if (pila.length > 60) pila.shift(); $('deshacer').disabled = false; } ultima = k; clearTimeout(recordar.t); recordar.t = setTimeout(() => { ultima = ''; }, 700); };
const panel = K3RN_PANEL($('panel'), (c, k) => { recordar(k); poner({ ...c, nombre: k === '*' ? c.nombre : cfg.nombre }, k === '*' || k === 'escena' ? .6 : 0); });
function poner(c, dur = 0) { cfg = K.normalizar(c); m && m.poner(cfg, dur); panel.poner(cfg); if (document.activeElement !== $('nombre')) $('nombre').value = cfg.nombre; clearTimeout(tUrl); tUrl = setTimeout(() => { // una imagen no entra en un enlace: el borrador queda en este navegador
    if (cfg.img) try { localStorage.setItem('k3rn-img', JSON.stringify(cfg)); } catch { } history.replaceState(null, '', cfg.img ? '/estudio?img' : '/estudio?c=' + K.codificar(cfg)); }, 300); $('abrir').href = cfg.img ? '#' : 'k3rn://fondo/' + K.codificar(cfg); }
poner(cfg); base.onchange = () => { const f = F.find(f => f.id === base.value); if (f) { recordar('*'); poner(f, .7); } };
$('azar').onclick = () => panel.azar(); $('tonos').onclick = () => panel.tonos(); $('deshacer').onclick = () => { const c = pila.pop(); ultima = ''; if (c) poner(c, .3); $('deshacer').disabled = !pila.length; }; $('nombre').oninput = e => { recordar('nombre'); poner({ ...cfg, nombre: e.target.value }); };
let tA; const avisar = (t, ms = 6000) => { $('aviso').textContent = t; clearTimeout(tA); tA = setTimeout(() => { $('aviso').textContent = ''; }, ms); };
const bajar = (b, n) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }, nom = () => cfg.nombre.replace(/[^\p{L}\p{N} _.-]/gu, '').trim() || 'fondo';
$('archivo').onclick = () => { bajar(new Blob([JSON.stringify({ k3rn: 1, fondos: [cfg] }, null, 1)], { type: 'application/json' }), nom() + '.k3rn'); avisar('Archivo guardado. Ábrelo con doble clic.'); };
$('copiar').onclick = async () => { if (cfg.img) return avisar('La imagen no entra en un enlace. Comparte el archivo .k3rn.'); try { await navigator.clipboard.writeText(location.origin + '/estudio?c=' + K.codificar(cfg)); avisar('Enlace copiado'); } catch { avisar('No pude copiar: el enlace está en la barra de direcciones.'); } };
$('png').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { bajar(await K.foto(cfg, 3840, 2160, m ? m.t : 27.9, m ? m.tg : .3), nom() + ' 4K.png'); avisar('Imagen guardada'); } catch { avisar('No pude generar la imagen en este equipo.'); } b.disabled = false; };
$('video').onclick = async e => { const b = e.currentTarget, t0 = b.textContent, tipo = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)); if (!tipo) return avisar('Tu navegador no puede grabar video.');
  b.disabled = true; const c = document.createElement('canvas'); let r; try { r = new K.Motor(c, cfg, { ancho: 1920, alto: 1080, fps: 60, t: m ? m.t : 27.9, tg: m ? m.tg : 0 }); } catch { b.disabled = false; return avisar('No pude iniciar la grabación.'); }
  const g = new MediaRecorder(c.captureStream(60), { mimeType: tipo, videoBitsPerSecond: 24e6 }), p = []; g.ondataavailable = x => p.push(x.data); g.onstop = () => { r.destruir(); bajar(new Blob(p, { type: tipo }), nom() + (tipo.includes('mp4') ? '.mp4' : '.webm')); b.disabled = false; b.textContent = t0; marcha(); avisar('Video guardado'); };
  m && m.parar(); r.andar(); g.start(500); for (let i = 10; i > 0; i--) { b.textContent = `Grabando, ${i} s`; await new Promise(x => setTimeout(x, 1000)); } g.stop(); };
$('subir').onclick = () => panel.elegirImg(); if (q.has('subir')) $('subir').focus();
// La web no puede saber si la app se abrio: el navegador pregunta primero. Por eso se ofrece la descarga al lado y no en un cartel que tape.
const abriendo = () => { avisar('Abriendo K3rn. ¿No pasó nada?', 12000); const a = document.createElement('a'); a.href = '/#descargar'; a.textContent = 'Descarga la app'; $('aviso').append(a); };
$('abrir').onclick = async e => { if (!cfg.img) return abriendo(); e.preventDefault();
  // Una imagen pesa 43 KB y Windows corta los enlaces en 2 KB: va por el portapapeles y el enlace solo le avisa a la app que la tome.
  try { await navigator.clipboard.writeText('K3RN1:' + JSON.stringify({ k3rn: 1, fondos: [cfg] })); } catch { $('archivo').click(); return avisar('Tu navegador no me dejó pasarlo directo. Se descargó el archivo: ábrelo con doble clic.'); }
  abriendo(); location.href = 'k3rn://pegar'; };
$('nombre').onblur = () => { $('nombre').value = cfg.nombre; };
})();
