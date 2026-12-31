<script>
  import { STAT_NOMBRE } from '../lib/ui.js';
  import TipoBadge from './TipoBadge.svelte';
  import Icono from './Icono.svelte';
  import ElegirObjeto from './ElegirObjeto.svelte'; // v1.48
  import { autoguardar } from '../lib/autoguardar.svelte.js';
  // v0.42: barras de estadísticas, total y «antes» respecto al juego base (orig)
  let { ix, e, guardar, cerrar, deshacerPaso = null, orig = null } = $props();
  // Copia editable (se inicializa una vez al abrir el editor)
  let f = $state(structuredClone($state.snapshot(e)));
  let t1 = $state(e.tipos[0] ?? ''), t2 = $state(e.tipos[1] ?? '');
  const total = $derived(ix.reglas.stats.reduce((a, s) => a + (Number(f.stats[s]) || 0), 0));
  const totalOrig = orig ? ix.reglas.stats.reduce((a, s) => a + (orig.stats?.[s] ?? 0), 0) : null;
  const inicio = { f: structuredClone($state.snapshot(f)), t1: e.tipos[0] ?? '', t2: e.tipos[1] ?? '' };
  const tocado = $derived(JSON.stringify($state.snapshot(f)) !== JSON.stringify(inicio.f) || t1 !== inicio.t1 || t2 !== inicio.t2);
  const tiposOrig = orig && JSON.stringify(orig.tipos) !== JSON.stringify(e.tipos) ? orig.tipos : null;
  const habs = $derived([...ix.habilidades.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
  const normales = (e.habilidades ?? []).filter(x => !x.oculta);
  let h = $state([normales[0]?.id ?? '', normales[1]?.id ?? '']);
  let ho = $state((e.habilidades ?? []).find(x => x.oculta)?.id ?? '');
  // Las habilidades ocultas existen desde la 5.ª generación
  const conOculta = Number(String(ix.reglas.motor ?? 'gen9').replace(/\D/g, '')) >= 5;
  const inicioH = [...h], inicioHo = ho;
  function deshacer() { f = structuredClone(inicio.f); t1 = inicio.t1; t2 = inicio.t2; h = [...inicioH]; ho = inicioHo; }
  // Mismos cortes que la ficha: < 50 rojo, 50-79 ámbar, 80-119 verde claro, ≥ 120 verde
  const color = v => (v >= 120 ? 'alta' : v >= 80 ? 'media' : v >= 50 ? 'baja' : 'muybaja');
  const porNomObj = new Map((ix.p.objetos ?? []).map(o => [o.nombre.toLowerCase(), o.id]));
  let malObj = $state('');
  function ponerObj(k, v) { const t = v.trim(), id = t ? porNomObj.get(t.toLowerCase()) : null; malObj = id === undefined ? `El objeto «${t}» no existe.` : ''; if (!malObj) f.objetos_salvaje[k] = id; }
  function enviar() {
    if (!f.nombre.trim()) return 'El nombre no puede estar vacío.';
    { const n = f.nombre.trim(); if (n !== e.nombre && (ix.p.especies ?? []).some(x => x.id !== e.id && x.nombre.toLowerCase() === n.toLowerCase())) return `Ya hay un Pokémon que se llama ${n}. Elige otro nombre: al abrir la ROM se confundirían.`; } // v1.98
    if (!t1) return 'Elige al menos un tipo.';
    if (t2 === t1) return 'Los dos tipos no pueden ser iguales.';
    for (const s of ix.reglas.stats) {
      const v = Number(f.stats[s]);
      if (!Number.isInteger(v) || v < 1 || v > 255) return `${STAT_NOMBRE[s] ?? s}: entero entre 1 y 255.`;
      f.stats[s] = v;
    }
    const out = { ...$state.snapshot(f), nombre: f.nombre.trim(), tipos: t2 ? [t1, t2] : [t1] };
    if (ix.reglas.habilidades) {
      out.habilidades = [...h.filter(Boolean).map(id => ({ id, oculta: false })), ...(ho && conOculta ? [{ id: ho, oculta: true }] : [])];
    }
    return guardar(out);
  }
  const auto = autoguardar({ firma: () => JSON.stringify([f, t1, t2, h, ho]), guardar: enviar, deshacer: deshacerPaso, titulo: () => f.nombre });
</script>
<form class="editor" novalidate use:auto.nodo>
  <label>Nombre <input bind:value={f.nombre} /></label>
  <div class="fila2">
    <label>Tipo 1 <select bind:value={t1}>{#each ix.p.tipos as t}<option value={t.id}>{t.nombre}</option>{/each}</select></label>
    <label>Tipo 2 <select bind:value={t2}><option value="">—</option>{#each ix.p.tipos as t}<option value={t.id}>{t.nombre}</option>{/each}</select></label>
  </div>
  <p class="tipos-vista">{#if t1}<TipoBadge {ix} id={t1} />{/if}{#if t2 && t2 !== t1}<TipoBadge {ix} id={t2} />{/if}{#if tiposOrig}<span class="antes">antes: {tiposOrig.map(x => ix.tipos.get(x)?.nombre ?? x).join(' / ')}</span>{/if}</p>
  <div class="stats-ed2">
    {#each ix.reglas.stats as s}
      {@const v = Number(f.stats[s]) || 0}
      {@const o = orig?.stats?.[s]}
      <label class="st">
        <span class="nom">{STAT_NOMBRE[s] ?? s}</span>
        <input type="number" inputmode="numeric" min="1" max="255" bind:value={f.stats[s]} />
        <span class="barra-st"><span class={color(v)} style:width="{Math.min(100, v / 2.55)}%"></span></span>
        <span class="ant">{#if o != null && o !== v}<span class:sube={v > o}>{v > o ? '▲' : '▼'} {o}</span>{/if}</span>
      </label>
    {/each}
    <div class="st total"><span class="nom">Total</span><b>{total}</b><span></span><span class="ant">{#if totalOrig != null && totalOrig !== total}<span class:sube={total > totalOrig}>{total > totalOrig ? '▲' : '▼'} {totalOrig}</span>{/if}</span></div>
  </div>
  {#if orig}<p class="sub">▲▼ = valor en el juego base.</p>{/if}
  {#if ix.reglas.habilidades}
    <div class="fila2">
      <label>Habilidad 1 <select bind:value={h[0]}><option value="">—</option>{#each habs as a}<option value={a.id}>{a.nombre}</option>{/each}</select></label>
      <label>Habilidad 2 <select bind:value={h[1]}><option value="">—</option>{#each habs as a}<option value={a.id}>{a.nombre}</option>{/each}</select></label>
      {#if conOculta}<label>Oculta <select bind:value={ho}><option value="">—</option>{#each habs as a}<option value={a.id}>{a.nombre}</option>{/each}</select></label>{/if}
    </div>
    <p class="sub">Solo se ofrecen habilidades que ya existen en este juego.</p>
  {/if}
  {#if f.objetos_salvaje}
    {@const objs = [...(ix.p.objetos ?? [])].filter(o => o.bolsillo !== 'clave').sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))}
    <div class="fila2">
      <div class="ob-c"><span>Objeto que lleva (50 %)</span><ElegirObjeto {ix} valor={f.objetos_salvaje.comun} cambia={v => ponerObj('comun', v)} etiqueta="Objeto que lleva (50 %)" vacio="Ninguno" lista={objs} /></div>
      <div class="ob-c"><span>Objeto raro (5 %)</span><ElegirObjeto {ix} valor={f.objetos_salvaje.raro} cambia={v => ponerObj('raro', v)} etiqueta="Objeto raro (5 %)" vacio="Ninguno" lista={objs} /></div>
    </div>
    <p class="sub">Lo que puede llevar cuando lo encuentras salvaje. Ej.: Pikachu con Bola Luminosa. Si pones el mismo objeto en los dos, lo lleva siempre.</p>
  {/if}
  {#if malObj}<p class="error" role="alert">{malObj}</p>{/if}
  {#if auto.error}<p class="error" role="alert">{auto.error} No se guarda hasta que lo corrijas.</p>{/if}
  <div class="acciones"><button type="button" class="prim" onclick={cerrar}>Listo</button>{#if tocado}<button type="button" class="con-ico" onclick={deshacer}><Icono n="deshacer" tam={18} />Deshacer</button>{/if}</div>
</form>

<style>
  .tipos-vista { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: -4px 0 0; min-height: 26px; }
  .antes { font-size: 13px; color: var(--warn); margin-left: 4px; }
  .stats-ed2 { display: grid; gap: 6px; }
  .st { display: grid !important; grid-template-columns: 92px 74px 1fr 64px; gap: 10px !important; align-items: center; }
  .st .nom { font-size: 13.5px; color: var(--sub); font-weight: 600; }
  .st input { text-align: center; font-weight: 700 !important; padding: 6px !important; min-height: 40px !important; }
  .st.total b { text-align: center; font: 700 16px var(--texto); color: var(--ink); }
  .st.total { padding-top: 6px; border-top: 1px solid var(--line); }
  .barra-st { height: 10px; border-radius: 99px; background: var(--hundido); overflow: hidden; }
  .barra-st > span { display: block; height: 100%; border-radius: 99px; transition: width var(--t-media) var(--curva); }
  .muybaja { background: #d9534f; } .baja { background: var(--ambar); } .media { background: #9ccc65; } .alta { background: #43a047; }
  .ant { font-size: 12.5px; color: var(--red2); white-space: nowrap; font-weight: 600; }
  .ant .sube { color: var(--good); }
  .con-ico { display: inline-flex; align-items: center; gap: 6px; }
  @media (max-width: 420px) { .st { grid-template-columns: 78px 64px 1fr 52px; gap: 8px !important; } }
</style>
