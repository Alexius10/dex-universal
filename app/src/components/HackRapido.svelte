<script>
  import { confirmar, avisar } from '../lib/dialogo.svelte.js';
  // Hack rápido (v0.62): elegir en una pantalla y aplicar todo de una vez. Parte del juego original en lo que toca.
  import { cargarResuelto } from '../lib/datos.js';
  import { cargarFuentes } from '../lib/actualizar.js';
  import { calcularHackRapido } from '../lib/hackRapido.js';
  import { PERFILES } from '../lib/dificultad.js';
  import { propios, propioDe, describir } from '../lib/perfilesPropios.svelte.js';
  let { ix, ed, hack, importados, irA } = $props();

  let o = $state({ regMov: true, regEsp: true, salv: false, ent: false, reg: false, movs: false, evo: true, perfil: 'dificil', semilla: Math.floor(Math.random() * 1e6), mejoras: { limite: true, caramelo: true, repelente: true, correr: true, mt: true, texto: true, obediencia: true, botiquin: true, mo: true } });
  let ocupado = $state(false), error = $state(''), hecho = $state(null);
  const hay = s => (hack.base[s] ?? []).length > 0;
  const NOMBRES = { movimientos: 'Movimientos', especies: 'Pokémon', zonas: 'Pokémon salvajes', entrenadores: 'Entrenadores', regalos: 'Iniciales y regalos', objetos_mapa: 'Objetos del suelo', tiendas: 'Tiendas' };

  async function aplicar() {
    error = ''; hecho = null;
    const sem = Number(o.semilla);
    if (!Number.isInteger(sem) || sem < 0) { error = 'La semilla debe ser un número entero positivo.'; return; }
    ocupado = true;
    try {
      const fuentes = o.regMov || o.regEsp ? await cargarFuentes(id => cargarResuelto(id, importados)) : null;
      const pr = propioDe(o.perfil);
      if (o.perfil.startsWith('propio:') && !pr) { error = 'Ese perfil ya no existe.'; ocupado = false; return; }
      const r = calcularHackRapido($state.snapshot(ix.p), hack.base, fuentes, { ...$state.snapshot(o), semilla: sem, perfilCfg: pr ? $state.snapshot(pr) : null });
      const tocadas = Object.keys(r.porSeccion).filter(s => JSON.stringify(ix.p[s] ?? []) !== JSON.stringify(hack.base[s] ?? []));
      if (tocadas.length && !await confirmar({ titulo: '¿Sustituir tus cambios?', texto: 'El hack rápido parte del juego original en estas secciones y sustituye lo que hayas cambiado en ellas. Se guarda una copia antes.', lista: tocadas.map(s => NOMBRES[s] ?? s), si: 'Aplicar' })) { ocupado = false; return; }
      await ed.copia('Antes del hack rápido');
      await ed.aplicarTodo(r.porSeccion, r.reglas, r.fragua);
      hecho = r.resumen;
      avisar('Hack rápido aplicado', { deshacer: () => ed.deshacer() });
    } catch (e) { error = e.message; }
    ocupado = false;
  }
</script>

<p class="sub">Elige y aplica todo de una vez. Después puedes retocar cualquier cosa en su sección o deshacerlo con un solo Deshacer.</p>

<fieldset class="hr-paso">
  <legend>1. Regulación actual</legend>
  <label class="chk"><input type="checkbox" bind:checked={o.regMov} /> Movimientos como en los juegos recientes</label>
  <label class="chk"><input type="checkbox" bind:checked={o.regEsp} /> Pokémon como en los juegos recientes (estadísticas, tipos, movimientos y MT)</label>
</fieldset>

<fieldset class="hr-paso">
  <legend>2. Aleatorio</legend>
  {#if hay('zonas')}<label class="chk"><input type="checkbox" bind:checked={o.salv} /> Pokémon salvajes</label>{/if}
  {#if hay('entrenadores')}<label class="chk"><input type="checkbox" bind:checked={o.ent} /> Entrenadores</label>{/if}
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
    {#each propios.lista as pr (pr.id)}
      <button role="radio" class="propio" aria-checked={o.perfil === `propio:${pr.id}`} class:on={o.perfil === `propio:${pr.id}`} onclick={() => (o.perfil = `propio:${pr.id}`)} title="Perfil guardado por ti">{pr.nombre}</button>
    {/each}
  </div>
  <p class="nota">{propioDe(o.perfil) ? `Tu perfil: ${describir(propioDe(o.perfil).cfg)}.` : o.perfil === 'normal' ? 'Los entrenadores quedan como en el original (o como salgan del aleatorio).' : o.perfil === 'dificil' ? 'Niveles +15 %. Jefes con 4, 5 y 6 Pokémon según el tramo, buenos movimientos, objetos, IA más lista y curas.' : 'Niveles +30 %. Jefes con 6 Pokémon, buenos movimientos, objetos competitivos, IA más lista y curas.'} Los detalles se cambian luego en Dificultad.</p>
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

<style>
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
</style>
