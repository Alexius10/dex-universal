// v1.47: guardado automático de los editores. Lo que cambias se guarda solo: los botones, casillas y listas al momento; los
// textos y números al salir del campo, al elegir de la lista o al pulsar Intro (no a media palabra). Al cerrar el editor o cambiar
// de pantalla se guarda lo que falte. Todo lo que cambies en un mismo editor es un solo paso de «Deshacer».
import { untrack, onDestroy } from 'svelte';
import { avisar } from './dialogo.svelte.js';

/** Clave del guardado en curso: App junta en un paso de deshacer los guardados seguidos con la misma clave */
export const grupo = { clave: null };
/** Último guardado en marcha: «Generar» lo espera */
export const pendiente = { p: Promise.resolve() };
let cuenta = 0;

/**
 * firma(): texto con el estado del formulario (si no cambia, no se guarda).
 * guardar(): guarda y devuelve un texto si algo no vale (no se guarda), o nada si va bien. false = no había nada que guardar.
 * Llamar al crear el componente. Uso: <form use:auto.nodo> … {#if auto.error}…{/if}
 */
export function autoguardar({ firma, guardar, deshacer = null, titulo = () => '', retardo = 400 }) {
  let error = $state('');
  let clave = `auto-${++cuenta}`, ultima = untrack(firma), t = null, el = null, ocupado = false, otraVez = false, vivo = true;
  const escribiendo = () => { const a = document.activeElement; return !!(el?.contains(a) && a.matches('input:not([type=checkbox]):not([type=radio]),textarea')); };

  function ya() {
    clearTimeout(t); t = null;
    const f = untrack(firma);
    if (f === ultima && !otraVez) { if (error && !vivo) avisar(`No se ha guardado. ${error}`, { tipo: 'error' }); return; }
    if (ocupado) { otraVez = true; return; }
    otraVez = false; ultima = f; ocupado = true;
    const antes = grupo.clave;
    grupo.clave = clave;
    let r;
    try { r = Promise.resolve(untrack(guardar)); } catch (e) { r = Promise.reject(e); }
    ultima = untrack(firma); // guardar() puede haber ajustado el formulario
    pendiente.p = r.then(x => x, e => e?.message ?? 'No se ha podido guardar.').then(x => {
      grupo.clave = antes; ocupado = false;
      error = typeof x === 'string' ? x : '';
      if (error && !vivo) avisar(`No se ha guardado. ${error}`, { tipo: 'error' });
      else if (!error && x !== false) avisar(untrack(titulo) ? `Guardado: ${untrack(titulo)}` : 'Guardado', { deshacer, id: 'auto' });
      if (otraVez) ya();
    });
  }
  $effect(() => { const f = firma(); if (f === ultima) return; clearTimeout(t); if (!untrack(escribiendo)) t = setTimeout(ya, retardo); });
  const oculta = () => { if (document.hidden) ya(); };
  document.addEventListener('visibilitychange', oculta);
  onDestroy(() => { vivo = false; document.removeEventListener('visibilitychange', oculta); ya(); });

  return {
    get error() { return error; },
    ya,
    /** En pantallas con muchas filas: cada fila es su propio paso de deshacer. Se llama dentro de guardar(). */
    fila(id) { grupo.clave = `${clave}:${id}`; },
    /** Da por bueno lo que hay ahora en el formulario, sin guardarlo (p. ej. al abrir otra ficha en el mismo formulario) */
    asentar() { clearTimeout(t); ultima = untrack(firma); otraVez = false; error = ''; clave = `auto-${++cuenta}`; },
    nodo(n) {
      el = n;
      const sale = () => setTimeout(ya, 0), intro = e => { e.preventDefault(); ya(); };
      n.addEventListener('focusout', sale); n.addEventListener('change', sale); n.addEventListener('elegido', sale); n.addEventListener('submit', intro);
      return { destroy() { n.removeEventListener('focusout', sale); n.removeEventListener('change', sale); n.removeEventListener('elegido', sale); n.removeEventListener('submit', intro); } };
    },
  };
}

/** Al llegar datos nuevos a una fila: se ponen solo en los campos que no estés cambiando (los que siguen como se rellenaron) */
export function mezclarCampos(actual, puesto, nuevo) {
  if (!actual || !puesto) return { ...nuevo };
  const r = {};
  for (const k of Object.keys(nuevo)) r[k] = actual[k] === puesto[k] ? nuevo[k] : actual[k];
  return r;
}
