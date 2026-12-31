// v1.86: guiones de Negro y Blanco. Cada orden es un número (u16) seguido de sus datos; TAM dice cuántos bytes ocupan los de cada una
// (sacado del código que las ejecuta, overlays 10 y 21, y comprobado leyendo todos los guiones). Con esto un guion se lee de principio a fin,
// y los sitios que se cambian se buscan por la orden, nunca por el número del Pokémon o del objeto.
import { u16, u32 } from './nds.js';

const TAM = [
  '000240222220000022442522244220455222244444444400000244023082a80040040602cc3013633333333333335433333360464c422a24a684028026286824',
  '204226866-42020---4482242--4--0202422420020407760078066664442488a680a02020242222442244224260a44622202442422200222244444242244644',
  '24440626486684i66644464466866224448i4088242628620022004262220000000m2042g4000464240242204082020220004203255822402002222060022004',
  '222022222200222g22222204224220222222200448820000000-',
  '00000440244603004260040402460206002242424446822246664488ae444408006c00026440222242242884884680264422221140208c822628442444042244',
  '424622440440224424284842240006042c6002a8c2000',
].join('');
// v1.97: Negro 2 y Blanco 2 (overlays 12 y 36). Desde la 1000, las órdenes cambian con el sitio: «ext» trae las del mapa del guion
export const B2W2 = { tam: [
  '000240222220000022442522244220455222244444444400000244023082a80040040602cc3013633333333333335433333360464c422a24a68402802628682420',
  '4226866-4202022-4482242--4--0202422420020407760078066664442488a680a02020242222442244224260a446222024424-22002222444442422446442444',
  '0628486684i66644464466866224448i408824262862002-0-4262220000000m2042g4000464240244220202200042032558224---0-2-2-6002200422--------',
  '02----422222-----2202222---82000000-000004402446-----------402480206002244846664488a8446408006c00026440222242242884884680264422221',
  '140208c82262844244404224442462244-44-224424284842240006042---22a8c20004ca421------2062-2--42422020--333--442054060484644----46----',
  '40--22122240083331--424200020200--0-2222444442002042a-4-220200--22---8020424-424246222-0-0-80-44c--442-24',
].join(''), ext: { 854: '02222060-0200c600', 426: '02222060-0200c600', 1208: '02222060-0200c600', 1106: '242222422', 1126: '242222422' } }; // el principio, la Torre Duodraco, el Boquete Gigante y dos cubiertas de la Fragata Plasma
const SALTO = { 0x1e: 0, 0x1f: 1, 0x04: 0, 0x20: 1 }, FIN = new Set([2, 5, 0x1e]);

/** Dónde empieza cada guion del archivo */
export function entradas5(d) {
  const r = []; let tope = d.length; // la lista acaba en 0xFD13 o, si no está, donde empieza el primer guion
  for (let o = 0; o + 4 <= tope && u16(d, o) !== 0xfd13; o += 4) { const p = o + 4 + (u32(d, o) | 0); r.push(p); if (p < tope) tope = p; }
  return r;
}
/** Órdenes del archivo, por orden de posición: [{ o, c, a }] (a: dónde empiezan sus datos). null si algo no se entiende. J: B2W2 y n, el número de archivo */
export function ordenes5(d, J = null, n = -1) {
  const tam = J ? c => (c < 1000 ? J.tam[c] : J.ext[n]?.[c - 1000]) : c => TAM[c];
  if (!d || d.length < 8) return null;
  const pend = entradas5(d), I = new Map();
  while (pend.length) {
    let o = pend.pop();
    while (!I.has(o)) {
      if (!(o >= 0 && o + 2 <= d.length)) return null;
      const c = u16(d, o), z = parseInt(tam(c) ?? '-', 36), a = o + 2, q = a + z;
      if (!(z >= 0) || q > d.length) return null;
      I.set(o, { o, c, a });
      if (c in SALTO) pend.push(q + (u32(d, a + SALTO[c]) | 0));
      if (FIN.has(c)) break;
      o = q;
    }
  }
  return [...I.values()].sort((x, y) => x.o - y.o);
}
