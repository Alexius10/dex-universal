<script>
  // v1.14: mejoras del juego de Rojo Fuego / Verde Hoja (regla parches_gba). Empieza con los tickets de evento; el resto
  // de la 3.ª tanda (límite de nivel, Caramelo Raro infinito…) se irá añadiendo aquí.
  let { ix, ed, hack } = $props();
  const cfg = $derived(ix.reglas.parches_gba ?? {});
  const enBase = $derived(hack.base.reglas?.parches_gba ?? {});
  let msg = $state(''), error = $state('');
  async function poner(cambio) {
    msg = ''; error = '';
    const nuevo = { ...(ed.regla('parches_gba') ?? {}), ...cambio };
    for (const k of Object.keys(nuevo)) if (!nuevo[k]) delete nuevo[k];
    try { await ed.reglaYDatos('parches_gba', Object.keys(nuevo).length ? nuevo : null, {}, []); msg = 'Guardado.'; } catch (e) { error = e.message; }
  }
</script>

<p class="nota">Cambios en el propio juego. Se notan al empezar una partida nueva con la ROM generada.</p>
{#if error}<p class="error">{error}</p>{/if}
{#if msg}<p class="ok">{msg}</p>{/if}
<label class="op"><input type="checkbox" checked={!!cfg.tickets} disabled={!!enBase.tickets} onchange={e => poner({ tickets: e.currentTarget.checked })} />
  <span><b>Tickets de evento</b><small>{enBase.tickets ? 'La ROM base ya los lleva.' : 'El Misti-ticket y el Ori-ticket, que solo se daban en eventos ya imposibles, están en la mochila desde el principio. Enséñaselos al marinero del puerto de Ciudad Carmín para viajar a Roca Ombligo (Lugia y Ho-Oh) e Isla Origen (Deoxys).'}</small></span></label>
{#each [
  ['caramelo', 'Caramelo Raro infinito', 'Un Caramelo Raro en la mochila al empezar que no se gasta: úsalo las veces que quieras. Ojo: sin límite de nivel puedes subir el equipo hasta el 100.'],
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
