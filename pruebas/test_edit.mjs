import fs from 'node:fs';
import { leerSavBW, escribirPokemon, plano, comprobarSumas } from '/home/claude/dex-universal/app/src/lib/sav/bw.js';
import { aplicarCambios, expParaNivel, calcularStats, leerCampos } from '/home/claude/dex-universal/app/src/lib/sav/pk5.js';
const buf = new Uint8Array(fs.readFileSync(process.argv[2]));
const sav = leerSavBW(buf); console.log('sumas mal originales', sav.sumasMal);
const pk = sav.equipo[5];
const base = { ps: 50, ataque: 65, defensa: 107, velocidad: 86, at_esp: 105, def_esp: 107 };
const iv = { ps: 31, ataque: 0, defensa: 31, velocidad: 31, at_esp: 31, def_esp: 31 }, ev = { ps: 4, ataque: 0, defensa: 0, velocidad: 252, at_esp: 252, def_esp: 0 };
const nivel = 70, nat = 10; // timid
const stats = calcularStats(base, iv, ev, nivel, nat);
const nuevo = aplicarCambios(plano(buf, pk.lugar), { nivel, exp: expParaNivel('medio', nivel), naturaleza: nat, iv, ev, mote: 'Bosh♂', conMote: true, movimientos: [247, 521, 261, 85], pp: [15, 20, 15, 15], stats, ps: stats.ps });
const out = escribirPokemon(buf, pk.lugar, nuevo);
console.log('sumas mal tras editar', comprobarSumas(out));
const s2 = leerSavBW(out); const p2 = s2.equipo[5];
console.log(p2.mote, p2.nivel, p2.exp, p2.naturaleza, p2.iv, p2.ev, p2.movimientos, p2.statsGuardados, p2.sumaOk, p2.psActual);
console.log('resto del equipo igual', JSON.stringify(s2.equipo.slice(0,5).map(x=>x.pid))===JSON.stringify(sav.equipo.slice(0,5).map(x=>x.pid)), 'cajas', s2.cajas.flatMap(c=>c.pokemon).length);
let dif=0; for (let i=0;i<buf.length;i++) if (buf[i]!==out[i]) dif++; console.log('bytes cambiados', dif);
fs.writeFileSync('/home/claude/pruebas/editado.sav', out);
