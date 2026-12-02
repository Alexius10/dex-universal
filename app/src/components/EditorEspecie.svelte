<script>
  import { STAT_NOMBRE } from '../lib/ui.js';
  let { ix, e, guardar, cerrar } = $props();
  // Copia editable (se inicializa una vez al abrir el editor)
  let f = $state(structuredClone($state.snapshot(e)));
  let t1 = $state(e.tipos[0] ?? ''), t2 = $state(e.tipos[1] ?? '');
  const habs = $derived([...ix.habilidades.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
  const normales = (e.habilidades ?? []).filter(x => !x.oculta);
  let h = $state([normales[0]?.id ?? '', normales[1]?.id ?? '']);
  let ho = $state((e.habilidades ?? []).find(x => x.oculta)?.id ?? '');
  let error = $state('');
  // Las habilidades ocultas existen desde la 5.ª generación
  const conOculta = Number(String(ix.reglas.motor ?? 'gen9').replace(/\D/g, '')) >= 5;
  function enviar(ev) {
    ev.preventDefault(); error = '';
    if (!f.nombre.trim()) return (error = 'El nombre no puede estar vacío.');
    if (!t1) return (error = 'Elige al menos un tipo.');
    if (t2 === t1) return (error = 'Los dos tipos no pueden ser iguales.');
    for (const s of ix.reglas.stats) {
      const v = Number(f.stats[s]);
      if (!Number.isInteger(v) || v < 1 || v > 255) return (error = `${STAT_NOMBRE[s] ?? s}: entero entre 1 y 255.`);
      f.stats[s] = v;
    }
    const out = { ...$state.snapshot(f), nombre: f.nombre.trim(), tipos: t2 ? [t1, t2] : [t1] };
    if (ix.reglas.habilidades) {
      out.habilidades = [...h.filter(Boolean).map(id => ({ id, oculta: false })), ...(ho && conOculta ? [{ id: ho, oculta: true }] : [])];
    }
    guardar(out);
  }
</script>
<form class="editor" novalidate onsubmit={enviar}>
  <label>Nombre <input bind:value={f.nombre} /></label>
  <div class="fila2">
    <label>Tipo 1 <select bind:value={t1}>{#each ix.p.tipos as t}<option value={t.id}>{t.nombre}</option>{/each}</select></label>
    <label>Tipo 2 <select bind:value={t2}><option value="">—</option>{#each ix.p.tipos as t}<option value={t.id}>{t.nombre}</option>{/each}</select></label>
  </div>
  <div class="stats-ed">
    {#each ix.reglas.stats as s}<label>{STAT_NOMBRE[s] ?? s} <input type="number" inputmode="numeric" min="1" max="255" bind:value={f.stats[s]} /></label>{/each}
  </div>
  {#if ix.reglas.habilidades}
    <div class="fila2">
      <label>Habilidad 1 <select bind:value={h[0]}><option value="">—</option>{#each habs as a}<option value={a.id}>{a.nombre}</option>{/each}</select></label>
      <label>Habilidad 2 <select bind:value={h[1]}><option value="">—</option>{#each habs as a}<option value={a.id}>{a.nombre}</option>{/each}</select></label>
      {#if conOculta}<label>Oculta <select bind:value={ho}><option value="">—</option>{#each habs as a}<option value={a.id}>{a.nombre}</option>{/each}</select></label>{/if}
    </div>
    <p class="sub">Solo se ofrecen habilidades que ya existen en el paquete.</p>
  {/if}
  {#if error}<p class="error">{error}</p>{/if}
  <div class="acciones"><button type="submit" class="prim">Guardar</button><button type="button" onclick={cerrar}>Cancelar</button></div>
</form>
