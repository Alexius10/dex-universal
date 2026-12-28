// Pruebas de lectura y escritura. Las ROM no van en el repositorio: ROMS dice en qué carpeta están.
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const RAIZ = fileURLToPath(new URL('..', import.meta.url)); export const L = (process.env.SRC ?? RAIZ + 'app/src') + '/lib/', P = RAIZ + 'app/public/', ROMS = process.env.ROMS ?? '/home/claude/roms/';
const { leerRomDS } = await import(L + 'rom/gen5.js'), { resolver } = await import(L + 'datos.js'), { escribirGen5 } = await import(L + 'rom/gen5-escritura.js');
export const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
export const leer = async r => (await leerRomDS(async (o, l) => r.subarray(o, o + l), async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), JSON.parse(fs.readFileSync(P + 'mapas/nombres.json')), async id => cargar(id))).paquete;
export const escribir = (r, b, e) => escribirGen5(r.slice().buffer, b, e);
export const rom = n => new Uint8Array(fs.readFileSync(ROMS + n));
export function cuenta() { let mal = 0; return { ok: (c, t) => { console.log(c ? 'OK' : 'FALLO', t); if (!c) mal++; }, fin: () => { console.log('FALLOS', mal); process.exit(mal ? 1 : 0); } }; }
