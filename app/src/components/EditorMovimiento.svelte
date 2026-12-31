<script>
  import { EFECTO, categoriaMov } from '../lib/ui.js';
  import TipoBadge from './TipoBadge.svelte';
  import Icono from './Icono.svelte';
  import { autoguardar } from '../lib/autoguardar.svelte.js';
  // v0.42: «antes» de cada campo respecto al juego base (orig) y Deshacer
  let { ix, m, guardar, cerrar, deshacerPaso = null, orig = null } = $props();
  let f = $state(structuredClone($state.snapshot(m)));
  const inicio = structuredClone($state.snapshot(f));
  const tocado = $derived(JSON.stringify($state.snapshot(f)) !== JSON.stringify(inicio) || cat !== catIni);
  function deshacer() { f = structuredClone(inicio); cat = catIni; }
  const antes = k => { if (!orig) return null; const o = orig[k], v = f[k] === '' ? null : f[k] == null ? null : Number(f[k]); return (o ?? null) !== v ? (o ?? '—') : null; };
  const porTipo = ix.reglas.categoria_dano === 'por_tipo';
  // Con categoría por movimiento, la que no está fijada parte de la de su tipo
  const catIni = m.categoria ?? (porTipo ? '' : categoriaMov(ix, m) ?? 'fisico');
  let cat = $state(catIni);
  const num = (v, min, max, nombre, nulo = true) => {
    if (v === '' || v == null) { if (nulo) return null; throw new Error(`${nombre}: obligatorio.`); }
    const n = Number(v);
    if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${nombre}: entero entre ${min} y ${max}${nulo ? ' o vacío' : ''}.`);
    return n;
  };
  function enviar() {
    try {
      if (!f.nombre.trim()) throw new Error('El nombre no puede estar vacío.');
      { const n = f.nombre.trim(); if (n !== m.nombre && (ix.p.movimientos ?? []).some(x => x.id !== m.id && x.nombre.toLowerCase() === n.toLowerCase())) throw new Error(`Ya hay un movimiento que se llama ${n}. Elige otro nombre: al abrir la ROM se confundirían.`); } // v1.98
      const out = { ...$state.snapshot(f), nombre: f.nombre.trim(),
        categoria: porTipo ? (cat === 'estado' ? 'estado' : null) : (!m.categoria && cat === ix.tipos.get(f.tipo)?.categoria ? null : cat || null),
        potencia: num(f.potencia, 1, 255, 'Potencia'), precision: num(f.precision, 1, 100, 'Precisión'),
        pp: num(f.pp, 1, 64, 'PP', false), prioridad: num(f.prioridad, -7, 5, 'Prioridad', false),
        descripcion: (f.descripcion ?? '').trim() };
      if (m.efecto?.probabilidad != null) out.efecto = { ...m.efecto, probabilidad: num(f.efecto?.probabilidad, 1, 100, 'Probabilidad del efecto', false) };
      // Si se reescribe la descripción, deja de ser texto de otro juego
      if (out.descripcion !== (m.descripcion ?? '')) { out.descripcion_de = null; out.descripcion_cambio = false; }
      if (!porTipo && !cat) throw new Error('Elige una categoría.');
      return guardar(out);
    } catch (e) { return e.message; }
  }
  const auto = autoguardar({ firma: () => JSON.stringify([f, cat]), guardar: enviar, deshacer: deshacerPaso, titulo: () => f.nombre });
</script>
<form class="editor" novalidate use:auto.nodo>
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
  <p class="tipos-vista"><TipoBadge {ix} id={f.tipo} />{#if orig && orig.tipo !== f.tipo}<small class="antes">antes: {ix.tipos.get(orig.tipo)?.nombre ?? orig.tipo}</small>{/if}</p>
  <div class="stats-ed">
    <label>Potencia <input type="number" inputmode="numeric" bind:value={f.potencia} placeholder="—" />{#if antes('potencia') != null}<small class="antes">antes {antes('potencia')}</small>{/if}</label>
    <label>Precisión <input type="number" inputmode="numeric" bind:value={f.precision} placeholder="—" />{#if antes('precision') != null}<small class="antes">antes {antes('precision')}</small>{/if}</label>
    <label>PP <input type="number" inputmode="numeric" bind:value={f.pp} />{#if antes('pp') != null}<small class="antes">antes {antes('pp')}</small>{/if}</label>
    <label>Prioridad <input type="number" inputmode="numeric" bind:value={f.prioridad} />{#if antes('prioridad') != null}<small class="antes">antes {antes('prioridad')}</small>{/if}</label>
  </div>
  <p class="sub">Potencia o precisión vacías = sin valor (por ejemplo, movimientos que no fallan).</p>
  {#if m.efecto?.probabilidad != null}
    <label class="prob">Probabilidad del efecto (%){#if EFECTO[m.efecto.codigo]}: {EFECTO[m.efecto.codigo].toLowerCase()}{/if}<input type="number" inputmode="numeric" min="1" max="100" bind:value={f.efecto.probabilidad} /></label>
  {/if}
  <label>Descripción <textarea rows="3" bind:value={f.descripcion}></textarea></label>
  {#if auto.error}<p class="error" role="alert">{auto.error} No se guarda hasta que lo corrijas.</p>{/if}
  <div class="acciones"><button type="button" class="prim" onclick={cerrar}>Listo</button>{#if tocado}<button type="button" class="con-ico" onclick={deshacer}><Icono n="deshacer" tam={18} />Deshacer</button>{/if}</div>
</form>

<style>
  .tipos-vista { display: flex; gap: 8px; align-items: center; margin: -4px 0 0; }
  .antes { font-size: 12.5px; font-weight: 600; color: var(--warn); }
  .con-ico { display: inline-flex; align-items: center; gap: 6px; }
</style>
