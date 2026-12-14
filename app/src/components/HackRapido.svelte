<script>
  import { avisar } from '../lib/dialogo.svelte.js';
  // Hack rápido (v0.62): elegir en una pantalla y aplicar todo de una vez. Rellena la receta del hack entera (v0.83).
  import { cargarResuelto } from '../lib/datos.js';
  import { cargarFuentes } from '../lib/actualizar.js';
  import { calcularHackRapido, recetaDeRapido } from '../lib/hackRapido.js';
  import { PERFILES } from '../lib/dificultad.js';
  import { propios, propioDe, describir, guardarPropio } from '../lib/perfilesPropios.svelte.js';
  import { crearCodigo, leerCodigo } from '../lib/codigoRapido.js';
  let { ix, ed, hack, importados, irA } = $props();

  let o = $state({ regMov: true, regEsp: true, salv: false, ent: false, libre: false, reg: false, movs: false, evo: true, perfil: 'dificil', semilla: Math.floor(Math.random() * 1e6), mejoras: { limite: true, caramelo: true, repelente: true, correr: true, mt: true, texto: true, obediencia: true, botiquin: true, mo: true, recordador: true } });
  let ocupado = $state(false), error = $state(''), hecho = $state(null);
  // v0.77: código del Hack rápido. Un perfil propio que llega en un código se usa sin guardarlo (se puede guardar)
  let propioCodigo = $state(null), textoCodigo = $state(''), errCodigo = $state(''), codigo = $state(hack.hijo.fragua?.codigoRapido ?? ''), copiado = $state(false);
  const perfilDe = k => (k === 'propio:codigo' ? propioCodigo : propioDe(k));
  function usarCodigo() {
    errCodigo = '';
    try {
      const r = leerCodigo(textoCodigo);
      if (r.juego !== hack.base.manifiesto.juego_base) throw new Error('Este código es de otro juego.');
      const mejoras = { ...o.mejoras, ...r.o.mejoras };
      Object.assign(o, r.o, { mejoras });
      if (r.propio) { propioCodigo = r.propio; o.perfil = 'propio:codigo'; }
      textoCodigo = '';
      avisar('Opciones del código cargadas. Revísalas y pulsa «Aplicar todo»');
    } catch (e) { errCodigo = e.message; }
  }
  function guardarDelCodigo() {
    try { const id = guardarPropio(propioCodigo.nombre, propioCodigo.cfg); o.perfil = `propio:${id}`; propioCodigo = null; avisar('Perfil guardado'); }
    catch (e) { error = e.message; }
  }
  async function copiar() { try { await navigator.clipboard.writeText(codigo); copiado = true; setTimeout(() => (copiado = false), 2000); } catch { copiado = false; } }
  const hay = s => (hack.base[s] ?? []).length > 0;

  async function aplicar() {
    error = ''; hecho = null;
    const sem = Number(o.semilla);
    if (!Number.isInteger(sem) || sem < 0 || sem > 4294967295) { error = 'La semilla debe ser un número entero entre 0 y 4294967295.'; return; }
    ocupado = true;
    try {
      const fuentes = o.regMov || o.regEsp ? await cargarFuentes(id => cargarResuelto(id, importados)) : null;
      const pr = perfilDe(o.perfil);
      if (o.perfil.startsWith('propio:') && !pr) { error = 'Ese perfil ya no existe.'; ocupado = false; return; }
      const r = calcularHackRapido($state.snapshot(ix.p), hack.base, fuentes, { ...$state.snapshot(o), semilla: sem, perfilCfg: pr ? $state.snapshot(pr) : null });
      let cod = '';
      try { cod = crearCodigo(hack.base.manifiesto.juego_base, { ...$state.snapshot(o), semilla: sem }, pr ? $state.snapshot(pr) : null); } catch {}
      // v0.83: el Hack rápido rellena la receta entera; las mejoras del juego (reglas y sus objetos) van aparte
      const receta = recetaDeRapido({ ...$state.snapshot(o), semilla: sem, perfilCfg: pr ? $state.snapshot(pr) : null });
      const datos = Object.fromEntries(['objetos_mapa', 'tiendas', 'objetos'].filter(s => r.porSeccion[s]).map(s => [s, r.porSeccion[s]]));
      await ed.copia('Antes del hack rápido');
      await ed.fijarReceta(receta, { reglas: { ...r.reglas, jefes_cristal: null }, datos, fragua: { dificultad: null, difCfg: null, codigoRapido: cod || null } });
      codigo = cod;
      hecho = r.resumen;
      avisar('Hack rápido aplicado', { deshacer: () => ed.deshacer() });
    } catch (e) { error = e.message; }
    ocupado = false;
  }
</script>

<p class="sub">Elige y aplica todo de una vez. Después puedes retocar cualquier cosa en su sección o deshacerlo con un solo Deshacer.</p>

