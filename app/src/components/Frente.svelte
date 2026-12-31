<script>
  import { untrack } from 'svelte';
  import { especiesJuego, movimientosJuego } from '../lib/ui.js';
  import ElegirPokemon from './ElegirPokemon.svelte';
  import ElegirObjeto from './ElegirObjeto.svelte'; // v1.48
  import { autoguardar, pendiente } from '../lib/autoguardar.svelte.js';
  import { torreViable } from '../lib/rom/torre3.js';
  import { frenteViable4, ASES4, ASES5, conMetro } from '../lib/rom/frente4.js'; // v1.62: Platino, con la Sala Batalla (tipo 'sala')
  import { GRUPOS_PWT5, esPWT5, sitioRasca5 } from '../lib/rom/pwt5.js'; // v2.00: Negro 2 y Blanco 2
  import { esBlanco2 } from '../lib/rom/gen5.js';
  // v1.40: también la Torre Batalla de Rubí y Zafiro (tipo 'torre': listas de nivel 50 y 100, sin Ases)
  // v1.35: Frente Batalla de Esmeralda. Los 882 Pokémon de los rivales (de ahí salen también los de alquiler de la
  // Fábrica Batalla) y los equipos de los 7 Ases. Se edita el Pokémon, los movimientos, el objeto y la naturaleza; el
  // nivel lo pone cada instalación (50 o el del equipo del jugador).
  let { ix, ed, hack } = $props();

  const NAT = { hardy: 'Fuerte', lonely: 'Huraña', brave: 'Audaz', adamant: 'Firme', naughty: 'Pícara', bold: 'Osada', docile: 'Dócil', relaxed: 'Plácida', impish: 'Agitada', lax: 'Floja', timid: 'Miedosa', hasty: 'Activa', serious: 'Seria', jolly: 'Alegre', naive: 'Ingenua', modest: 'Modesta', mild: 'Afable', quiet: 'Mansa', bashful: 'Tímida', rash: 'Alocada', calm: 'Serena', gentle: 'Amable', sassy: 'Grosera', careful: 'Cauta', quirky: 'Rara' };
  const EV = [[1, 'PS'], [2, 'Ataque'], [4, 'Defensa'], [8, 'Velocidad'], [16, 'At. Esp.'], [32, 'Def. Esp.']];
  const ASES = ['Torre Batalla', 'Cúpula Batalla', 'Palacio Batalla', 'Dojo Batalla', 'Fábrica Batalla', 'Sierpe Batalla', 'Pirámide Batalla'];

  const todos = $derived(ix.p.frente ?? []);
  const base = $derived(new Map((hack.base.frente ?? []).map(x => [x.id, x])));
  const nomEsp = $derived(new Map(ix.p.especies.map(e => [e.id, e.nombre])));
  const lista = $derived(especiesJuego(ix).filter(e => !e.forma_de));
  const idEsp = $derived(new Map(lista.map(e => [e.nombre.toLowerCase(), e.id])));
  const nomMov = $derived(new Map(ix.p.movimientos.map(m => [m.id, m.nombre])));
  const idMov = $derived(new Map(ix.p.movimientos.map(m => [m.nombre.toLowerCase(), m.id])));
  const nomObj = $derived(new Map((ix.p.objetos ?? []).map(o => [o.id, o.nombre])));
  const idObj = $derived(new Map((ix.p.objetos ?? []).map(o => [o.nombre.toLowerCase(), o.id])));
  // Los rivales solo pueden llevar los objetos de la tabla del Frente; los Ases, cualquiera
  const objFrente = $derived((hack.base.manifiesto.lectura?.objetosFrente ?? []).filter(id => nomObj.has(id)));

  const esTorre = $derived(hack.base.manifiesto.juego_base === 'rs');
  const esDP = $derived(hack.base.manifiesto.juego_base === 'dp'), esBW = $derived(conMetro(hack.base.manifiesto.juego_base)), esB2 = $derived(hack.base.manifiesto.juego_base === 'b2w2'), esPt = $derived(esDP || esBW || ['pt', 'hgss'].includes(hack.base.manifiesto.juego_base)); // v1.69: Diamante y Perla, solo la Torre
  const conLista = x => esPt || x.tipo === 'frente' || x.tipo === 'torre'; // los que solo pueden llevar objetos de la tabla
  const conEv = x => x.evs != null;
  const rasca = $derived(sitioRasca5(esBlanco2(hack.base.manifiesto.codigo_juego)));
  const deGrupo = (x, g) => g === 'frente' || g === 'sala' || g === 'prestado' || g === 'rasca' ? x.tipo === g : g[0] === 'p' ? x.grupo === g : g === 't50' ? x.id.startsWith('bt50-') : g === 't100' ? x.id.startsWith('bt100-') : x.id.startsWith(`as-${g}-`);
  const esP = $derived(grupo[0] === 'p' && grupo !== 'prestado');
  let grupo = $state(hack.base.manifiesto.juego_base === 'rs' ? 't50' : 'frente'), busca = $state(''), cuantos = $state(20), abierto = $state(null);
  let error = $state(''), msg = $state('');
  const filtrados = $derived.by(() => {
    const q = busca.trim().toLowerCase();
    return todos.filter(x => deGrupo(x, grupo) &&
      (!q || (esPWT5(x) && x.lugar.toLowerCase().includes(q)) || (nomEsp.get(x.especie) ?? x.especie).toLowerCase().includes(q) || x.movimientos.some(m => m && (nomMov.get(m) ?? '').toLowerCase().includes(q))));
  });
  $effect(() => { grupo; busca; cuantos = 20; });
  const filtradosTotal = $derived(todos.filter(x => x.tipo === grupo).length);
  const titulo = x => (x.tipo === 'pwt' ? `${x.lugar}${x.estrella ? ', su Pokémon estrella' : ''}` : x.tipo === 'prestado' ? `${x.lugar}, n.º ${x.id.slice(3)}` : x.tipo === 'as' ? x.lugar : x.tipo === 'torre' ? `Nivel ${x.id.slice(2).split('-')[0]}, n.º ${Number(x.id.split('-')[1]) + 1}` : `N.º ${Number(x.id.slice(3)) + (esPt ? 0 : 1)}`);
  const cambiado = x => { const b = base.get(x.id); return b && JSON.stringify(b) !== JSON.stringify(x); };

  let f = $state(null);
  async function abrir(x) {
    auto.ya(); await pendiente.p; // lo que faltase del que estaba abierto
    error = ''; msg = '';
    if (abierto === x.id) { abierto = null; return; }
    abierto = x.id;
    f = { esp: nomEsp.get(x.especie) ?? x.especie, movs: [0, 1, 2, 3].map(k => (x.movimientos[k] ? nomMov.get(x.movimientos[k]) ?? x.movimientos[k] : '')), obj: x.objeto ? nomObj.get(x.objeto) ?? x.objeto : '', nat: x.naturaleza, evs: x.evs ?? 0 };
    auto.asentar();
  }
  async function guardar(x) {
    const esp = idEsp.get(f.esp.trim().toLowerCase());
    if (!esp) return `«${f.esp}» no existe en este juego.`;
    const movimientos = [];
    for (const s of f.movs) { if (!s.trim()) continue; const id = idMov.get(s.trim().toLowerCase()); if (!id) return `El movimiento «${s}» no existe.`; if (movimientos.includes(id)) return `«${s}» está repetido.`; movimientos.push(id); }
    if (!movimientos.length) return 'Pon al menos un movimiento.';
    while (movimientos.length < 4) movimientos.push(null);
    let objeto = null;
    if (f.obj.trim()) {
      objeto = idObj.get(f.obj.trim().toLowerCase());
      if (!objeto) return `El objeto «${f.obj}» no existe.`;
      if (conLista(x) && !objFrente.includes(objeto)) return esPt ? `Un Pokémon ${esDP ? 'de la Torre' : esPWT5(x) ? 'de aquí' : esBW ? 'del Metro' : 'del Frente'} no puede llevar ${f.obj}: ni objetos clave, ni MT, ni cartas.` : `Los rivales ${esTorre ? 'de la Torre' : 'del Frente'} no pueden llevar ${f.obj}: elige uno de la lista.`;
    }
    if (conEv(x) && !f.evs && base.get(x.id)?.evs !== 0) return 'Marca al menos una estadística para el esfuerzo.';
    const nuevo = { ...$state.snapshot(x), especie: esp, movimientos, objeto, naturaleza: f.nat, ...(conEv(x) ? { evs: f.evs } : {}) };
    if (x.tipo === 'torre') { // v1.40: que todos los entrenadores puedan seguir formando equipo
      const malos = torreViable(todos.map(y => (y.id === x.id ? nuevo : $state.snapshot(y))), hack.base.manifiesto.lectura?.torreEquipos);
      if (malos.length) return `Con este cambio, ${malos.length} entrenador${malos.length === 1 ? '' : 'es'} de la Torre no podría${malos.length === 1 ? '' : 'n'} formar un equipo de 3 Pokémon distintos con objetos distintos y el juego se quedaría colgado. Elige otro Pokémon u otro objeto.`;
    }
    if (esPt) { // v1.62: que el juego no se quede buscando sin fin
      const tipos = new Map(ix.p.especies.map(e => [e.id, e.tipos])), mira = l => frenteViable4(l, hack.base.manifiesto.lectura?.equiposFrente, y => tipos.get(y.especie));
      const antes = new Set(mira($state.snapshot(todos)).map(m => m.texto)), malos = mira(todos.map(y => (y.id === x.id ? nuevo : $state.snapshot(y)))).filter(m => !antes.has(m.texto));
      if (malos.length) return `Con este cambio, ${malos[0].texto}. El juego ${esB2 && esPWT5(x) ? 'puede fallar al formar el equipo' : 'se quedaría colgado'}. Elige otro Pokémon${esBW && malos[0].que !== 'objeto' ? '' : ' u otro objeto'}.`;
    }
    if (JSON.stringify(nuevo) === JSON.stringify($state.snapshot(x))) return false;
    await ed.guardar('frente', nuevo);
  }
  const auto = autoguardar({
    firma: () => JSON.stringify([abierto, f]), deshacer: () => ed.deshacer(), titulo: () => f?.esp ?? '',
    guardar: () => { const x = abierto && todos.find(y => y.id === abierto); if (!x || !f) return false; auto.fila(x.id); return guardar(x); },
  });
  // Los datos han cambiado por fuera (deshacer, receta…): se cierra la ficha abierta para no pisarlos
  let rev = ed.revision;
  $effect(() => { if (ed.revision !== rev) { rev = ed.revision; untrack(() => { abierto = null; auto.asentar(); }); } });
  async function volver(x) { error = ''; auto.asentar(); try { await ed.restaurar('frente', x.id); abierto = null; msg = `${titulo(x)}: como en el original.`; } catch (e) { error = e.message; } }
  const resumenMovs = x => x.movimientos.filter(Boolean).map(m => nomMov.get(m) ?? m).join(' · ');
