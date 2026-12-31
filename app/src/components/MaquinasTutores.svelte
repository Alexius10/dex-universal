<script>
  import Objeto from './Objeto.svelte'; // v1.48
  import { untrack } from 'svelte';
  import { movimientosJuego } from '../lib/ui.js';
  import { autoguardar } from '../lib/autoguardar.svelte.js';
  // v1.12: qué enseña cada MT y cada tutor. Al cambiar uno, los Pokémon que podían aprender el movimiento de antes pasan a
  // poder aprender el nuevo (es lo que hace el juego: la compatibilidad va por MT, no por movimiento).
  let { ix, ed, hack } = $props();
  const tms = $derived((ix.p.maquinas ?? []).filter(m => /^tm/.test(m.id)));
  const hms = $derived((ix.p.maquinas ?? []).filter(m => /^hm/.test(m.id)));
  const tutores = $derived(ix.p.tutores ?? []);
  const base = $derived(new Map([...(hack.base.maquinas ?? []), ...(hack.base.tutores ?? [])].map(m => [m.id, m.movimiento])));
  const movs = $derived(movimientosJuego(ix));
  const nomMov = id => ix.movimientos.get(id)?.nombre ?? id;
  const idMov = $derived(new Map(movs.map(m => [m.nombre.toLowerCase(), m.id])));
  let texto = $state({}), errores = $state({}), notas = $state({});
  const visto = {};
  // v1.55: Platino: cada tutor cobra partes de colores y está en un sitio
  const enPB = $derived(ix.p.manifiesto?.juego_base === 'hgss'); // v1.75: allí se paga con Puntos de Batalla
  const PARTES = $derived(enPB ? [['pb', 'PB']] : [['roja', 'Rojas'], ['azul', 'Azules'], ['amarilla', 'Amarillas'], ['verde', 'Verdes']]);
  const partesDe = t => (ix.p.manifiesto?.juego_base === 'b2w2' ? PARTES.filter(([k]) => k in (t.coste ?? {})) : PARTES); // v1.97: allí cada tutor cobra de un solo color
  let precio = $state({}); const vistoP = {};
  $effect(() => { for (const t of tutores) if (t.coste) { const k = JSON.stringify(t.coste); if (vistoP[t.id] !== k) { const antes = vistoP[t.id]; vistoP[t.id] = k; untrack(() => { if (!precio[t.id] || antes === JSON.stringify($state.snapshot(precio[t.id]))) precio[t.id] = { ...t.coste }; }); } } });
  async function guardarPrecio(t) {
    const c = {}; for (const [k] of partesDe(t)) { const v = Number(precio[t.id][k]); if (!Number.isInteger(v) || v < 0 || v > 99) return enPB ? `${t.nombre}: de 1 a 99 PB.` : `${t.nombre}: de 0 a 99 partes de cada color.`; c[k] = v; }
    if (JSON.stringify(c) === JSON.stringify(t.coste)) return false;
    if (!Object.values(c).some(Boolean)) return enPB ? `${t.nombre}: tiene que costar al menos 1 PB.` : `${t.nombre}: tiene que costar al menos una parte.`;
    await ed.guardar('tutores', { ...$state.snapshot((ix.p.tutores ?? []).find(x => x.id === t.id) ?? t), coste: c });
  }
  const basePrecio = $derived(new Map((hack.base.tutores ?? []).map(t => [t.id, JSON.stringify(t.coste ?? null)])));
  const grupos = $derived(tutores.some(t => t.lugar) ? [...new Set(tutores.map(t => t.lugar))].map(l => [l, tutores.filter(t => t.lugar === l)]) : [['Tutores', tutores]]);
  $effect(() => { for (const m of [...tms, ...tutores]) { if (visto[m.id] !== m.movimiento) { const antes = visto[m.id] == null ? null : nomMov(visto[m.id]); visto[m.id] = m.movimiento; untrack(() => { if (antes == null || texto[m.id] === antes) texto[m.id] = nomMov(m.movimiento); }); } } });

  async function guardar(m, seccion, campo) {
    const nuevo = idMov.get((texto[m.id] ?? '').trim().toLowerCase());
    if (!nuevo) return `${m.nombre}: «${texto[m.id]}» no es un movimiento de este juego.`;
    if (nuevo === m.movimiento) return false;
    if (m.fijo) return `${m.nombre}: este tutor siempre enseña Golpe Cabeza; el juego lo busca por ese movimiento.`;
    const otro = [...(ix.p.maquinas ?? []), ...tutores].find(x => x.movimiento === nuevo && x.id !== m.id);
    if (otro) return `${m.nombre}: ${nomMov(nuevo)} ya lo enseña ${otro.nombre}.`;
    {
      const viejo = m.movimiento;
      const especies = ix.p.especies.filter(e => (e.aprendizaje?.[campo] ?? []).includes(viejo)).map(e => {
        const x = $state.snapshot(e);
        x.aprendizaje = { ...x.aprendizaje, [campo]: [...new Set(x.aprendizaje[campo].map(v => (v === viejo ? nuevo : v)))].sort() };
        return x;
      });
      await ed.guardarMuchos({ [seccion]: [{ ...$state.snapshot(m), movimiento: nuevo }], especies });
      notas[m.id] = `${especies.length} Pokémon pueden aprenderlo`;
    }
  }
  // v1.47: se guardan solas las que han cambiado
  const auto = autoguardar({
    firma: () => JSON.stringify([texto, precio]), deshacer: () => ed.deshacer(),
    guardar: async () => {
      let algo = false, mal = '';
      const lista = [...$state.snapshot(tms).map(m => [m, 'maquinas', 'maquinas']), ...$state.snapshot(tutores).map(m => [m, 'tutores', 'tutor'])];
      for (const [m, seccion, campo] of lista) {
        if (texto[m.id] == null) continue;
        if (texto[m.id] === nomMov(m.movimiento)) { errores[m.id] = ''; continue; }
        auto.fila(m.id);
        const r = await guardar(m, seccion, campo);
        errores[m.id] = typeof r === 'string' ? r : '';
        if (errores[m.id]) mal ||= errores[m.id]; else if (r !== false) algo = true;
      }
      for (const t of $state.snapshot(tutores)) if (t.coste && precio[t.id] && JSON.stringify(precio[t.id]) !== JSON.stringify(t.coste)) {
        auto.fila(t.id); const r = await guardarPrecio(t);
        if (typeof r === 'string') { errores[t.id] = r; mal ||= r; } else if (r !== false) algo = true;
      }
      return mal || (algo ? undefined : false);
    },
  });
