<script>
  import { especiesJuego } from '../lib/ui.js';
  // Editor de los Pokémon salvajes de una zona (Crear hack)
  import ElegirPokemon from './ElegirPokemon.svelte';
  import Paso from './Paso.svelte';
  import Icono from './Icono.svelte';
  import { autoguardar } from '../lib/autoguardar.svelte.js';
  let { z, ix, guardar, cerrar, deshacerPaso = null, orig = null, restaurar = null, txtRestaurar = 'Volver al original' } = $props();

  const copia = $state.snapshot(z);
  const elegibles = especiesJuego(ix);
  const nomEsp = new Map(ix.p.especies.map(e => [e.id, e.nombre]));
  const idEsp = new Map(elegibles.map(e => [e.nombre.toLowerCase(), e.id]));
  const uid = Math.random().toString(36).slice(2);

  // v1.56: ranuras de Platino que solo valen en ciertas condiciones
  const NOTAS = {
    enjambreHG: 'Solo cuando el juego anuncia un enjambre en esta zona. Sustituye a las ranuras 1 y 2 de la hierba y usa sus niveles.',
    enjambre: 'Solo cuando el juego anuncia un enjambre en esta zona (tras la Liga). Sustituyen a las ranuras 1 y 2 de «Hierba» y usan sus niveles.',
    radar: 'Solo en la hierba que se agita al usar el Pokéradar. Sustituyen a las ranuras 5, 6, 11 y 12 de «Hierba» y usan sus niveles.',
    radio: 'Solo con esa música puesta en la radio del Pokégear (con la Pokédex Nacional: los miércoles la de Hoenn y los jueves la de Sinnoh). El primero sustituye a las ranuras 3 y 4 de la hierba y el segundo, a la 5 y la 6, a cualquier hora y con sus niveles.',
    pesca_noche: 'Solo de noche. Sustituye a la ranura 4 de «Caña Buena» y a la 2 de «Supercaña», con sus niveles.',
    masiva: 'Solo tras la Liga, el día en que los paneles de los accesos anuncian una aparición masiva en esta ruta. En la hierba normal, 4 de cada 10 Pokémon son este.',
    claro: 'Cada vez que el Claro se renueva, el juego sortea qué hay dentro: un Pokémon del grupo «Muy raro» (1 de cada 100 veces), «Raro» (4) o «Poco común» (15), un objeto o nada. De los cuatro del grupo sale uno cualquiera. Llevan su habilidad oculta, si la tienen.',
    enjambre_agua: 'Solo cuando el juego anuncia un enjambre en esta zona. Usa los niveles del agua.',
    safari: 'Los diez salen con la misma probabilidad.',
    bloques: 'Aparecen al poner bloques suficientes de los que les gustan. Cada uno ocupa el sitio de uno de los diez de siempre.',
    concurso: 'Los días de concurso, solo en el Parque Nacional.',
    vecinos: 'En el Bosque Blanco viven a la vez como mucho diez de estas treinta personas y cada una trae su Pokémon: solo salen los de quienes viven ahora allí. Al empezar la partida hay diez al azar; las demás llegan por el Entralink y se van si no hablas con ellas. El porcentaje es para comparar: es el que tendría si vivieran las treinta.',
    arbol: 'Salen al usar Golpe Cabeza contra un árbol.',
    gba: 'Solo con ese juego en la ranura de GBA de la consola o del emulador y la Pokédex Nacional. Sustituyen a las ranuras 9 y 10 de «Hierba» y usan sus niveles.',
  };

  let met = $state(0);
  // Texto visible y niveles de cada ranura, por forma de encuentro
  let filas = $state(copia.metodos.map(m => m.ranuras.map(r => ({ esp: r.especie ? nomEsp.get(r.especie) ?? r.especie : '', min: r.nivel_min, max: r.nivel_max }))));
  const m = $derived(copia.metodos[met]);
  const comunes = $derived(m.grupo_niveles ? copia.metodos.filter(x => x.grupo_niveles === m.grupo_niveles).length > 1 : false);

  // Los niveles de hierba de HeartGold/SoulSilver son comunes a mañana, día y noche
  function nivel(j, v) {
    const n = Number(v);
    filas[met][j].min = n;
    if (m.nivel_unico) filas[met][j].max = n;
    if (m.grupo_niveles) copia.metodos.forEach((x, k) => { if (k !== met && x.grupo_niveles === m.grupo_niveles) { filas[k][j].min = n; filas[k][j].max = n; } });
  }
  function rellenar() {
    const s = filas[met][0].esp;
    filas[met].forEach(f => (f.esp = s));
  }

  const inicio = $state.snapshot(filas);
  let previas = structuredClone(inicio);
  const tocado = $derived(JSON.stringify($state.snapshot(filas)) !== JSON.stringify(inicio));
  function deshacer() { filas = structuredClone(inicio); }
  // Si la zona comparte ranuras de pesca con otra, restaurar solo una las dejaría distintas: no se ofrece
  const distinto = $derived(!z.metodos.some(x => x.nombre.includes('compartido')));
  // «antes» de cada ranura respecto al juego original
  function antes(j) {
    const r = orig?.metodos?.find(x => x.clave === m.clave)?.ranuras?.[j];
    if (!r) return null;
    const f = filas[met][j];
    const mismo = (f.esp ?? '').trim().toLowerCase() === (nomEsp.get(r.especie) ?? '').toLowerCase() && Number(f.min) === r.nivel_min && Number(f.max) === r.nivel_max;
    return mismo ? null : `antes: ${nomEsp.get(r.especie) ?? '—'} ${m.sin_nivel ? '' : r.nivel_min === r.nivel_max || m.nivel_unico ? `nv. ${r.nivel_min}` : `nv. ${r.nivel_min}-${r.nivel_max}`}`.trim();
  }
  // Devuelve un texto si algo no vale; si no, guarda
  function enviar() {
    const metodos = [];
    for (let k = 0; k < copia.metodos.length; k++) {
      const mm = copia.metodos[k];
      const ranuras = [];
      for (let j = 0; j < mm.ranuras.length; j++) {
        const f = filas[k][j], r = mm.ranuras[j];
        const t = f.esp.trim();
        const e = t ? idEsp.get(t.toLowerCase()) ?? (nomEsp.get(r.especie) === t ? r.especie : null) : null;
        if (t && !e) { met = k; return `${mm.nombre}, ranura ${j + 1}: «${t}» no existe en este juego.`; }
        if (!e && r.especie) { met = k; return `${mm.nombre}, ranura ${j + 1}: elige un Pokémon (las ranuras no pueden quedar vacías).`; }
        // Mínimo por encima del máximo (o al revés): manda el que acabas de cambiar y el otro le sigue
        if (Number(f.min) > Number(f.max)) { if (Number(f.min) !== previas[k][j].min) f.max = f.min; else f.min = f.max; }
        const min = Number(f.min), max = Number(f.max);
        if (e && !(Number.isInteger(min) && Number.isInteger(max) && min >= 1 && max <= 100 && min <= max)) { met = k; return `${mm.nombre}, ranura ${j + 1}: niveles entre 1 y 100, el mínimo no mayor que el máximo.`; }
        ranuras.push({ ...r, especie: e, nivel_min: min, nivel_max: max, crudo: e === r.especie ? r.crudo : { forma: 0 } });
      }
      metodos.push({ ...mm, ranuras });
    }
    previas = $state.snapshot(filas);
    return guardar({ ...copia, metodos });
  }
  const auto = autoguardar({ firma: () => JSON.stringify(filas), guardar: enviar, deshacer: deshacerPaso, titulo: () => copia.nombre });