</script>

{#if esPt}<p class="nota">{#if esP}Los rivales del PWT. De los seis Pokémon de cada uno salen tres en los combates individuales, cuatro en los dobles y rotatorios y los seis en los triples. El «Pokémon estrella» sale siempre.{grupo === 'p0' ? ' De los dos Cheren, el de tres Pokémon es el del primer torneo, junto a Acromo. El otro rival de ese torneo, Matís, se cambia en Entrenadores.' : grupo === 'pm' ? ' Son los equipos del Mundial de Líderes y de los supertorneos Préstamo, Trueque y Tipo.' : ''} Un cambio aquí no afecta a ningún otro rival.{:else if grupo === 'prestado'}Los Pokémon que se prestan en el Torneo Préstamo (los 208 primeros) y en el Supertorneo Préstamo (los demás). Los rivales de esos torneos también los usan.{:else if grupo === 'rasca'}Los Pokémon de los entrenadores del {rasca}. Cada uno saca dos de una lista de hasta veinte: un cambio aquí afecta a todos los que usan ese Pokémon.{:else if grupo === 'sala'}La Sala Batalla tiene su propia lista de {filtradosTotal} Pokémon. Eliges el tipo del rival y sale uno de ese tipo: cuanto más rango, más abajo en la lista. Argenta también saca los suyos de aquí.{:else if esBW && grupo === 'frente'}De esta lista de {filtradosTotal} Pokémon salen los rivales del Metro Batalla y los acompañantes del Tren Multi. En general, cuanto más abajo en la lista, más fuertes y más tarde salen. Un cambio aquí afecta a todos los rivales que usan ese Pokémon.{:else if esBW}El equipo de {ASES5[grupo]?.[0]}, Jefe Metro, en el {ASES5[grupo]?.[4].join(' y en el ')}.{grupo > 1 ? ' Lucha junto al otro Jefe: entre los dos no pueden repetir Pokémon.' : ''} Va aparte: cambiarlo no afecta a ningún otro rival.{:else if grupo === 'frente' && esDP}De esta lista de {filtradosTotal} Pokémon salen los rivales y los acompañantes de la Torre Batalla. Cuanto más avanzas, más abajo en la lista (y más fuertes). Un cambio aquí afecta a todos los rivales que usan ese Pokémon.{:else if grupo === 'frente'}De esta lista de {filtradosTotal} Pokémon salen los rivales de la Torre, la Ruleta y el Castillo, tus acompañantes, y en la Fábrica los de alquiler, los rivales y Espinal: un cambio aquí afecta a todos los sitios donde sale.{:else}El equipo de {ASES4[grupo]?.[0]} en sus dos combates. Va aparte: cambiarlo no afecta a ningún otro rival.{/if} El nivel lo pone {esDP ? 'la Torre' : esP || grupo === 'prestado' ? 'cada torneo' : grupo === 'rasca' ? 'cada zona' : esBW ? 'el Metro' : 'cada instalación'}.</p>{:else if esTorre}<p class="nota">Los rivales de la Torre Batalla sacan 3 Pokémon al azar de una lista: una para el nivel 50 y otra para el nivel 100, de {todos.filter(x => x.id.startsWith('bt50-')).length} cada una. Cuanto más avanzas, más abajo en la lista (y más fuertes). Un cambio aquí afecta a todos los rivales que usan ese Pokémon.</p>{:else}<p class="nota">Los rivales de todas las instalaciones salen de una misma lista de {todos.filter(x => x.tipo === 'frente').length} Pokémon, y de ella también los de alquiler de la Fábrica Batalla: un cambio aquí afecta a todos los sitios donde sale. Los Ases tienen sus equipos aparte. El nivel no se elige: lo pone cada instalación (nivel 50 o el de tu equipo en el modo libre).</p>{/if}
<div class="filtros">
  <label>Grupo<select bind:value={grupo}>
    {#if esTorre}<option value="t50">Nivel 50</option><option value="t100">Nivel 100</option>{:else}
    <option value="frente">{esB2 ? 'Metro Batalla: rivales y acompañantes' : esDP || esBW ? 'Rivales y acompañantes' : 'Rivales y alquiler'}</option>
    {#if esDP}<option value="0">Jericor, As de la Torre Batalla</option>{:else if esBW}{#each ASES5 as [q, s], k}<option value={String(k)}>{q}, Jefe Metro ({s})</option>{/each}{#if esB2}{#each GRUPOS_PWT5 as [k, n]}<option value={k}>PWT: {n}</option>{/each}<option value="prestado">PWT: Pokémon prestados</option><option value="rasca">{rasca}</option>{/if}{:else if esPt}<option value="sala">Sala Batalla</option>{#each ASES4 as [q, s], k}<option value={String(k)}>{q}, As de{s.startsWith('Castillo') ? 'l' : ' la'} {s}</option>{/each}{:else}{#each ASES as a, k}<option value={String(k)}>As de la {a}</option>{/each}{/if}{/if}
  </select></label>
  <label class="bus">Buscar<input type="search" bind:value={busca} placeholder={esB2 && grupo !== 'frente' ? 'Pokémon, movimiento o rival' : 'Pokémon o movimiento'} /></label>
</div>
<p class="cuenta">{filtrados.length} Pokémon{todos.filter(cambiado).length ? ` · ${todos.filter(cambiado).length} ${todos.filter(cambiado).length === 1 ? 'cambiado' : 'cambiados'}` : ''}</p>
<datalist id="fre-mov">{#each movimientosJuego(ix) as m}<option value={m.nombre}></option>{/each}</datalist>
<ul class="reg">
  {#each filtrados.slice(0, cuantos) as x (x.id)}
    {@const b = base.get(x.id)}
    <li>
      <button class="fila-btn" aria-expanded={abierto === x.id} onclick={() => abrir(x)}>
        <span><b>{nomEsp.get(x.especie) ?? x.especie}</b> <small>{titulo(x)}{x.objeto ? ` · ${nomObj.get(x.objeto) ?? x.objeto}` : ''} · {NAT[x.naturaleza] ?? x.naturaleza}</small></span>
        <small class="lin-movs">{resumenMovs(x)}</small>
        {#if cambiado(x)}<small class="cambiado">antes {nomEsp.get(b.especie) ?? b.especie}: {resumenMovs(b)}</small>{/if}
      </button>
      {#if abierto === x.id && f}
        <form class="form" use:auto.nodo>
          <div class="esp"><ElegirPokemon {ix} bind:texto={f.esp} etiqueta="Pokémon de {titulo(x)}" {lista} /></div>
          <div class="movs4">{#each [0, 1, 2, 3] as k}<input list="fre-mov" bind:value={f.movs[k]} placeholder="Movimiento {k + 1}" aria-label="Movimiento {k + 1}" />{/each}</div>
          <div class="ob-c"><span>Objeto</span><ElegirObjeto {ix} bind:texto={f.obj} etiqueta="Objeto" vacio="Ninguno" lista={conLista(x) ? objFrente : null} /></div>
          <label>Naturaleza<select bind:value={f.nat}>{#each Object.entries(NAT) as [id, n]}<option value={id}>{n}</option>{/each}</select></label>
          {#if conEv(x)}
            <fieldset class="ev"><legend>Esfuerzo (se reparte entre las marcadas)</legend>
              {#each EV as [bit, n]}<label class="chk"><input type="checkbox" checked={(f.evs & bit) !== 0} onchange={e => (f.evs = e.currentTarget.checked ? f.evs | bit : f.evs & ~bit)} />{n}</label>{/each}
            </fieldset>
          {/if}
          {#if auto.error}<p class="error" role="alert">{auto.error} No se guarda hasta que lo corrijas.</p>{/if}
          <div class="botones"><button type="button" class="guardar" onclick={() => abrir(x)}>Listo</button>{#if cambiado(x) || ed.modificado('frente', x.id)}<button type="button" onclick={() => volver(x)}>Volver al original</button>{/if}</div>
        </form>
      {/if}
    </li>
  {/each}
</ul>
{#if filtrados.length > cuantos}<button class="mas" onclick={() => (cuantos += 40)}>Ver más ({filtrados.length - cuantos} más)</button>{/if}
{#if error}<p class="error">{error}</p>{/if}
{#if msg}<p class="ok">{msg}</p>{/if}
{#if esPt}<p class="nota">Pueden llevar cualquier objeto menos los clave, las MT y las cartas. {grupo === 'rasca' ? 'Un entrenador' : 'Un rival'} {esP && 'p0p5'.includes(grupo) ? 'no saca dos Pokémon con el mismo objeto' : 'nunca saca dos Pokémon iguales'}{esP || grupo === 'prestado' ? ('p0p5'.includes(grupo) ? '' : ' ni con el mismo objeto') : esBW ? '; si le tocan dos con el mismo objeto, el juego intenta cambiar uno' : ' ni dos con el mismo objeto (ir sin objeto cuenta como uno)'}: Fragua no deja guardar un cambio que impida a alguno formar equipo.</p>{:else if grupo === 'frente' || esTorre}<p class="nota">Objetos: los rivales solo pueden llevar los {objFrente.length} objetos de la tabla {esTorre ? 'de la Torre' : 'del Frente'} (Restos, Cinta Elegida, bayas…). Si un equipo acaba con dos Pokémon iguales o con el mismo objeto, el juego elige otro Pokémon de la lista.{esTorre ? ' Fragua comprueba que cada rival siga pudiendo formar un equipo de 3 distintos.' : ''}</p>{/if}

<style>
  .filtros { display: flex; flex-wrap: wrap; gap: 10px; margin: 8px 0; }
  .filtros label { display: grid; gap: 3px; font-size: 13px; color: var(--sub); }
  .bus { flex: 1 1 200px; }
  select, input { min-height: 40px; padding: 6px 10px; border: 1px solid var(--line2); border-radius: 10px; background: var(--card); color: var(--ink); font: inherit; min-width: 0; }
  .cuenta { font-size: 13px; color: var(--sub); margin: 4px 0; }
  .reg { list-style: none; padding: 0; margin: 4px 0; display: grid; }
  .reg li { border-bottom: 1px solid var(--line); }
  .fila-btn { all: unset; box-sizing: border-box; width: 100%; padding: 10px 0; display: grid; gap: 3px; cursor: pointer; }
  .fila-btn:focus-visible { outline: 2px solid var(--ink); }
  .lin-movs { color: var(--sub); }
  .form { display: grid; gap: 8px; padding: 4px 0 12px; }
  .form label { display: grid; gap: 3px; font-size: 13px; color: var(--sub); }
  .movs4 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .ev { border: 1px solid var(--line); border-radius: 10px; display: flex; flex-wrap: wrap; gap: 4px 12px; padding: 6px 10px; }
  .ev legend { font-size: 13px; color: var(--sub); }
  .chk { display: inline-flex !important; align-items: center; gap: 6px; color: var(--ink) !important; font-size: 14px !important; }
  .chk input { min-height: 0; }
  .botones { display: flex; gap: 8px; flex-wrap: wrap; }
  button:not(.fila-btn) { padding: 8px 12px; min-height: 44px; border: 1px solid var(--line2); border-radius: 10px; background: var(--card); color: var(--ink); font: inherit; cursor: pointer; }
  .mas { width: 100%; margin-top: 8px; }
  .ok { font-size: 14px; color: var(--sub); }
  .cambiado { color: var(--warn); }
</style>
