<script>
  // v1.14: mejoras del juego de Rojo Fuego / Verde Hoja (regla parches_gba). Empieza con los tickets de evento; el resto
  // de la 3.ª tanda (límite de nivel, Caramelo Raro infinito…) se irá añadiendo aquí.
  import { datosRepelente3 } from '../lib/mejoras.js';
  let { ix, ed, hack } = $props();
  const cfg = $derived(ix.reglas.parches_gba ?? {});
  const enBase = $derived(hack.base.reglas?.parches_gba ?? {});
  let msg = $state(''), error = $state('');
  async function poner(cambio, datos = {}, restaurar = []) {
    msg = ''; error = '';
    const nuevo = { ...(ed.regla('parches_gba') ?? {}), ...cambio };
    for (const k of Object.keys(nuevo)) if (!nuevo[k]) delete nuevo[k];
    try { await ed.reglaYDatos('parches_gba', Object.keys(nuevo).length ? nuevo : null, datos, restaurar); msg = 'Guardado.'; return true; } catch (e) { error = e.message; return false; }
  }
  // Repelente infinito: además, los del suelo pasan a Superrepelente y se quita de las tiendas (un paso de deshacer)
  async function repelente(activar) {
    const dr = datosRepelente3($state.snapshot(ix.p));
    if (!dr) { error = 'No se reconocen los objetos de este juego.'; return; }
    if (activar) {
      if (await poner({ repelente: true }, { objetos_mapa: dr.objetos_mapa, tiendas: dr.tiendas })) {
        const partes = ['estará en el bolsillo de objetos clave al empezar partida nueva'];
        if (dr.objetos_mapa.length) partes.push(dr.objetos_mapa.length === 1 ? 'el Repelente del suelo pasa a Superrepelente' : `${dr.objetos_mapa.length} Repelentes del suelo pasan a Superrepelente`);
        if (dr.tiendas.length) partes.push(`se quita de ${dr.tiendas.length === 1 ? 'una tienda' : `${dr.tiendas.length} tiendas`}`);
        msg = `Repelente infinito: ${partes.join('; ')}.`;
      }
    } else {
      const volver = [];
      for (const o of ix.p.objetos_mapa ?? []) { const or = ed.original('objetos_mapa', o.id); if (or && o.objeto === dr.sup && or.objeto === dr.rep) volver.push(['objetos_mapa', o.id]); }
      for (const t of ix.p.tiendas ?? []) { const or = ed.original('tiendas', t.id); if (or?.objetos.includes(dr.rep) && JSON.stringify(or.objetos.filter(x => x !== dr.rep)) === JSON.stringify(t.objetos)) volver.push(['tiendas', t.id]); }
      if (await poner({ repelente: false }, {}, volver)) msg = volver.length ? 'Repelente infinito quitado; los objetos y tiendas vuelven a como estaban.' : 'Repelente infinito quitado.';
    }
  }
</script>

<p class="nota">Cambios en el propio juego. Se notan al empezar una partida nueva con la ROM generada.</p>
{#if error}<p class="error">{error}</p>{/if}
{#if msg}<p class="ok">{msg}</p>{/if}
<label class="op"><input type="checkbox" checked={!!cfg.tickets} disabled={!!enBase.tickets} onchange={e => poner({ tickets: e.currentTarget.checked })} />
  <span><b>Tickets de evento</b><small>{enBase.tickets ? 'La ROM base ya los lleva.' : 'El Misti-ticket y el Ori-ticket, que solo se daban en eventos ya imposibles, están en la mochila desde el principio. Enséñaselos al marinero del puerto de Ciudad Carmín para viajar a Roca Ombligo (Lugia y Ho-Oh) e Isla Origen (Deoxys).'}</small></span></label>
<label class="op"><input type="checkbox" checked={!!cfg.repelente} disabled={!!enBase.repelente} onchange={e => repelente(e.currentTarget.checked)} />
  <span><b>Repelente infinito</b><small>{enBase.repelente ? 'La ROM base ya lo lleva.' : 'Un Repelente que no se gasta, en objetos clave desde el principio: úsalo para encenderlo y otra vez para apagarlo. Los Repelentes del suelo pasan a Superrepelente y deja de venderse.'}</small></span></label>
{#each [
  ['botiquin', 'Botiquín', 'Un objeto clave nuevo, en la mochila desde el principio, que cura a todo el equipo cuando quieras, como un Centro Pokémon portátil.'],
  ['caramelo', 'Caramelo Raro infinito', 'Un Caramelo Raro en la mochila al empezar que no se gasta: úsalo las veces que quieras. Ojo: sin límite de nivel puedes subir el equipo hasta el 100.'],
  ['recordador', 'Recordador de movimientos', 'Objeto clave nuevo que viene en la mochila: al usarlo eliges un Pokémon y le haces recordar un movimiento que haya olvidado, como con el tutor de movimientos del juego, pero gratis y en cualquier sitio.'],
  ['dobles', 'Combates dobles solo con 2 Pokémon', 'Si un entrenador de combate doble te reta cuando solo tienes un Pokémon que pueda luchar, el combate pasa a ser individual. Sin esto, el juego saca un segundo Pokémon tuyo «fantasma». Útil si usas «Hacer dobles».'],
  ['mo', 'MO sin enseñarlas', 'Corte, Surf, Fuerza, Golpe Roca y Cascada se pueden usar con solo tener la MO en la mochila (y la medalla que pide el juego); las hace el primer Pokémon del equipo. Vuelo y Destello se usan desde el menú del equipo, así que siguen necesitando un Pokémon que los sepa.'],
  ['correr', 'Correr en interiores', 'Con las Deportivas puedes correr también dentro de edificios, cuevas y Centros Pokémon.'],
  ['texto', 'Texto rápido', 'La velocidad del texto empieza en «Rápida» en vez de «Media». Se puede cambiar en Opciones.'],
  ['mt', 'MT reutilizables', 'Las MT no se gastan al enseñarlas, como en los juegos recientes. Ej.: con una MT Terremoto puedes enseñárselo a todo el equipo.'],
  ['obediencia', 'Obediencia total', 'Los Pokémon intercambiados te obedecen aunque no tengas las medallas. Útil si cambias los regalos o los intercambios por Pokémon de nivel alto.'],
] as [k, t, d] (k)}
  <label class="op"><input type="checkbox" checked={!!cfg[k]} disabled={!!enBase[k]} onchange={e => poner({ [k]: e.currentTarget.checked })} />
    <span><b>{t}</b><small>{enBase[k] ? 'La ROM base ya lo lleva.' : d}</small></span></label>
{/each}
<details class="mas-info"><summary>Más información</summary><p>Tickets: hacen lo mismo que el evento original: el ticket en la mochila y el permiso del barco. Comprobado en el emulador que los tickets salen en Obj. clave al empezar; no se ha jugado hasta el puerto. No se ha comprobado jugando en qué momento de la historia te deja embarcar el marinero.</p></details>

<style>
  .op { display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border-bottom: 1px solid var(--borde); }
  .op span { display: grid; gap: 2px; }
  .op small { color: var(--texto-2); }
</style>
