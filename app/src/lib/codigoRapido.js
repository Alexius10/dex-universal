// Código del Hack rápido (v0.77): texto corto con las opciones y la semilla para volver a crear el mismo hack.
// Formato: FR1-<juego>-<casillas en base 36>-<perfil>-<semilla en base 36>[-<perfil propio en base64url>]-<control>
// El mismo código con la misma versión de Fragua y la misma ROM base da el mismo hack (la Regulación actual depende de
// los datos de la app, que pueden cambiar entre versiones).
const CASILLAS = ['regMov', 'regEsp', 'salv', 'ent', 'reg', 'movs', 'evo'];
const MEJORAS = ['limite', 'caramelo', 'repelente', 'correr', 'mt', 'texto', 'obediencia', 'botiquin', 'mo'];
const PERFILES = ['normal', 'dificil', 'muy_dificil', 'propio'];
const JUEGOS = { cristal: 'C' };

const b64 = t => btoa(unescape(encodeURIComponent(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deb64 = t => decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))));
const control = t => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1296, 7).toString(36).padStart(2, '0');

/** o: opciones del Hack rápido; propio: { nombre, cfg } si el perfil es propio */
export function crearCodigo(juego, o, propio = null) {
  const j = JUEGOS[juego];
  if (!j) throw new Error('El código del Hack rápido solo existe de momento para Cristal.');
  let bits = 0;
  CASILLAS.forEach((k, i) => { if (o[k]) bits |= 1 << i; });
  MEJORAS.forEach((k, i) => { if (o.mejoras?.[k]) bits |= 1 << (CASILLAS.length + i); });
  const pf = o.perfil?.startsWith('propio:') ? 3 : PERFILES.indexOf(o.perfil);
  if (pf < 0) throw new Error('Perfil de dificultad desconocido.');
  const partes = ['FR1', j, bits.toString(36), String(pf), (o.semilla >>> 0).toString(36)];
  if (pf === 3) {
    if (!propio) throw new Error('Ese perfil ya no existe.');
    partes.push(b64(JSON.stringify({ n: propio.nombre, c: propio.cfg })));
  }
  const cuerpo = partes.join('-');
  return `${cuerpo}-${control(cuerpo)}`;
}

/** Devuelve { juego, o, propio } o lanza un error con un mensaje para el usuario */
export function leerCodigo(texto) {
  const t = (texto ?? '').trim().replace(/\s+/g, '');
  const p = t.split('-');
  // el perfil propio en base64url puede llevar guiones: todo lo que hay entre la semilla y el control
  if (p.length < 6 || p[0].toUpperCase() !== 'FR1') throw new Error('No parece un código del Hack rápido (empiezan por FR1-).');
  const ctl = p.at(-1), cuerpo = t.slice(0, t.length - ctl.length - 1);
  if (control(cuerpo) !== ctl.toLowerCase()) throw new Error('El código está incompleto o tiene algún carácter cambiado.');
  const juego = Object.keys(JUEGOS).find(k => JUEGOS[k] === p[1].toUpperCase());
  if (!juego) throw new Error('El código es de un juego que esta versión no conoce.');
  const bits = parseInt(p[2], 36), pf = Number(p[3]), semilla = parseInt(p[4], 36);
  if (!Number.isFinite(bits) || !(pf >= 0 && pf <= 3) || !Number.isFinite(semilla)) throw new Error('El código tiene un formato que no se entiende.');
  const o = { perfil: PERFILES[pf], semilla, mejoras: {} };
  CASILLAS.forEach((k, i) => { o[k] = !!(bits & (1 << i)); });
  MEJORAS.forEach((k, i) => { o.mejoras[k] = !!(bits & (1 << (CASILLAS.length + i))); });
  let propio = null;
  if (pf === 3) {
    try { const x = JSON.parse(deb64(p.slice(5, -1).join('-'))); propio = { nombre: String(x.n).slice(0, 30), cfg: x.c }; }
    catch { throw new Error('El perfil de dificultad del código no se puede leer.'); }
    if (!propio.cfg || typeof propio.cfg.porcentaje !== 'number') throw new Error('El perfil de dificultad del código no se puede leer.');
  }
  return { juego, o, propio };
}
