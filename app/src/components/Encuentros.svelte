<script>
  import { esGen2 } from '../lib/rom/familia2.js';
  import { untrack } from 'svelte';
  import { especiesJuego } from '../lib/ui.js';
  import ElegirPokemon from './ElegirPokemon.svelte';
  import Paso from './Paso.svelte';
  import { amigosTrato5 } from '../lib/tratos5.js';
  import { autoguardar, mezclarCampos } from '../lib/autoguardar.svelte.js';
  // v0.90 (Cristal): combates fijos, errantes, premios del Casino e intercambios con personajes. El Concurso de Bichos
  // solo se lee (sus Pokémon salen en la Pokédex del hack).
  let { ix, ed, hack } = $props();

  const todos = $derived((ix.p.encuentros ?? []).filter(x => x.tipo !== 'concurso'));
  const base = $derived(new Map((hack.base.encuentros ?? []).map(x => [x.id, x])));
  const nomEsp = $derived(new Map(ix.p.especies.map(e => [e.id, e.nombre])));
  const lista = $derived(especiesJuego(ix).filter(e => !e.forma_de));
  const idEsp = $derived(new Map(lista.map(e => [e.nombre.toLowerCase(), e.id])));
  const GRUPOS = [['fijo', 'Combates fijos'], ['evento', 'Eventos'], ['errante', 'Errantes'], ['casino', 'Premios del Casino'], ['prestado', 'Pokémon prestados'], ['intercambio', 'Intercambios con personajes'], ['noria', 'Intercambios en la noria']];
  const grupoDe = x => (x.tipo === 'intercambio' && /-noria-/.test(x.id) ? 'noria' : x.tipo); // v1.98: los 24 de Julián y Belinda, aparte
  const titulo = x => (x.lugar ? x.lugar[0].toUpperCase() + x.lugar.slice(1) : x.id);
  const esHG = $derived(hack.base.manifiesto.juego_base === 'hgss'); // v1.76
  const esBW = $derived(hack.base.manifiesto.juego_base === 'bw'); // v1.87
  const esB2 = $derived(hack.base.manifiesto.juego_base === 'b2w2'); // v1.98
  const esPt = $derived(['pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(hack.base.manifiesto.juego_base)); // v1.56; v1.67: Diamante y Perla
  const nvMin = $derived(esPt ? 1 : 2); // el Regigigas de Platino es de nivel 1
  let errores = $state({}), notas = $state({});

  const inicial = x => ({ esp: nomEsp.get(x.especie) ?? x.especie, nivel: x.nivel ?? 0, pide: x.pide ? nomEsp.get(x.pide) ?? x.pide : '' });
  let campos = $state({});
  const visto = {}, puestos = {};
  $effect(() => { for (const x of todos) { const k = JSON.stringify(x); if (visto[x.id] !== k) { visto[x.id] = k; const n = inicial(x); campos[x.id] = mezclarCampos(untrack(() => campos[x.id]), puestos[x.id], n); puestos[x.id] = n; } } });

  async function guardar(x, f) {
    const esp = idEsp.get(f.esp.trim().toLowerCase());
    if (!esp) return `${titulo(x)}: «${f.esp}» no existe en este juego.`;
    if (esp === 'unown' && esGen2(ix.p.manifiesto?.juego_base)) return `${titulo(x)}: Unown no puede ir aquí en este juego; el juego se cuelga al enseñarlo.`;
    const nuevo = { ...$state.snapshot(x), especie: esp };
    if (x.tipo === 'intercambio' && !x.pide) { /* v1.76: Yasmina acepta cualquiera */ } else if (x.tipo === 'intercambio') {
      const pide = idEsp.get(f.pide.trim().toLowerCase());
      if (!pide) return `${titulo(x)}: «${f.pide}» no existe en este juego.`;
      if (pide === esp && x.id !== 'hgss-trato-pikachu') return `${titulo(x)}: el Pokémon que piden y el que dan no pueden ser el mismo.`;
      nuevo.pide = pide;
    } else {
      const nivel = Number(f.nivel);
      if (!Number.isInteger(nivel) || nivel < nvMin || nivel > 100) return `${titulo(x)}: el nivel debe estar entre ${nvMin} y 100.`;
      nuevo.nivel = nivel;
    }
    if (x.nivel_propio && todos.some(y => y.tipo === 'errante' && y.id !== x.id && y.especie === esp)) return `${titulo(x)}: ya hay otro errante que es ${f.esp.trim()}. El juego los distingue por la especie, así que no pueden repetirse.`;
    if (nuevo.especie === x.especie && nuevo.nivel === x.nivel && nuevo.pide === x.pide) return false;
    {
      // Raikou y Entei comparten nivel en el juego
      if (x.tipo === 'errante' && !x.nivel_propio && nuevo.nivel !== x.nivel) {
        const otros = todos.filter(y => y.tipo === 'errante' && y.id !== x.id).map(y => ({ ...$state.snapshot(y), nivel: nuevo.nivel }));
        await ed.guardarVarios('encuentros', [nuevo, ...otros]);
      } else await ed.guardar('encuentros', nuevo);
      if (nuevo.pide !== x.pide) { const a = amigosTrato5(ix.p, [nuevo], $state.snapshot(ix.p.entrenadores)); if (a.length) await ed.guardarVarios('entrenadores', a); notas[x.id] = a.length ? `También ha cambiado el Pokémon con el que ${a[0].nombre} te reta después.` : ''; } // v1.87
    }
  }
  // v1.47: se guardan solas las filas que han cambiado
  const auto = autoguardar({
    firma: () => JSON.stringify(campos), deshacer: () => ed.deshacer(),
    guardar: async () => {
      let algo = false, mal = '';
      for (const x of $state.snapshot(todos)) {
        const f = campos[x.id]; if (!f) continue;
        if (JSON.stringify(f) === JSON.stringify(inicial(x))) { errores[x.id] = ''; continue; }
        auto.fila(x.id);
        const r = await guardar(x, $state.snapshot(f));
        errores[x.id] = typeof r === 'string' ? r : '';
        if (errores[x.id]) mal ||= errores[x.id]; else if (r !== false) algo = true;
      }
      return mal || (algo ? undefined : false);
    },
  });
</script>

<p class="nota">Cambia el Pokémon o su nivel y se guarda solo. {esHG || esBW || esB2 ? 'También cambian el dibujo del mapa, el grito y las frases del lugar.' : 'El dibujo del mapa no cambia.'}</p>
{#if esHG}<details class="mas-info"><summary>Más información</summary><p>En la Torre Campana y en las Islas Remolino se sigue viendo llegar a Ho-Oh y a Lugia, aunque luches contra otro: es una escena propia del juego. El mapa del Pokégear también conserva los iconos de los errantes. El Pokémon recibido lleva como mote el nombre de su especie. En la casa de Ciudad Endrino piden una hembra; si cambias lo que piden, vale cualquiera. Los errantes no pueden repetirse entre ellos.</p></details>
{:else if esBW}<details class="mas-info"><summary>Más información</summary><p>En el Palacio de N se sigue viendo despertar al dragón de siempre y N lo llama por su nombre, aunque luches contra otro: es una escena propia del juego. Las cinco estatuas de la Zona Desierto comparten Pokémon y nivel. Si cambias el nivel de Foongus, vale para las dos rutas. Los Pokémon de Teselia que no tienen dibujo para el mapa salen con su icono del equipo. El Pokémon recibido en un intercambio lleva como mote el nombre de su especie. Para que aparezca el del Santuario Abundancia hay que llevar los dos errantes: el tuyo, sea cual sea, y el de la otra versión, que llega por intercambio.</p></details>
{:else if esB2}<details class="mas-info"><summary>Más información</summary><p>En la historia se sigue viendo a Kyurem y al dragón de N, aunque luego luches contra otros: son escenas propias del juego. Los de la Ruta 4 y Bahía Arenisca traen su habilidad oculta, si la tienen, y el de la Reserva Natural siempre es variocolor. Si cambias el nivel de Foongus o de Amoonguss, vale para todas sus rutas. Los Pokémon de Teselia que no tienen dibujo para el mapa salen con su icono del equipo. El Pokémon recibido en un intercambio lleva como mote el nombre de su especie, y Corina, la de Pueblo Terracota, te reta después con el que le has dado.</p></details>
{:else if hack.base.manifiesto.juego_base === 'frlg'}<details class="mas-info"><summary>Más información</summary><p>Se cambia el Pokémon y su nivel; el dibujo del mapa sigue siendo el original (verás un Snorlax dormido aunque luches contra otro). Lugia, Ho-Oh y Deoxys están en islas a las que solo se llega con los tickets de evento. Casino: el menú muestra el nombre nuevo; el precio en fichas no cambia. Intercambios: el Pokémon que te dan lleva su nombre como mote (el mote original era del Pokémon de antes).</p></details>{:else if hack.base.manifiesto.juego_base === 'e'}<details class="mas-info"><summary>Más información</summary><p>Se cambia el Pokémon y su nivel; el dibujo del mapa sigue siendo el original (verás una Poké Ball o un Kecleon aunque luches contra otro). Latios y Latias son dos opciones del mismo combate de la Isla del Sur: sale el que no vaga por Hoenn (el que no elegiste en la televisión). Isla del Sur, Isla Suprema, Isla Origen y Roca Ombligo solo se alcanzan con los tickets de evento. El Casino de Malvalona no da Pokémon (solo objetos), así que no sale aquí. Intercambios: el Pokémon que te dan lleva su nombre como mote.</p></details>{:else if hack.base.manifiesto.juego_base === 'rs'}<details class="mas-info"><summary>Más información</summary><p>Se cambia el Pokémon y su nivel; el dibujo del mapa sigue siendo el original (verás una Poké Ball o un Kecleon aunque luches contra otro). La Isla del Sur solo se alcanza con el Ticket Eón, que no se consigue jugando. El Casino de Malvalona no da Pokémon (solo objetos), así que no sale aquí. Intercambios: el Pokémon que te dan lleva su nombre como mote.</p></details>{:else if esPt}<details class="mas-info"><summary>Más información</summary><p>Se cambia el Pokémon, su nivel y el grito que suena antes del combate. El dibujo del mapa y las frases con su nombre siguen siendo los originales. «Eventos»: para llegar a ellos hace falta algo que solo se repartía fuera del juego.{hack.base.manifiesto.juego_base === 'pt' ? ' El de Mundo Distorsión y el de la Cueva Retorno son el mismo Giratina: si capturas el primero, el segundo no aparece.' : ''} Errantes: cada uno tiene su nivel y no pueden repetirse entre ellos. Intercambios: el Pokémon que te dan lleva su nombre como mote y las frases de la casa dicen los nombres nuevos.</p></details>{/if}
{#each GRUPOS as [tipo, nombre] (tipo)}
  {@const grupo = todos.filter(x => grupoDe(x) === tipo)}
  {#if grupo.length}
    <h3>{nombre}</h3>
    {#if tipo === 'noria'}<p class="nota">Julián aparece si juegas con una chica y Belinda, si juegas con un chico. Los hacen por orden, después de montar en la noria, cuando ya sois amigos por el Videomisor. Aceptan cualquier Pokémon a cambio, y el que dan trae su habilidad oculta, si la tiene.</p>{/if}
    {#if tipo === 'errante' && grupo.some(x => !x.nivel_propio)}<p class="nota">En el juego comparten nivel: al cambiar uno, cambia el del otro.</p>{/if}
    <ul class="reg" use:auto.nodo>
      {#each grupo as x (x.id)}
        {@const b = base.get(x.id)}
        {@const f = campos[x.id]}
        {#if f}
          <li>
            <b>{titulo(x)}</b>{#if b && (b.especie !== x.especie || b.nivel !== x.nivel || b.pide !== x.pide)} <small class="cambiado">antes {x.tipo === 'intercambio' ? (b.pide ? `${nomEsp.get(b.pide)} por ${nomEsp.get(b.especie)}` : nomEsp.get(b.especie)) : `${nomEsp.get(b.especie)} nv. ${b.nivel}`}</small>{/if}
            <div class="fila">
              {#if x.tipo === 'intercambio'}
                {#if x.pide}<div class="esp"><span class="et">Piden</span><ElegirPokemon {ix} bind:texto={f.pide} etiqueta="Pokémon que piden en {titulo(x)}" {lista} /></div>{/if}
                <div class="esp"><span class="et">Dan</span><ElegirPokemon {ix} bind:texto={f.esp} etiqueta="Pokémon que dan en {titulo(x)}" {lista} /></div>
              {:else}
                <div class="esp"><ElegirPokemon {ix} bind:texto={f.esp} etiqueta="Pokémon de {titulo(x)}" {lista} /></div>
                <span class="nv"><span class="et">Nivel</span><Paso bind:valor={f.nivel} min={nvMin} etiqueta="Nivel de {titulo(x)}" /></span>
              {/if}
            </div>
            {#if notas[x.id]}<p class="nota">{notas[x.id]}</p>{/if}
            {#if errores[x.id]}<p class="error" role="alert">{errores[x.id]}</p>{/if}
          </li>
        {/if}
      {/each}
    </ul>
  {/if}
{/each}
{#if !esPt}<p class="nota">Cambia el Pokémon con el que combates o el que recibes; el dibujo del mapa y los textos del juego no cambian (Sudowoodo sigue pareciendo un árbol, por ejemplo). En los intercambios el Pokémon recibido conserva su mote y, si piden un sexo que el nuevo no puede tener, se acepta cualquiera.</p>{/if}

<style>
  h3 { margin: 16px 0 4px; font-size: 16px; }
  .reg { list-style: none; padding: 0; margin: 4px 0; display: grid; gap: 8px; }
  .reg li { padding: 8px 0; border-bottom: 1px solid var(--line); display: grid; gap: 6px; }
  .fila { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .nv { display: inline-flex; align-items: center; gap: 8px; }
  .et { font-size: 13px; color: var(--sub); }
  .esp { flex: 1 1 220px; min-width: 0; display: grid; gap: 3px; }
  .cambiado { color: var(--warn); }
</style>
