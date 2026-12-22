// Diálogos y avisos propios (v0.71): sustituyen a confirm() del navegador
export const ui = $state({ dialogo: null, aviso: null, fallo: null, nueva: false, sinGuardar: false, instalar: null });
let temporizador = null;

// confirmar({ titulo, texto, si, no, peligro }) → Promise<boolean>
export function confirmar(op) {
  const o = typeof op === 'string' ? { titulo: op } : op;
  if (ui.dialogo) ui.dialogo.resolver(false);
  return new Promise(resolver => { ui.dialogo = { si: 'Aceptar', no: 'Cancelar', ...o, resolver }; });
}
export function cerrarDialogo(valor) {
  const d = ui.dialogo;
  if (!d) return;
  ui.dialogo = null;
  d.resolver(valor);
}
// avisar(texto, { deshacer, tipo }) → aviso breve abajo; con deshacer muestra el botón «Deshacer»
export function avisar(texto, op = {}) {
  clearTimeout(temporizador);
  ui.aviso = { texto, tipo: op.tipo ?? 'ok', deshacer: op.deshacer ?? null, id: op.id ?? Date.now() };
  temporizador = setTimeout(() => (ui.aviso = null), op.deshacer ? 7000 : 3500);
}
export function cerrarAviso() { clearTimeout(temporizador); ui.aviso = null; }
