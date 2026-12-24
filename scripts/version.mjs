// node scripts/version.mjs 1.2.0            pone la version en las dos apps
// node scripts/version.mjs sello win|mac    anota en web/version.json la huella del instalador que se va a publicar
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const r = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), lee = f => fs.readFileSync(path.join(r, f), 'utf8'), pon = (f, s) => fs.writeFileSync(path.join(r, f), s), [a, b] = process.argv.slice(2);
if (a === 'sello') { const f = { win: 'K3rn-Setup.exe', mac: 'K3rn.dmg' }[b]; if (!f) throw Error('sello win|mac'); const d = fs.readFileSync(path.join(r, 'web/descargas', f)); let j = {}; try { j = JSON.parse(lee('web/version.json')); } catch { }
  j[b] = { version: lee('app/instalador.nsi').match(/"FileVersion" "([\d.]+)"/)[1], archivo: f, sha256: crypto.createHash('sha256').update(d).digest('hex') }; pon('web/version.json', JSON.stringify(j, null, 2) + '\n'); console.log(b, j[b].version, j[b].sha256.slice(0, 12)); }
else { if (!/^\d+\.\d+\.\d+$/.test(a)) throw Error('version x.y.z'); const c = (f, ...p) => { let s = lee(f); for (const [re, x] of p) { if (!re.test(s)) throw Error(f + ' ' + re); s = s.replace(re, x); } pon(f, s); };
  c('app/instalador.nsi', [/VIProductVersion "[\d.]+"/, `VIProductVersion "${a}.0"`], [/"FileVersion" "[\d.]+"/, `"FileVersion" "${a}"`], [/"DisplayVersion" "[\d.]+"/, `"DisplayVersion" "${a}"`]); c('app/K3rn.cs', [/AssemblyVersion\("[\d.]+"\)/, `AssemblyVersion("${a}.0")`]);
  c('mac/Info.plist', [/(ShortVersionString<\/key><string>)[\d.]+/, '$1' + a], [/(CFBundleVersion<\/key><string>)[\d.]+/, '$1' + a]); console.log('version', a); }