</script>

<form class="zona" use:auto.nodo>
  <datalist id="espz-{uid}">{#each elegibles as e}<option value={e.nombre}></option>{/each}</datalist>
  {#if z.descripcion}<p class="nota">{z.descripcion}</p>{/if}
  {#if copia.metodos.length > 1}
    <label class="met">Forma de encuentro
      <select bind:value={met} aria-label="Forma de encuentro">{#each copia.metodos as x, k}<option value={k}>{x.nombre}</option>{/each}</select>
    </label>
  {:else}<p class="sub">{m.nombre}</p>{/if}
  {#if m.condicion}
    {#if (m.condicion === 'enjambre' && ix.p.manifiesto?.juego_base === 'hgss' ? NOTAS.enjambreHG : NOTAS[m.condicion])}<p class="nota">{m.condicion === 'enjambre' && ix.p.manifiesto?.juego_base === 'hgss' ? NOTAS.enjambreHG : NOTAS[m.condicion]}</p>{/if}
  {:else if m.sin_nivel}<p class="nota">Estos Pokémon sustituyen a las ranuras 3 y 4 de «Hierba» en esa franja del día y usan sus niveles; los niveles se cambian allí.</p>{/if}
  {#if m.hueco_hora != null}<p class="nota">Este Pokémon sale solo {m.clave.includes('_noche_') ? 'de noche' : 'de día'}; la otra franja se edita en su propia forma de encuentro.{#if m.nombre.includes('compartido')}{' '}Esta ranura la usa también otra zona de pesca: el cambio afecta a las dos.{/if}</p>{/if}
  {#if comunes}<p class="nota">En este juego los niveles de la hierba son los mismos por la mañana, de día y de noche: al cambiar uno cambia en las tres.</p>{/if}
  <div class="ranuras">
    {#each m.ranuras as r, j (met + '-' + j)}
      {@const a = antes(j)}
      <div class="ranura">
        <span class="p" title="Probabilidad">{r.prob} %</span>
        <div class="esp"><ElegirPokemon {ix} bind:texto={filas[met][j].esp} etiqueta="Pokémon de la ranura {j + 1}" lista={elegibles} /></div>
        {#if m.sin_nivel}
        {:else if m.nivel_unico}
          <span class="nv"><span class="et">Nivel</span><Paso valor={filas[met][j].min} cambio={v => nivel(j, v)} etiqueta="Nivel de la ranura {j + 1}" /></span>
        {:else}
          <span class="nv"><span class="et">Nivel</span><Paso bind:valor={filas[met][j].min} etiqueta="Nivel mínimo de la ranura {j + 1}" /><span class="et">a</span><Paso bind:valor={filas[met][j].max} etiqueta="Nivel máximo de la ranura {j + 1}" /></span>
        {/if}
        {#if r.quien}<small class="quien">Con {r.quien}</small>{/if}
        {#if a}<small class="antes">{a}</small>{/if}
      </div>
    {/each}
  </div>
  {#if auto.error}<p class="error" role="alert">{auto.error} No se guarda hasta que lo corrijas.</p>{/if}
  <div class="acciones">
    <button type="button" onclick={rellenar}>Poner el primero en todas</button>
    {#if tocado}<button type="button" onclick={deshacer}><Icono n="deshacer" tam={18} />Deshacer</button>{/if}
    {#if distinto && restaurar}<button type="button" onclick={() => { auto.asentar(); restaurar(); cerrar(); }}><Icono n="original" tam={18} />{txtRestaurar}</button>{/if}
    <button type="button" class="prim" onclick={cerrar}>Listo</button>
  </div>
</form>

<style>
  .zona { padding: 10px 0 4px; display: grid; gap: 10px; }
  .met { display: grid; gap: 3px; font-size: 13px; color: var(--muted, #666); }
  select { padding: 7px; border: 1px solid var(--borde-ctl); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card2); min-height: 42px; min-width: 0; width: 100%; box-sizing: border-box; }
  .ranuras { display: grid; gap: 8px; }
  .ranura { display: grid; grid-template-columns: 52px 1fr auto; gap: 6px 10px; align-items: center; background: var(--card2); border: 1px solid var(--line); border-radius: 14px; padding: 8px 10px; }
  .ranura :global(.elegir) { background: var(--card); }
  .p { font: 700 14px var(--texto); color: var(--sub); text-align: right; }
  .esp { min-width: 0; }
  .nv { display: inline-flex; align-items: center; gap: 6px; }
  .et { font-size: 13px; color: var(--sub); }
  .quien { grid-column: 2 / -1; color: var(--sub); font-size: 13px; }
  .antes { grid-column: 2 / -1; color: var(--warn); font-size: 13px; }
  .acciones button { display: inline-flex; align-items: center; gap: 6px; }
  @media (max-width: 640px) { .ranura { grid-template-columns: 44px 1fr; } .nv { grid-column: 1 / -1; flex-wrap: wrap; justify-content: flex-end; } }
</style>
