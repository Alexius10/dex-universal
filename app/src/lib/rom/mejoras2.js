// Mejoras pequeñas del juego para Cristal (v0.53 en adelante).
//
// Correr con B (v0.53): en DoPlayerMovement, el paso normal a pie («.walk: ld a,STEP_WALK / call .DoStep / scf / ret»)
// pasa a «call stub / scf / ret». El stub lee wCurInput: con B pulsado usa la velocidad de la bici (STEP_BIKE), si no la
// normal, y salta a .DoStep. No afecta a la bici, al surf ni al hielo. El stub va al espacio libre del mismo banco.

const BANCO = 0x4000;
const W_INPUT = [0x3e, 0xd0]; // wCurInput (igual en la versión española)
const STEP_WALK = 1, STEP_BIKE = 2, STEP_ICE = 4, B_BOTON = 0x02;
const _ = null;

function todos(d, patron, desde = 0, hasta = d.length) {
  const r = [];
  fuera: for (let i = desde; i <= hasta - patron.length; i++) {
    for (let j = 0; j < patron.length; j++) if (patron[j] != null && d[i + j] !== patron[j]) continue fuera;
    r.push(i);
  }
  return r;
}
const dir = o => (o % BANCO) + 0x4000;

/** .fast / .walk / .ice de DoPlayerMovement. { andar, doStep, parcheado } o null */
export function localizarCorrer2(d) {
  const orig = todos(d, [0x3e, STEP_BIKE, 0xcd, _, _, 0x37, 0xc9, 0x3e, STEP_WALK, 0xcd, _, _, 0x37, 0xc9, 0x3e, STEP_ICE, 0xcd]);
  const parch = todos(d, [0x3e, STEP_BIKE, 0xcd, _, _, 0x37, 0xc9, 0xcd, _, _, 0x37, 0xc9, 0x00, 0x00, 0x3e, STEP_ICE, 0xcd]);
  if (orig.length + parch.length !== 1) return null;
  const o = (orig[0] ?? parch[0]);
  const doStep = [d[o + 3], d[o + 4]];
  // .DoStep tiene que ser la misma rutina en los tres
  if (d[o + 17] !== doStep[0] || d[o + 18] !== doStep[1]) return null;
  return { andar: o + 7, doStep, parcheado: !!parch.length };
}

export const leerCorrer2 = d => !!localizarCorrer2(d)?.parcheado;

export function escribirCorrer2(d, loc, poner, reservar) {
  if (loc.parcheado) return;
  const stub = [0xfa, ...W_INPUT, 0xe6, B_BOTON, 0x3e, STEP_WALK, 0x28, 0x02, 0x3e, STEP_BIKE, 0xc3, ...loc.doStep];
  const p = reservar(loc.andar >> 14, stub.length), a = dir(p);
  poner(p, stub);
  poner(loc.andar, [0xcd, a & 255, a >> 8, 0x37, 0xc9, 0x00, 0x00]);
}
