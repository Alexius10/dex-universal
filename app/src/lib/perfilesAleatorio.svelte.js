// Configuraciones guardadas del Aleatorio (v0.95, petición del usuario): qué se cambia y cómo, con un nombre, en este
// dispositivo, para usarlas en cualquier hack. No guardan la semilla.
const CLAVE = 'fragua-perfiles-aleatorio';
const CAMPOS = ['salv', 'modoSalv', 'variedad', 'todos', 'ent', 'libre', 'reg', 'modoIni', 'enc', 'mts', 'tut', 'hab', 'habFijas', 'habCada', 'objs', 'suelo', 'tiendas', 'tiendasTodo', 'sinRevivir', 'leg', 'legFijos', 'fre', 'movs', 'mo'];
function leer() { try { const v = JSON.parse(localStorage.getItem(CLAVE) ?? '[]'); return Array.isArray(v) ? v.filter(x => x?.id && x?.nombre && x?.cfg) : []; } catch { return []; } }
export const configsAzar = $state({ lista: leer() });
const escribir = () => { try { localStorage.setItem(CLAVE, JSON.stringify(configsAzar.lista)); } catch { /* sin almacenamiento */ } };
const limpiar = cfg => Object.fromEntries(CAMPOS.filter(k => cfg[k] !== undefined).map(k => [k, structuredClone(cfg[k])]));
/** Mismo nombre = se sustituye */
export function guardarConfigAzar(nombre, cfg) {
  const n = nombre.trim().slice(0, 30);
  if (!n) throw new Error('Escribe un nombre para la configuración.');
  const previo = configsAzar.lista.find(x => x.nombre.toLowerCase() === n.toLowerCase());
  const nuevo = { id: previo?.id ?? `a${Date.now().toString(36)}`, nombre: n, cfg: limpiar(cfg) };
  configsAzar.lista = previo ? configsAzar.lista.map(x => (x.id === nuevo.id ? nuevo : x)) : [...configsAzar.lista, nuevo];
  escribir();
}
export function borrarConfigAzar(id) { configsAzar.lista = configsAzar.lista.filter(x => x.id !== id); escribir(); }
