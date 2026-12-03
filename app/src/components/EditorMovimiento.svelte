<script>
  import { EFECTO } from '../lib/ui.js';
  let { ix, m, guardar, cerrar } = $props();
  let f = $state(structuredClone($state.snapshot(m)));
  const porTipo = ix.reglas.categoria_dano === 'por_tipo';
  let cat = $state(m.categoria ?? '');
  let error = $state('');
  const num = (v, min, max, nombre, nulo = true) => {
    if (v === '' || v == null) { if (nulo) return null; throw new Error(`${nombre}: obligatorio.`); }
    const n = Number(v);
    if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${nombre}: entero entre ${min} y ${max}${nulo ? ' o vacío' : ''}.`);
    return n;
  };
  function enviar(ev) {
    ev.preventDefault(); error = '';
    try {
      if (!f.nombre.trim()) throw new Error('El nombre no puede estar vacío.');
      const out = { ...$state.snapshot(f), nombre: f.nombre.trim(),
        categoria: porTipo ? (cat === 'estado' ? 'estado' : null) : (cat || null),
        potencia: num(f.potencia, 1, 255, 'Potencia'), precision: num(f.precision, 1, 100, 'Precisión'),
        pp: num(f.pp, 1, 64, 'PP', false), prioridad: num(f.prioridad, -7, 5, 'Prioridad', false),
        descripcion: (f.descripcion ?? '').trim() };
      if (m.efecto?.probabilidad != null) out.efecto = { ...m.efecto, probabilidad: num(f.efecto?.probabilidad, 1, 100, 'Probabilidad del efecto', false) };
      // Si se reescribe la descripción, deja de ser texto de otro juego
      if (out.descripcion !== (m.descripcion ?? '')) { out.descripcion_de = null; out.descripcion_cambio = false; }
      if (!porTipo && !out.categoria) throw new Error('Elige una categoría.');
      guardar(out);
    } catch (e) { error = e.message; }
  }
</script>
<form class="editor" novalidate onsubmit={enviar}>
  <label>Nombre <input bind:value={f.nombre} /></label>
  <div class="fila2">
    <label>Tipo <select bind:value={f.tipo}>{#each ix.p.tipos as t}<option value={t.id}>{t.nombre}</option>{/each}</select></label>
    <label>Categoría
      <select bind:value={cat}>
        {#if porTipo}<option value="">Según el tipo</option><option value="estado">Estado</option>
        {:else}<option value="fisico">Físico</option><option value="especial">Especial</option><option value="estado">Estado</option>{/if}
      </select>
    </label>
  </div>
  <div class="stats-ed">
    <label>Potencia <input type="number" inputmode="numeric" bind:value={f.potencia} placeholder="—" /></label>
    <label>Precisión <input type="number" inputmode="numeric" bind:value={f.precision} placeholder="—" /></label>
    <label>PP <input type="number" inputmode="numeric" bind:value={f.pp} /></label>
    <label>Prioridad <input type="number" inputmode="numeric" bind:value={f.prioridad} /></label>
  </div>
  <p class="sub">Potencia o precisión vacías = sin valor (por ejemplo, movimientos que no fallan).</p>
  {#if m.efecto?.probabilidad != null}
    <label class="prob">Probabilidad del efecto (%){#if EFECTO[m.efecto.codigo]}: {EFECTO[m.efecto.codigo].toLowerCase()}{/if}<input type="number" inputmode="numeric" min="1" max="100" bind:value={f.efecto.probabilidad} /></label>
  {/if}
  <label>Descripción <textarea rows="3" bind:value={f.descripcion}></textarea></label>
  {#if error}<p class="error">{error}</p>{/if}
  <div class="acciones"><button type="submit" class="prim">Guardar</button><button type="button" onclick={cerrar}>Cancelar</button></div>
</form>
