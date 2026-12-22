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
  $effect(() => { for (const m of [...tms, ...tutores]) { if (visto[m.id] !== m.movimiento) { const antes = visto[m.id] == null ? null : nomMov(visto[m.id]); visto[m.id] = m.movimiento; untrack(() => { if (antes == null || texto[m.id] === antes) texto[m.id] = nomMov(m.movimiento); }); } } });

  async function guardar(m, seccion, campo) {
    const nuevo = idMov.get((texto[m.id] ?? '').trim().toLowerCase());
    if (!nuevo) return `${m.nombre}: «${texto[m.id]}» no es un movimiento de este juego.`;
    if (nuevo === m.movimiento) return false;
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
    firma: () => JSON.stringify(texto), deshacer: () => ed.deshacer(),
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
      return mal || (algo ? undefined : false);
    },
  });
</script>

<datalist id="movs-mt">{#each movs as m}<option value={m.nombre}></option>{/each}</datalist>
<p class="nota">Escribe otro movimiento y se guarda solo.</p>
<details class="mas-info"><summary>Más información</summary><p>Los Pokémon que podían aprender el de antes podrán aprender el nuevo. Ej.: si la MT01 pasa de Puño Certero a Terremoto, todos los que aprendían Puño Certero con ella aprenderán Terremoto. La descripción de la MT en la mochila sigue siendo la del movimiento original. Las MO no se cambian, porque se usan fuera de combate.{#if tutores.length && tutores.length <= 15} Los movimientos definitivos de los iniciales (Planta Feroz, Anillo Ígneo e Hidrocañón) tampoco.{/if}</p></details>
{#each [['MT', tms, 'maquinas', 'maquinas'], ['Tutores', tutores, 'tutores', 'tutor']] as [titulo, lista, seccion, campo] (titulo)}
  {#if lista.length}
    <h3>{titulo}</h3>
    <ul class="mtl" use:auto.nodo>
      {#each lista as m (m.id)}
        <li>
          <b>{#if seccion === 'maquinas'}<Objeto {ix} id={m.id} />{/if}{m.nombre}</b>
          <input list="movs-mt" bind:value={texto[m.id]} aria-label="Movimiento de {m.nombre}" />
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
</style>
