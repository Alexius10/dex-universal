// Perfiles propios de dificultad (v0.76): la configuración de Dificultad guardada con un nombre, en este dispositivo,
// para usarla en cualquier hack (herramienta Dificultad y Hack rápido)
const CLAVE = 'fragua-perfiles-dificultad';
function leer() { try { const v = JSON.parse(localStorage.getItem(CLAVE) ?? '[]'); return Array.isArray(v) ? v.filter(x => x?.id && x?.nombre && x?.cfg) : []; } catch { return []; } }
export const propios = $state({ lista: typeof localStorage === 'undefined' ? [] : leer() });
const escribir = () => { try { localStorage.setItem(CLAVE, JSON.stringify(propios.lista)); } catch {} };

/** cfg: { porcentaje, evolucionar, modo: 'tramos'|'sencillo'|'no', jefes } (jefes con tramos si modo = tramos). Mismo nombre = se sustituye */
export function guardarPropio(nombre, cfg) {
  const n = nombre.trim().slice(0, 30);
  if (!n) throw new Error('Escribe un nombre para el perfil.');
  const previo = propios.lista.find(x => x.nombre.toLowerCase() === n.toLowerCase());
  const id = previo?.id ?? `p${Date.now().toString(36)}`;
  const nuevo = { id, nombre: n, cfg: structuredClone(cfg) };
  propios.lista = previo ? propios.lista.map(x => (x.id === id ? nuevo : x)) : [...propios.lista, nuevo];
  escribir();
  return id;
}
export function borrarPropio(id) { propios.lista = propios.lista.filter(x => x.id !== id); escribir(); }
export const propioDe = clave => (clave?.startsWith('propio:') ? propios.lista.find(x => x.id === clave.slice(7)) ?? null : null);
/** Descripción corta de una configuración, para Hack rápido */
export function describir(cfg) {
  const t = [`niveles +${cfg.porcentaje} %`];
  if (cfg.modo === 'tramos' && cfg.jefes?.tramos) t.push(`jefes con ${cfg.jefes.tramos.map(x => x.pokemon || '=').join('/')} Pokémon por tramo`);
  else if (cfg.modo === 'sencillo') t.push('jefes reforzados');
  if (cfg.jefes?.ia) t.push('IA más lista');
  if (cfg.jefes?.curas) t.push('más curas');
  return t.join(', ');
}

export { sanearCfg } from './perfilCfg.js';
