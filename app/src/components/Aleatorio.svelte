<script>
  import { avisar } from '../lib/dialogo.svelte.js';
  // Aleatorio de salvajes, entrenadores, iniciales y regalos (parte de los datos originales; semilla reproducible)
  let { ix, ed, hack, solo = false } = $props();

  let salv = $state(true), ent = $state(true), reg = $state(true), enc = $state(true), libre = $state(false);
  // v0.61: movimientos que aprenden
  let movs = $state(false), mo = $state({ modo: 'estadisticas', umbral: 15, progresiva: true, stab1: true, pctStab: 30, pctEstado: 20, sinFulminantes: true, mt: false });
  const porTipo = $derived((ix.reglas.categoria_dano ?? 'por_tipo') === 'por_tipo');
  let semilla = $state(Math.floor(Math.random() * 1e6)), msg = $state(''), error = $state(''), ocupado = $state(false);
  const hay = s => (hack.base[s] ?? []).length > 0;

  // v0.83: el aleatorio es una capa de la receta (se calcula desde el original, antes de las evoluciones y la dificultad)
  const previo = hack.hijo.receta?.aleatorio;
  if (previo) { salv = previo.salv; ent = previo.ent; reg = previo.reg; enc = !!previo.enc; libre = !!previo.libre; movs = previo.movs; if (previo.mo) mo = { ...mo, ...previo.mo }; semilla = previo.semilla; }
  // v0.91: «Sortear otra vez» da semilla nueva solo a lo marcado; lo no marcado queda como estaba (si el aleatorio se
  // hizo antes de la v0.91 todo usa una sola secuencia, y la primera vez cambia también lo demás)
  const PARTES = { salv: 'Pokémon salvajes', ent: 'Entrenadores', reg: 'Iniciales y regalos', enc: 'Combates fijos, Casino e intercambios', movs: 'Movimientos que aprenden' };
  async function aplicar(resortear = null) {
    msg = ''; error = '';
    const sem = Number(semilla);
    if (!Number.isInteger(sem) || sem < 0 || sem > 4294967295) { error = 'La semilla debe ser un número entero entre 0 y 4294967295.'; return; }
    const a = { salv: salv && hay('zonas'), ent: ent && hay('entrenadores'), reg: reg && hay('regalos'), enc: enc && hay('encuentros'), movs: !!movs, semilla: sem };
    if (a.ent && libre) a.libre = true;
    if (!a.salv && !a.ent && !a.reg && !a.enc && !a.movs) { error = 'Marca al menos una opción.'; return; }
    if (a.movs) a.mo = { ...$state.snapshot(mo), umbral: Number(mo.umbral) || 0, pctStab: Number(mo.pctStab) || 0, pctEstado: Number(mo.pctEstado) || 0 };
    const actual = hack.hijo.receta?.aleatorio;
    // Sortear otra vez una parte: el resto de opciones, como están en la receta (no como estén marcadas ahora)
    if (resortear && actual) { for (const k of ['salv', 'ent', 'libre', 'reg', 'enc', 'movs', 'mo', 'semilla']) { if (actual[k] !== undefined) a[k] = structuredClone($state.snapshot(actual[k])); else delete a[k]; } }
    const antiguo = actual && actual.v !== 2;
    if (!actual || !antiguo || resortear) {
      a.v = 2;
      a.semillas = { ...(actual?.v === 2 && actual.semilla === a.semilla ? actual.semillas ?? {} : {}) };
      if (resortear) a.semillas[resortear] = Math.floor(Math.random() * 4294967295);
      if (!Object.keys(a.semillas).length) delete a.semillas;
    }
    ocupado = true;
    try {
      await ed.copia('Antes del aleatorio');
      await ed.fijarReceta({ aleatorio: a });
      avisar(resortear ? `${PARTES[resortear]}: sorteado otra vez` : previo ? 'Aleatorio actualizado' : 'Aleatorio aplicado', { deshacer: () => ed.deshacer() });
      msg = resortear ? `Sorteado otra vez: ${PARTES[resortear].toLowerCase()}${antiguo ? ' (como el aleatorio era de una versión anterior, esta vez cambia también lo demás)' : ''}. Lo demás se queda igual. La dificultad y las evoluciones de la receta se recalculan encima.` : `Hecho con la semilla ${sem}. Con la misma semilla y las mismas opciones sale lo mismo; para que salgan otros Pokémon, usa «Sortear otra vez». La dificultad y las evoluciones de la receta se recalculan encima.`;
    } catch (e) { error = e.message; }
    ocupado = false;
  }
  async function quitar() {
    msg = ''; error = ''; ocupado = true;
    try { await ed.fijarReceta({ aleatorio: null }, { preguntar: false }); avisar('Aleatorio quitado', { deshacer: () => ed.deshacer() }); }
    catch (e) { error = e.message; }
    ocupado = false;
  }
