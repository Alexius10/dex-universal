// Ancho de pantalla reactivo (v0.73): en PC ancho las listas y su ficha se ven en dos columnas
export const pantalla = $state({ ancha: false });
if (typeof matchMedia !== 'undefined') {
  const mq = matchMedia('(min-width: 1100px)');
  pantalla.ancha = mq.matches;
  mq.addEventListener?.('change', e => (pantalla.ancha = e.matches));
}
