// Iconos de Fragua (estilo Forja, v0.40): trazo de 24×24, línea de 1.8, extremos redondeados.
// Dibujados para la app (sin logos ni símbolos oficiales). Cada entrada es el contenido de un <svg>.
// Se pintan con currentColor: el color lo pone quien los usa.
export const ICONOS = {
  // Secciones del editor de ROM
  pokemon: '<path d="M12 3c4 0 7 3 7 7 0 5-3.5 9-7 11-3.5-2-7-6-7-11 0-4 3-7 7-7z"/><circle cx="9.5" cy="10" r="1"/><circle cx="14.5" cy="10" r="1"/><path d="M10 14c1.2.8 2.8.8 4 0"/>',
  movimientos: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  entrenadores: '<path d="M4 13a8 8 0 0 1 16 0z"/><path d="M2 13h20"/><path d="M12 5v3"/><circle cx="12" cy="18" r="3"/>',
  salvajes: '<path d="M3 21c2-5 2-9 1-13"/><path d="M8 21c0-6 2-10 5-14"/><path d="M13 21c0-4 1-7 4-10"/><path d="M18 21c0-3 1-5 3-7"/>',
  objetos: '<path d="M6 8h12l-1 12H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M9 13h6"/>',
  tienda: '<path d="M4 9h16l-1-5H5z"/><path d="M5 9v11h14V9"/><path d="M10 20v-6h4v6"/>',
  regalos: '<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M3 13h18"/><path d="M12 9v12"/><path d="M12 9c-2-4-6-4-6-1.5S10 9 12 9c2 0 6 .5 6-1.5S14 5 12 9z"/>',
  aleatorio: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/><circle cx="16" cy="16" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  dificultad: '<path d="m4 20 5-6 4 3 7-9"/><path d="M15 8h5v5"/>',
  nuzlocke: '<path d="M12 3 20 6v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  evoluciones: '<path d="M7 20V9"/><path d="m3 13 4-4 4 4"/><path d="M17 15V4"/><path d="m13 8 4-4 4 4"/>',
  generar: '<path d="m14 4 6 6-3 3-6-6z"/><path d="M11 7 4 14l3 3 7-7"/><path d="M3 21h8"/>',
  categorias: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M3 21 21 3"/><path d="M7 8h3"/><path d="M14 16h3"/><path d="M15.5 14.5v3"/>',
  sustituir: '<path d="M4 8h13"/><path d="m14 4 4 4-4 4"/><path d="M20 16H7"/><path d="m10 12-4 4 4 4"/>',
  cambios: '<path d="M4 6h16"/><path d="M4 12h10"/><path d="M4 18h7"/><circle cx="18" cy="16" r="3"/>',
  efectos: '<path d="M12 3v3"/><path d="M12 18v3"/><path d="M3 12h3"/><path d="M18 12h3"/><path d="m5.6 5.6 2.1 2.1"/><path d="m16.3 16.3 2.1 2.1"/><circle cx="12" cy="12" r="3"/>',
  // Navegación principal
  juegos: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 4v16"/>',
  pokedex: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  tipos: '<circle cx="8" cy="8" r="4"/><circle cx="16" cy="16" r="4"/><path d="M14 5h5v5"/><path d="M5 14v5h5"/>',
  hack: '<path d="m14 4 6 6-3 3-6-6z"/><path d="M11 7 4 14l3 3 7-7"/><path d="M3 21h8"/>',
  partida: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6"/><path d="M9 11h6"/><path d="M9 15h3"/>',
  // Acciones
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  mas: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  deshacer: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  original: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
  volver: '<path d="m15 6-6 6 6 6"/>',
  siguiente: '<path d="m9 6 6 6-6 6"/>',
  cerrar: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
  aviso: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16h.01"/>',
  hecho: '<path d="m5 12 5 5 9-10"/>',
  oculto: '<path d="M3 3l18 18"/><path d="M10.6 6.1A9 9 0 0 1 21 12a9.8 9.8 0 0 1-2.2 3"/><path d="M6.6 6.6A9.8 9.8 0 0 0 3 12a9 9 0 0 0 12.4 5.4"/>',
  rom: '<path d="M6 3h9l3 3v15H6z"/><path d="M9 3v5h6V3"/><path d="M9 14h6"/><path d="M9 17h6"/>',
  descargar: '<path d="M12 4v11"/><path d="m8 11 4 4 4-4"/><path d="M5 20h14"/>',
  llama: '<path d="M12 2c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1.5 2 2 2 3.5 1-2 1-5 1-8.5z"/><circle cx="12" cy="15" r="2.2"/>',
};