</script>

<details class="azar" class:solo open={solo}>
  <summary>Aleatorio</summary>
  <p class="nota">Cambia cada Pokémon por otro de fuerza parecida (estadísticas base totales ±10 %), sin legendarios.</p><details class="mas-info"><summary>Más información</summary><p>En los salvajes, dentro de cada zona la misma especie pasa siempre a la misma. Los líderes, el Alto Mando y el Campeón reciben Pokémon de su tipo; el rival lleva la línea del inicial nuevo. Forma parte de la receta: parte del original (tras la regulación actual, si la hay) y se aplica antes de las evoluciones, la dificultad y los retoques a mano.</p></details>
  <div class="opc">
    {#if hay('zonas')}<label class="chk"><input type="checkbox" bind:checked={salv} /> Pokémon salvajes</label>{/if}
    {#if hay('entrenadores')}<label class="chk"><input type="checkbox" bind:checked={ent} /> Entrenadores</label>
      {#if ent}<div class="modo-ent" role="radiogroup" aria-label="Cómo cambian los jefes">
        <label class="chk"><input type="radio" name="modo-ent" checked={!libre} onchange={() => (libre = false)} /> Jefes con su tipo <small>(líderes y Alto Mando siguen siendo de su tipo; si no quedan, se completa con otros)</small></label>
        <label class="chk"><input type="radio" name="modo-ent" checked={libre} onchange={() => (libre = true)} /> Todo al azar <small>(también los jefes: Pegaso puede no llevar ningún Volador)</small></label>
      </div>{/if}
    {/if}
    {#if hay('regalos')}<label class="chk"><input type="checkbox" bind:checked={reg} /> Iniciales y regalos</label>{/if}
    {#if hay('encuentros')}<label class="chk"><input type="checkbox" bind:checked={enc} /> Combates fijos, Casino e intercambios <small>(los legendarios, entre ellos)</small></label>{/if}
    <label class="chk"><input type="checkbox" bind:checked={movs} /> Movimientos que aprenden</label>
  </div>
  {#if movs}
    <fieldset class="mov">
      <legend>Movimientos que aprenden</legend>
      <p class="nota">Mismos niveles que ahora, con movimientos al azar. Las evoluciones no se tocan. Parte de los movimientos tras la regulación actual de la receta, si la hay.</p>
      <label>Qué pueden aprender<select bind:value={mo.modo} aria-label="Modo del aleatorio de movimientos">
        <option value="estadisticas">Según sus estadísticas (físico, especial o ambos)</option>
        <option value="general">Cualquier movimiento</option>
      </select></label>
      {#if mo.modo === 'estadisticas'}
        <label>Diferencia para ser físico o especial (%)<input type="number" min="0" max="100" step="5" bind:value={mo.umbral} aria-label="Umbral físico/especial" /></label>
        <p class="nota">Si su Ataque supera al Ataque Especial en más de ese porcentaje, solo ataques físicos y de estado; al revés, especiales y de estado; si están parejos, de todo.{porTipo ? ' Ojo: en este hack la categoría la decide el tipo (activa Físico/Especial para usar la de cada movimiento).' : ''}</p>
      {/if}
      <div class="dos">
        <label>Del propio tipo (%)<input type="number" min="0" max="100" step="5" bind:value={mo.pctStab} aria-label="Porcentaje del propio tipo" /></label>
        <label>De estado (%)<input type="number" min="0" max="80" step="5" bind:value={mo.pctEstado} aria-label="Porcentaje de estado" /></label>
      </div>
      <label class="chk"><input type="checkbox" bind:checked={mo.progresiva} /> Potencia progresiva: ataques flojos a nivel bajo y fuertes a nivel alto</label>
      <label class="chk"><input type="checkbox" bind:checked={mo.stab1} /> Un ataque de su tipo desde el primer nivel</label>
      <label class="chk"><input type="checkbox" bind:checked={mo.sinFulminantes} /> Sin fulminantes (Fisura, Guillotina, Perforador, Frío Polar)</label>
      <label class="chk"><input type="checkbox" bind:checked={mo.mt} /> MT aleatorias (la misma cantidad que tenía; las MO no cambian)</label>
    </fieldset>
  {/if}
  <div class="fila acciones">
    <label>Semilla<input type="number" min="0" bind:value={semilla} aria-label="Semilla del aleatorio" /></label>
    <button class="prim" disabled={ocupado} onclick={() => aplicar(null)}>{hack.hijo.receta?.aleatorio ? 'Actualizar aleatorio' : 'Hacer aleatorio'}</button>

    {#if hack.hijo.receta?.aleatorio}<button class="sec" disabled={ocupado} onclick={quitar}>Quitar aleatorio</button>{/if}
  </div>
  {#if hack.hijo.receta?.aleatorio}
    {@const ra = hack.hijo.receta.aleatorio}
    <div class="resortear"><span>Sortear otra vez solo:</span>
      {#each Object.keys(PARTES).filter(k => ra[k]) as k (k)}<button class="sec" disabled={ocupado} onclick={() => aplicar(k)}>{PARTES[k]}</button>{/each}
    </div>
  {/if}
  {#if error}<p class="error">{error}</p>{/if}
  {#if msg}<p class="ok">{msg}</p>{/if}
</details>

<style>
  .modo-ent { margin: 2px 0 6px 26px; display: grid; gap: 4px; }
  .resortear { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 10px; }
  .resortear span { font-size: 14px; color: var(--sub); }
  .azar.solo { border: 0; background: none; padding: 0; margin: 0; }
  .azar.solo > summary { display: none; }
  .azar { margin: 10px 0 4px; border: 1px solid var(--line2); border-radius: 12px; padding: 10px 12px; background: var(--card2); }
  summary { cursor: pointer; font-weight: 600; min-height: 32px; display: flex; align-items: center; }
  .opc { display: flex; flex-wrap: wrap; gap: 6px 16px; margin: 6px 0; }
  .chk { display: flex; gap: 6px; align-items: center; font-size: 14px; min-height: 36px; }
  .fila { display: flex; gap: 10px; align-items: end; flex-wrap: wrap; }
  .fila label { display: grid; gap: 3px; font-size: 13px; color: var(--sub); }
  input[type=number] { width: 130px; padding: 8px; border: 1px solid var(--line2); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card); min-height: 42px; }
  .ok { font-size: 14px; color: var(--sub); }
  .mov { border: 1px solid var(--line); border-radius: 14px; padding: 8px 12px 12px; margin: 8px 0; display: grid; gap: 8px; background: var(--card); }
  .mov legend { font-weight: 700; padding: 0 4px; }
  .mov > label:not(.chk), .dos label { display: grid; gap: 3px; font-size: 13px; color: var(--sub); }
  .mov select { padding: 8px; border: 1px solid var(--line2); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card); min-height: 42px; }
  .mov .chk { align-items: flex-start; line-height: 1.35; }
  .mov .chk input { margin-top: 3px; flex: none; }
  .dos { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .dos input { width: 100%; box-sizing: border-box; }
</style>
