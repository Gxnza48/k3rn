// Genera las imagenes de la galeria y la de compartir (og.jpg). Hace falta despues de tocar motor/ o fondos.js.
// Uso: npm i --no-save puppeteer-core, node scripts/servir.mjs en otra terminal, node scripts/posters.mjs [id ...]
import p from 'puppeteer-core'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const sale = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web', 'posters'), pide = process.argv.slice(2);
const b = await p.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] }), g = await b.newPage(); await g.goto('http://127.0.0.1:4173/estudio');
const foto = (id, w, h, tipo) => g.evaluate(async (id, w, h, tipo) => { const f = K3RN_FONDOS.find(f => f.id === id), T = { prompt: 28.9, hora: 28 }, k = await K3RN.foto({ ...f, densidad: Math.max(f.densidad, 16) }, w, h, T[id] || 27.9, id === 'etiqueta' || id === 'k3rn' ? 0 : .35, tipo); return new Promise(r => { const l = new FileReader(); l.onload = () => r(l.result.split(',')[1]); l.readAsDataURL(k); }); }, id, w, h, tipo);
const guarda = async (n, ...a) => fs.writeFileSync(path.join(sale, n), Buffer.from(await foto(...a), 'base64'));
for (const id of pide.length ? pide.filter(x => x !== 'og') : await g.evaluate(() => K3RN_FONDOS.map(f => f.id))) await guarda(id + '.webp', id, 1200, 750, 'image/webp');
if (!pide.length || pide.includes('og')) await guarda('og.jpg', 'k3rn', 1200, 630, 'image/jpeg'); await b.close();
