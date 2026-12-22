// v1.46: formulario de opiniones y fallos (Google Forms del autor). Con url vacía, los botones no salen.
// url: enlace público del formulario (…/viewform). campoTecnico: «entry.123…» de la pregunta «Datos técnicos», para rellenarla sola.
export const FORMULARIO = { url: '', campoTecnico: '' };
export const hayFormulario = () => /^https:\/\/(docs\.google\.com\/forms\/|forms\.gle\/)/.test(FORMULARIO.url);
/** Enlace al formulario con los datos técnicos puestos (recortados: las direcciones largas fallan en algunos móviles) */
export function enlaceFormulario(informe = '') {
  if (!FORMULARIO.campoTecnico || !informe) return FORMULARIO.url;
  const u = new URL(FORMULARIO.url); u.searchParams.set('usp', 'pp_url'); u.searchParams.set(FORMULARIO.campoTecnico, informe.slice(0, 1500));
  return u.href;
}
