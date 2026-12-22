// v1.45: informe de error para copiar. No incluye la ROM ni los datos del hack: solo versión, pantalla, juego y el error.
import { VERSION } from './version.js';
import { ui } from './dialogo.svelte.js';
export const contexto = { juego: '', crc: '', cambios: 0 };
export function textoInforme(e) {
  const l = [`Fragua ${VERSION}`, `Fecha: ${new Date().toISOString()}`, `Pantalla: ${location.hash || '#hack'}`];
  if (contexto.juego) l.push(`Juego: ${contexto.juego}${contexto.crc ? ` · ROM ${contexto.crc}` : ''}${contexto.cambios ? ` · ${contexto.cambios} cambios` : ''}`);
  l.push(`Navegador: ${navigator.userAgent}`, `Ventana: ${innerWidth}×${innerHeight}`);
  if (e) l.push('', `Error: ${e.message ?? e}`, ...(e.stack ? [String(e.stack).split('\n').slice(0, 8).join('\n').replaceAll(location.origin, '')] : []));
  return l.join('\n');
}
export async function copiarTexto(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* sin permiso: método antiguo */ }
  const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* no disponible */ } a.remove(); return ok;
}
/** Muestra el aviso de fallo inesperado (una vez por mensaje). */
const vistos = new Set();
export function fallo(e) {
  const m = String(e?.message ?? e ?? '');
  if (!m || /ResizeObserver|Script error|Load failed|Failed to fetch|NetworkError|AbortError/i.test(m) || vistos.has(m)) return;
  vistos.add(m); ui.fallo = { mensaje: m, informe: textoInforme(e) };
}
export function vigilarFallos() {
  addEventListener('error', ev => { if (ev.error) fallo(ev.error); });
  addEventListener('unhandledrejection', ev => fallo(ev.reason));
}
