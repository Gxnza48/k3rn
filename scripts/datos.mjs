// Pasa el motor web a un JSON que lee la app nativa: los shaders y los fondos se escriben una sola vez, en web/motor.
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const r = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web', 'motor'), w = {}; vm.createContext(w); w.window = w;
for (const f of ['escenas', 'mascotas', 'k3rn', 'fondos']) vm.runInContext(fs.readFileSync(path.join(r, f + '.js'), 'utf8'), w);
const enG = Object.values(w.K3RN_GRUPOS).flat().sort().join(), todos = w.K3RN_FONDOS.map(f => f.id).sort().join(); if (enG !== todos) throw Error('grupos y fondos no coinciden'); if (w.K3RN_NUEVOS.some(i => !w.K3RN_FONDOS.some(f => f.id === i))) throw Error('hay un nuevo que no existe');
const K = w.K3RN, escenas = {}; for (const id in K.ESCENAS) escenas[id] = K.fuente(id);
fs.writeFileSync(process.argv[2], JSON.stringify(process.argv[3] === 'ids' ? w.K3RN_FONDOS.map(f => f.id) : process.argv[3] === 'grupos' ? w.K3RN_GRUPOS : { base: K.BASE, rango: K.RANGO, capas: K.CAPAS, letras: K.LETRAS, pases: K.PASES, escenas, mascotas: Object.fromEntries(Object.entries(K.MASCOTAS).map(([i, m]) => [i, { camina: m.camina, tam: m.tam || 1, c: m.c, fuente: K.fuente('@' + i) }])), grupos: w.K3RN_GRUPOS, fondos: w.K3RN_FONDOS.map(f => ({ ...K.normalizar(f), id: f.id })) }));
