// Sprites por defecto (sin ROM): imágenes de cada juego del repositorio público PokeAPI/sprites.
// No se incluyen en la app: el navegador las descarga al verlas y el service worker las guarda para
// usarlas sin conexión. Si el juego activo tiene sprites leídos de una ROM, mandan los de la ROM.

import { FORMAS_WEB } from './formas-web.js'; // v1.80

const RAIZ = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';

// Carpeta por juego oficial: estático, variocolor, animado (con su extensión) y si es pixel art
const JUEGOS = {
  'rojo-azul': { f: 'versions/generation-i/red-blue/transparent/', pixel: true },
  amarillo: { f: 'versions/generation-i/yellow/transparent/', pixel: true },
  'oro-plata': { f: 'versions/generation-ii/gold/transparent/', s: 'versions/generation-ii/gold/shiny/', pixel: true },
  cristal: { f: 'versions/generation-ii/crystal/transparent/', s: 'versions/generation-ii/crystal/shiny/', a: 'versions/generation-ii/crystal/animated/', as: 'versions/generation-ii/crystal/animated/shiny/', ext: 'gif', pixel: true },
  'rubi-zafiro': { f: 'versions/generation-iii/ruby-sapphire/', s: 'versions/generation-iii/ruby-sapphire/shiny/', pixel: true },
  esmeralda: { f: 'versions/generation-iii/emerald/', s: 'versions/generation-iii/emerald/shiny/', pixel: true },
  'rojofuego-verdehoja': { f: 'versions/generation-iii/firered-leafgreen/', s: 'versions/generation-iii/firered-leafgreen/shiny/', pixel: true },
  'diamante-perla': { f: 'versions/generation-iv/diamond-pearl/', s: 'versions/generation-iv/diamond-pearl/shiny/', pixel: true },
  platino: { f: 'versions/generation-iv/platinum/', s: 'versions/generation-iv/platinum/shiny/', pixel: true },
  'heartgold-soulsilver': { f: 'versions/generation-iv/heartgold-soulsilver/', s: 'versions/generation-iv/heartgold-soulsilver/shiny/', pixel: true },
  'negro-blanco': { f: 'versions/generation-v/black-white/', s: 'versions/generation-v/black-white/shiny/', a: 'versions/generation-v/black-white/animated/', as: 'versions/generation-v/black-white/animated/shiny/', ext: 'gif', pixel: true, max: 649 },
  'x-y': { f: 'versions/generation-vi/x-y/', s: 'versions/generation-vi/x-y/shiny/', max: 721 },
  'rubiomega-zafiroalfa': { f: 'versions/generation-vi/omega-ruby-alpha-sapphire/', s: 'versions/generation-vi/omega-ruby-alpha-sapphire/shiny/', max: 721 },
};
JUEGOS['negro2-blanco2'] = JUEGOS['negro-blanco'];
const HOME = { f: 'other/home/', s: 'other/home/shiny/' };
// Sprites por defecto de PokeAPI (96×96, ligeros): para listas y como último recurso
const BASICO = { f: '', s: 'shiny/' };

/** Configuración de sprites web para un paquete (oficial o leído de ROM / copia), por su juego oficial */
export function juegoSprites(idOficial) {
  return JUEGOS[idOficial] ?? HOME;
}

/** URLs a probar en orden (la primera que cargue): específica del juego y, si falla, HOME */
// grande: en la ficha (HOME a 512 px solo ahí; en listas pesaría demasiado)
export function urlsWeb(conf, numero, { id = null, variocolor = false, animado = false, grande = false } = {}) {
  if (!numero || numero < 1) return [];
  // v1.80: una forma (Alola, Hisui…) tiene su propio dibujo, con otro número; si no lo hubiera, el de la forma normal
  const forma = FORMAS_WEB[id];
  if (forma) return [...rutas(conf, numero, forma, { variocolor, animado, grande }), ...rutas(conf, numero, numero, { variocolor, animado: false, grande })];
  return rutas(conf, numero, numero, { variocolor, animado, grande });
}
function rutas(conf, especie, numero, { variocolor, animado, grande }) {
  const l = [];
  const propio = conf !== HOME && (!conf.max || especie <= conf.max);
  if (propio && animado && conf.a) l.push(RAIZ + (variocolor ? conf.as : conf.a) + numero + '.' + conf.ext);
  if (propio && (!variocolor || conf.s)) l.push(RAIZ + (variocolor ? conf.s : conf.f) + numero + '.png');
  if (grande) l.push(RAIZ + (variocolor ? HOME.s : HOME.f) + numero + '.png');
  l.push(RAIZ + (variocolor ? BASICO.s : BASICO.f) + numero + '.png');
  return l;
}

// Recorte del margen transparente (para que en listas y tarjetas se vean a un tamaño parecido)
const recortes = new Map();
export function recortar(url) {
  if (recortes.has(url)) return recortes.get(url);
  const p = new Promise(ok => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth, h = img.naturalHeight;
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, w, h).data;
        let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return ok(null);
        const lado = Math.max(x1 - x0, y1 - y0) + 3, sx = Math.round((x0 + x1) / 2 - lado / 2), sy = Math.round((y0 + y1) / 2 - lado / 2);
        const out = document.createElement('canvas'); out.width = out.height = lado;
        const o = out.getContext('2d'); o.imageSmoothingEnabled = false; o.drawImage(img, -sx, -sy);
        ok(out.toDataURL('image/png'));
      } catch { ok(null); }
    };
    img.onerror = () => ok(null);
    img.src = url;
  });
  recortes.set(url, p);
  return p;
}

// v1.48: objetos. El id de la app es el de PokeAPI; las MT van por el tipo del movimiento
const RAIZ_OBJ = RAIZ.replace('pokemon/', 'items/');
export function urlsObjetoWeb(id, tipo = null) {
  if (!id || !/^[a-z0-9-]+$/.test(id) || id.startsWith('hack-')) return [];
  if (/^(tm|hm|tr)\d+$/.test(id)) return [...(tipo && id.startsWith('hm') ? [`${RAIZ_OBJ}hm-${tipo}.png`] : []), ...(tipo ? [`${RAIZ_OBJ}tm-${tipo}.png`] : []), `${RAIZ_OBJ}tm-normal.png`];
  return [`${RAIZ_OBJ}${id}.png`];
}