</script>

<datalist id="movs-mt">{#each movs as m}<option value={m.nombre}></option>{/each}</datalist>
<p class="nota">Escribe otro movimiento y se guarda solo.</p>
<details class="mas-info"><summary>Más información</summary><p>Los Pokémon que podían aprender el de antes podrán aprender el nuevo. Ej.: si la MT01 pasa de Puño Certero a Terremoto, todos los que aprendían Puño Certero con ella aprenderán Terremoto. {['bw', 'b2w2'].includes(ix.p.manifiesto?.juego_base) ? 'También cambian la descripción de la mochila y el color del disco. Quien te da una MT puede seguir nombrando el movimiento original. Los movimientos que enseñan algunos personajes (Voto Planta, Voto Fuego, Voto Agua, Cometa Draco…) no se cambian.' : ['pt', 'dp', 'hgss'].includes(ix.p.manifiesto?.juego_base) ? 'También cambian la descripción de la mochila y el color del disco. Los movimientos especiales de otros tutores (Planta Feroz, Anillo Ígneo, Hidrocañón, Cometa Draco…) no se cambian.' : 'La descripción de la MT en la mochila sigue siendo la del movimiento original.'} Las MO no se cambian, porque se usan fuera de combate.{#if tutores.length && tutores.length <= 15} Los movimientos definitivos de los iniciales (Planta Feroz, Anillo Ígneo e Hidrocañón) tampoco.{/if}</p></details>
{#each [['MT', tms, 'maquinas', 'maquinas'], ...grupos.map(([l, x]) => [l === 'Tutores' ? l : `Tutor de${/^(Acceso|Encinar)/.test(l) ? 'l' : ''} ${/^(Ruta|Zona)/.test(l) ? 'la ' : ''}${l}`, x, 'tutores', 'tutor'])] as [titulo, lista, seccion, campo] (titulo)}
  {#if lista.length}
    <h3>{titulo}</h3>
    <ul class="mtl" use:auto.nodo>
      {#each lista as m (m.id)}
        <li>
          <b>{#if seccion === 'maquinas'}<Objeto {ix} id={m.id} />{/if}{m.nombre}</b>
          <input list="movs-mt" bind:value={texto[m.id]} readonly={!!m.fijo} aria-label="Movimiento de {m.nombre}" />
          {#if m.coste && precio[m.id]}<div class="partes" class:pb={enPB} role="group" aria-label="Precio de {m.nombre} en {enPB ? 'Puntos de Batalla' : 'partes'}">{#each partesDe(m) as [k, n]}<label class={k}><span>{n}</span><input type="number" min="0" max="99" inputmode="numeric" bind:value={precio[m.id][k]} /></label>{/each}{#if basePrecio.get(m.id) !== JSON.stringify(m.coste)}<small class="cambiado">precio cambiado</small>{/if}</div>{/if}
          {#if base.get(m.id) && base.get(m.id) !== m.movimiento}<small class="cambiado">antes {nomMov(base.get(m.id))}{notas[m.id] ? ` · ${notas[m.id]}` : ''}</small>{/if}
          {#if errores[m.id]}<small class="error" role="alert">{errores[m.id]}</small>{/if}
        </li>
      {/each}
    </ul>
  {/if}
{/each}
{#if hms.length}<h3>MO</h3><p class="sub">{hms.map(m => `${m.nombre} ${nomMov(m.movimiento)}`).join(' · ')}</p>{/if}

<style>
  .mtl { list-style: none; padding: 0; display: grid; gap: 6px; }
  .mtl li { display: grid; grid-template-columns: 70px 1fr auto; gap: 8px; align-items: center; }
  .mtl li small { grid-column: 2 / 4; }
  .mtl input { min-width: 0; }
  .partes { grid-column: 2 / 4; display: grid; grid-template-columns: repeat(4, minmax(0, 72px)); gap: 6px 8px; margin-bottom: 6px; }
  .partes label { display: grid; gap: 2px; font-size: 12.5px; color: var(--sub); }
  .partes label span::before { content: ''; display: inline-block; width: 8px; height: 8px; margin-right: 4px; background: var(--p); }
  .partes label input { width: 100%; padding-inline: 8px; }
  .partes small { grid-column: 1 / -1; }
  .partes .roja { --p: #d9483b; } .partes .azul { --p: #3f7fd9; } .partes .amarilla { --p: #d9b52b; } .partes .verde { --p: #3fa55a; }
  .partes.pb { display: flex; flex-wrap: wrap; align-items: center; }
  .partes.pb label { display: flex; align-items: center; gap: 8px; } .partes.pb label span::before { display: none; } .partes.pb label input { width: 72px; }
  @media (max-width: 480px) { .partes:not(.pb) { grid-column: 1 / 4; } }
</style>