{#if hack.base.manifiesto.juego_base === 'cristal'}
  <details class="hr-codigo">
    <summary>¿Tienes un código de Hack rápido?</summary>
    <div class="cod-fila">
      <label class="sr" for="hr-cod">Código</label>
      <input id="hr-cod" type="text" bind:value={textoCodigo} placeholder="FR1-C-…" autocomplete="off" spellcheck="false" />
      <button class="sec" disabled={!textoCodigo.trim()} onclick={usarCodigo}>Usar código</button>
    </div>
    {#if errCodigo}<p class="error">{errCodigo}</p>{/if}
    <p class="nota">Rellena las opciones de abajo como las tenía quien te lo pasó. Con la misma ROM base y la misma versión de Fragua sale el mismo hack.</p>
  </details>
{/if}

<fieldset class="hr-paso">
  <legend>1. Regulación actual</legend>
  <label class="chk"><input type="checkbox" bind:checked={o.regMov} /> Movimientos como en los juegos recientes</label>
  <label class="chk"><input type="checkbox" bind:checked={o.regEsp} /> Pokémon como en los juegos recientes (estadísticas, tipos, movimientos y MT)</label>
</fieldset>

<fieldset class="hr-paso">
  <legend>2. Aleatorio</legend>
  {#if hay('zonas')}<label class="chk"><input type="checkbox" bind:checked={o.salv} /> Pokémon salvajes</label>{/if}
  {#if hay('entrenadores')}<label class="chk"><input type="checkbox" bind:checked={o.ent} /> Entrenadores</label>
    {#if o.ent}<div class="modo-ent" role="radiogroup" aria-label="Cómo cambian los jefes">
      <label class="chk"><input type="radio" name="hr-modo-ent" checked={!o.libre} onchange={() => (o.libre = false)} /> Jefes con su tipo</label>
      <label class="chk"><input type="radio" name="hr-modo-ent" checked={o.libre} onchange={() => (o.libre = true)} /> Todo al azar <small>(también líderes y Alto Mando)</small></label>
    </div>{/if}
  {/if}
  {#if hay('regalos')}<label class="chk"><input type="checkbox" bind:checked={o.reg} /> Iniciales y regalos</label>{/if}
  <label class="chk"><input type="checkbox" bind:checked={o.movs} /> Movimientos que aprenden (según sus estadísticas)</label>
</fieldset>

<fieldset class="hr-paso">
  <legend>3. Evoluciones</legend>
  <label class="chk"><input type="checkbox" bind:checked={o.evo} /> Evolución sin intercambio</label>
  <p class="nota">Los Pokémon que evolucionan por intercambio lo hacen a un nivel o con una piedra (por ejemplo, Kadabra a nivel 37 y Slowpoke con Piedra Agua). Se pueden cambiar después en Evoluciones.</p>
</fieldset>

<fieldset class="hr-paso">
  <legend>4. Dificultad</legend>
  <div class="perfiles" role="radiogroup" aria-label="Perfil de dificultad">
    {#each Object.entries(PERFILES) as [k, pf] (k)}
      <button role="radio" aria-checked={o.perfil === k} class:on={o.perfil === k} onclick={() => (o.perfil = k)}>{pf.nombre}</button>
    {/each}
    {#if propioCodigo}<button role="radio" class="propio" aria-checked={o.perfil === 'propio:codigo'} class:on={o.perfil === 'propio:codigo'} onclick={() => (o.perfil = 'propio:codigo')} title="Perfil que venía en el código">{propioCodigo.nombre}</button>{/if}
    {#each propios.lista as pr (pr.id)}
      <button role="radio" class="propio" aria-checked={o.perfil === `propio:${pr.id}`} class:on={o.perfil === `propio:${pr.id}`} onclick={() => (o.perfil = `propio:${pr.id}`)} title="Perfil guardado por ti">{pr.nombre}</button>
    {/each}
  </div>
  {#if o.perfil === 'propio:codigo' && propioCodigo}<p class="nota">Perfil del código: {describir(propioCodigo.cfg)}. <button class="link" onclick={guardarDelCodigo}>Guardarlo en mis perfiles</button></p>{:else}
  <p class="nota">{propioDe(o.perfil) ? `Tu perfil: ${describir(propioDe(o.perfil).cfg)}.` : o.perfil === 'normal' ? 'Los entrenadores quedan con sus niveles originales (o como salgan del aleatorio), pero sin Pokémon repetidos.' : o.perfil === 'dificil' ? 'Niveles +15 %. Jefes con 4, 5 y 6 Pokémon según el tramo, buenos movimientos, objetos, IA más lista y curas.' : 'Niveles +30 %. Jefes con 6 Pokémon, buenos movimientos, objetos competitivos, IA más lista y curas.'} Los detalles se cambian luego en Dificultad.</p>{/if}
</fieldset>

{#if hack.base.manifiesto.juego_base === 'cristal'}
  <fieldset class="hr-paso">
    <legend>5. Mejoras del juego</legend>
    <label class="chk"><input type="checkbox" bind:checked={o.mejoras.limite} /> Límite de nivel (topes automáticos)</label>
    <label class="chk"><input type="checkbox" bind:checked={o.mejoras.caramelo} /> Caramelo Raro infinito</label>
    <label class="chk"><input type="checkbox" bind:checked={o.mejoras.repelente} /> Repelente infinito</label>
    <label class="chk"><input type="checkbox" bind:checked={o.mejoras.correr} /> Correr con B</label>
    <label class="chk"><input type="checkbox" bind:checked={o.mejoras.mt} /> MT reutilizables</label>
    <label class="chk"><input type="checkbox" bind:checked={o.mejoras.texto} /> Texto rápido por defecto</label>
    <label class="chk"><input type="checkbox" bind:checked={o.mejoras.obediencia} /> Obediencia total</label>
    <label class="chk"><input type="checkbox" bind:checked={o.mejoras.botiquin} /> Centro Pokémon portátil (Botiquín)</label>
    <label class="chk"><input type="checkbox" bind:checked={o.mejoras.recordador} /> Recordador de movimientos (gratis)</label>
    <label class="chk"><input type="checkbox" bind:checked={o.mejoras.mo} /> MO sin enseñarlas (salvo Vuelo y Destello)</label>
  </fieldset>
{/if}

<div class="fila">
  <label>Semilla<input type="number" min="0" bind:value={o.semilla} aria-label="Semilla del hack rápido" /></label>
  <div class="acciones"><button class="prim" disabled={ocupado} onclick={aplicar}>{ocupado ? 'Aplicando…' : 'Aplicar todo'}</button></div>
</div>

{#if error}<p class="error">{error}</p>{/if}
{#if hecho}
  <div class="hecho">
    <b>Hecho</b>
    <ul>{#each hecho as h (h)}<li>{h}</li>{/each}</ul>
    <div class="acciones"><button class="prim" onclick={() => irA('generar')}>Generar la ROM</button></div>
  </div>
{/if}
{#if codigo}
  <div class="hr-cod-final">
    <b>Código de este hack</b>
    <p class="nota">Pásalo a quien quiera crear el mismo hack: lo pega en «¿Tienes un código?». No incluye los cambios que hagas a mano después.</p>
    <div class="cod-fila"><code>{codigo}</code><button class="sec" onclick={copiar}>{copiado ? 'Copiado' : 'Copiar'}</button></div>
  </div>
{/if}

<style>
  .modo-ent { margin: 2px 0 6px 26px; display: grid; gap: 4px; }
  .hr-paso { border: 1px solid var(--line); border-radius: 14px; padding: 8px 12px 12px; margin: 10px 0; display: grid; gap: 4px; background: var(--card); }
  .hr-paso legend { font-weight: 700; padding: 0 4px; }
  .chk { align-items: flex-start; line-height: 1.35; min-height: 36px; }
  .chk input { margin-top: 3px; flex: none; accent-color: var(--red); width: 18px; height: 18px; }
  .perfiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 4px 0; }
  .perfiles button { padding: 10px 4px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--card); font-weight: 700; font-size: 13.5px; cursor: pointer; color: var(--ink); }
  .perfiles button.on { border-color: var(--red); background: var(--hundido); box-shadow: inset 0 0 0 1px var(--red); }
  .fila { display: flex; gap: 10px; align-items: end; flex-wrap: wrap; margin: 10px 0; }
  .fila label { display: grid; gap: 3px; font-size: 13px; color: var(--sub); }
  .fila input { width: 130px; padding: 8px; border: 1px solid var(--line2); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card); min-height: 42px; }
  .hecho { border: 1px solid var(--line); border-radius: 14px; padding: 10px 14px; background: var(--card); }
  .hecho ul { margin: 6px 0 10px; padding-left: 18px; }
  .nota { color: var(--sub); font-size: 13px; margin: 0; }
  .perfiles button.propio { border-style: dashed; }
  .hr-codigo { border: 1px dashed var(--line2); border-radius: 14px; padding: 4px 12px; margin: 10px 0; background: var(--card); }
  .hr-codigo summary { min-height: 40px; display: flex; align-items: center; font-weight: 600; cursor: pointer; }
  .cod-fila { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin: 6px 0; }
  .cod-fila input { flex: 1 1 200px; font-family: ui-monospace, monospace; }
  .cod-fila code { flex: 1 1 200px; font-size: 14px; padding: 10px 12px; background: var(--hundido); border-radius: 10px; overflow-wrap: anywhere; user-select: all; }
  .sec { min-height: 44px; padding: 0 16px; border-radius: 12px; border: 1.5px solid var(--line2); background: var(--card); color: var(--ink); font-weight: 700; cursor: pointer; }
  .sec:disabled { opacity: .5; cursor: default; }
  .hr-cod-final { border: 1px solid var(--line); border-radius: 14px; padding: 12px; margin: 12px 0; background: var(--card); }
  .link { background: none; border: 0; padding: 0; color: var(--red); font-weight: 700; cursor: pointer; text-decoration: underline; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
