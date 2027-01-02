// v2.07: editor de partidas. Reconoce de qué juego es un .sav y reparte el trabajo: cada familia de juegos tiene su módulo, todos con las mismas funciones.
import * as g5 from './bw.js'; import * as g4 from './gen4.js'; import * as g3 from './gen3.js';
import * as p5 from './pk5.js'; import * as p4 from './pk4.js'; import * as p3 from './pk3.js';
import { huevoPK5 } from './huevos.js';

/** Lo que cambia entre generaciones en un Pokémon suelto. bitHab: de dónde sale cuál de sus dos habilidades tiene; natEnPID: la naturaleza va en el número de personalidad; habGuardada: no se guarda la habilidad, solo cuál de las dos (numHab) */
const sinForma = n => n.replace(/ \(.*\)$/, ''); // «Rotom (Forma Calor)» se llama Rotom en el juego
const PK = {
  3: { leerCampos: p3.leerCampos3, aplicarCambios: p3.aplicarCambios3, aplicarIdentidad: p3.aplicarIdentidad3, generarPID: p3.generarPID3, plantillaNueva: p3.plantillaNueva3, completar: p3.completarPK3, leerArchivo: p3.leerArchivoPK3, huevo: p3.huevoPK3,
    ext: 'pk3', nombreEspecie: n => sinForma(n).toUpperCase().replaceAll("'", '’'), bitHab: (pid, pk) => pk?.numHab ?? pid & 1, natEnPID: true, habGuardada: true, tamCaja: 80, tamEquipo: 100, maxEspecie: 411 },
  4: { leerCampos: p4.leerCampos4, aplicarCambios: p4.aplicarCambios4, aplicarIdentidad: p4.aplicarIdentidad4, generarPID: p4.generarPID4, plantillaNueva: p4.plantillaNueva4, completar: p4.completarPK4, leerArchivo: p4.leerArchivoPK4, huevo: p4.huevoPK4,
    ext: 'pk4', nombreEspecie: n => sinForma(n).toUpperCase(), bitHab: pid => pid & 1, natEnPID: true, tamCaja: 136, tamEquipo: 236, maxEspecie: 493 },
  5: { leerCampos: p5.leerCampos, aplicarCambios: p5.aplicarCambios, aplicarIdentidad: p5.aplicarIdentidad, generarPID: p5.generarPID, plantillaNueva: p5.plantillaNueva, completar: p5.completarPK5, leerArchivo: p5.leerArchivoPK5, huevo: huevoPK5,
    ext: 'pk5', nombreEspecie: sinForma, bitHab: pid => (pid >>> 16) & 1, natEnPID: false, tamCaja: 136, tamEquipo: 220, maxEspecie: 649 },
};
/** habHuevo: un Huevo puede nacer con cualquier habilidad. pasosHuevo: cada cuántos pasos puede eclosionar uno. balls: [valor en el Pokémon, objeto] */
const BALLS = Array.from({ length: 16 }, (_, i) => [i + 1, i + 1]);
const FAMILIA = {
  3: { gen: 3, m: { ...g3 }, pk: PK[3], dineroMax: g3.DINERO_MAX3, habHuevo: false, pasosHuevo: 255, balls: BALLS.slice(0, 12) },
  4: { gen: 4, m: { ...g4 }, pk: PK[4], dineroMax: g4.DINERO_MAX4, habHuevo: false, pasosHuevo: 255, balls: BALLS },
  5: { gen: 5, m: { ...g5, leerSav: g5.leerSavBW }, pk: PK[5], dineroMax: g5.DINERO_MAX, habHuevo: true, pasosHuevo: 256, balls: [...BALLS, [25, 576]] },
};
const con = (gen, F) => Object.fromEntries(Object.values(F).map(f => [f.clave, { ...f, gen }]));
/** Juegos cuyas partidas se pueden editar: clave → { nombre, oficial, gen… } */
export const FORMATOS = { ...con(3, g3.FORMATOS3), ...con(4, g4.FORMATOS4), ...con(5, g5.FORMATOS) };
const visto = new WeakMap();
function familia(buf) {
  let F = visto.get(buf); if (F) return F;
  F = g3.reconoce3(buf) ? FAMILIA[3] : g4.reconoce4(buf) ? FAMILIA[4] : buf.length >= 0x80000 && g5.formatoDe(buf) ? FAMILIA[5] : null;
  if (!F) throw new Error('Este archivo no es una partida de Rubí, Zafiro, Esmeralda, Diamante, Perla, Platino, HeartGold, SoulSilver, Negro, Blanco, Negro 2 o Blanco 2, o está dañado. No se puede editar con seguridad.');
  visto.set(buf, F); return F;
}
/** Todo lo de la partida más lo que necesita la pantalla: gen, tope de dinero, Balls… */
export function leerPartida(buf) {
  const s = buf instanceof Uint8Array ? buf : new Uint8Array(buf), F = familia(s), { gen, dineroMax, habHuevo, pasosHuevo, balls, pk } = F;
  return { sinObjetos: [], balls, nombreEspecie: pk.nombreEspecie, ...F.m.leerSav(s), gen, dineroMax, habHuevo, pasosHuevo, ext: pk.ext, natEnPID: pk.natEnPID };
}
export const pkDe = buf => familia(buf).pk;
const reparte = q => (buf, ...a) => familia(buf).m[q](buf, ...a);
export const leerMochilaDe = reparte('leerMochila'), plano = reparte('plano'), tamEquipo = reparte('tamEquipo'), huecosCaja = reparte('huecosCaja'), cajasVacias = reparte('cajasVacias'), datosEntrenador = reparte('datosEntrenador'), escribirPokemon = reparte('escribirPokemon'),
  escribirMochila = reparte('escribirMochila'), escribirDinero = reparte('escribirDinero'), anadirAlEquipo = reparte('anadirAlEquipo'), escribirCajas = reparte('escribirCajas'), vaciarCajaHuevos = reparte('vaciarCajaHuevos'), moverPk = reparte('moverPk'),
  soltarPk = reparte('soltarPk'), dejarPk = reparte('dejarPk'), primerHueco = reparte('primerHueco'), nombrarCaja = reparte('nombrarCaja');
