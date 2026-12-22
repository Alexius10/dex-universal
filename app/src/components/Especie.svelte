<script>
  import Sprite from './Sprite.svelte';
  import TipoBadge from './TipoBadge.svelte';
  import EditorEspecie from './EditorEspecie.svelte';
  import EditorAprendizaje from './EditorAprendizaje.svelte';
  import { aprendizajeDe } from '../lib/datos.js';
  import { colorTipo, STAT_NOMBRE, CRECIMIENTO, CATEGORIA, perfilDefensivo, fmtMult, textoEvolucion, nombreDe, categoriaMov } from '../lib/ui.js';
  let { ix, id, abrir, ed } = $props();
  let editando = $state(false), editandoAp = $state(false), confirmar = $state(false);
  const e = $derived(ix.especies.get(id));
  const dif = $derived(ix.difEsp?.get(id) ?? null);
  const nomHabs = l => l.map(h => nombreDe(ix.habilidades, h.id) + (h.oculta ? ' (oculta)' : '')).join(', ') || '—';
  const ap = $derived(aprendizajeDe(ix, e));
  const perfil = $derived(perfilDefensivo(ix, e.tipos));
  const total = $derived(Object.values(e.stats).reduce((a, b) => a + (b ?? 0), 0));
  let pestana = $state('nivel');
  // Cadena evolutiva completa: subir hasta la raíz y bajar
  const cadena = $derived.by(() => {
    let raiz = e.id, guard = 0;
    while (ix.origenEvo.has(raiz) && guard++ < 10) raiz = ix.origenEvo.get(raiz);
    const filas = [];
    const recorrer = (sid, nivel) => {
      const s = ix.especies.get(sid);
      for (const ev of s?.evoluciones ?? []) { filas.push({ de: sid, ev, nivel }); recorrer(ev.a, nivel + 1); }
    };
    recorrer(raiz, 0);
    return { raiz, filas };
  });
  const formas = $derived(ix.p.especies.filter(x => x.id !== e.id && (x.forma_de === (e.forma_de ?? e.id) || x.id === e.forma_de)));
  const filasMov = $derived.by(() => {
    if (pestana === 'nivel') return (ap.nivel ?? []).map(([lv, mv]) => ({ etiqueta: lv === 0 ? 'Evo.' : lv, mv, lv }));
    return (ap[pestana] ?? []).map(mv => ({ etiqueta: pestana === 'maquinas' ? (ix.maquinaDe.get(mv)?.nombre ?? '') : '', mv }))
      .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta) || nombreDe(ix.movimientos, a.mv).localeCompare(nombreDe(ix.movimientos, b.mv)));
  });
  const metodos = [['nivel', 'Nivel'], ['maquinas', 'Máquinas'], ['huevo', 'Huevo'], ['tutor', 'Tutor']];
</script>

<article class="ficha">
  <header class="hero" data-num={String(e.numero).padStart(3, '0')} style:--c1={colorTipo(e.tipos[0])} style:--c2={colorTipo(e.tipos[1] ?? e.tipos[0])}>
    <span class="sprite-cab"><Sprite id={e.id} numero={e.numero} tam={120} alt={e.nombre} animado /><i class="plataforma" aria-hidden="true"></i></span>
    <span class="num">N.º {String(e.numero).padStart(4, '0')}</span>
    <h1>{e.nombre}</h1>
    <div class="tipos">{#each e.tipos as t}<TipoBadge {ix} id={t} />{/each}</div>
    {#if ed.activo}
      <div class="edbar">
        {#if ed.modificado('especies', e.id) && !ed.nuevo('especies', e.id)}<span class="mod">Modificado</span>{/if}
        {#if ed.nuevo('especies', e.id)}<span class="mod">Nuevo</span>{/if}
        <button class="peq" onclick={() => (editando = !editando)}>{editando ? 'Cerrar editor' : 'Editar'}</button>
        {#if ed.modificado('especies', e.id) && !ed.nuevo('especies', e.id)}<button class="peq" onclick={() => { ed.restaurar('especies', e.id); editando = false; }}>Restaurar original</button>{/if}
        {#if !ed.deRom}<button class="peq" onclick={() => ed.duplicar('especies', e)}>Duplicar</button>{/if}
        {#if !ed.deRom || ed.nuevo('especies', e.id)}<button class="peq peligro" onclick={() => (confirmar = true)}>Eliminar</button>{/if}
      </div>
      {#if confirmar}
        {@const evoA = ix.p.especies.filter(x => (x.evoluciones ?? []).some(v => v.a === e.id))}
        {@const formasDe = ix.p.especies.filter(x => x.forma_de === e.id)}
        <div class="confirma">
          <p>¿Eliminar {e.nombre} de este hack?{#if evoA.length}{' '}{evoA.map(x => x.nombre).join(', ')} evoluciona{evoA.length > 1 ? 'n' : ''} a él: esa evolución quedará rota (aviso en Paquetes).{/if}{#if formasDe.length}{' '}Tiene {formasDe.length} forma(s) que quedarán sin base.{/if}</p>
          <p class="sub">Se puede deshacer desde Paquetes → Eliminados.</p>
          <div class="acciones"><button class="prim peligro" onclick={() => { confirmar = false; ed.eliminar('especies', e.id); }}>Eliminar</button><button onclick={() => (confirmar = false)}>Cancelar</button></div>
        </div>
      {/if}
      {#if editando}{#key `${e.id}:${ed.revision}`}<EditorEspecie {ix} {e} orig={ed.original?.('especies', e.id)} deshacerPaso={() => ed.deshacer()} guardar={x => { const a = $state.snapshot(ix.especies.get(x.id)); return ed.guardar('especies', { ...x, ...(a && 'aprendizaje' in a ? { aprendizaje: a.aprendizaje } : {}), ...(a && 'evoluciones' in a ? { evoluciones: a.evoluciones } : {}) }); }} cerrar={() => (editando = false)} />{/key}{/if}
    {/if}
    {#if dif?.tipos}<p class="cambio">Tipo cambiado · {ix.refEtiqueta ?? 'oficial'}: <span class="tipos">{#each dif.tipos as t}<TipoBadge {ix} id={t} peque />{/each}</span></p>{/if}
    {#if dif}<p class="leyenda-cambio">Los datos en ámbar cambian respecto a {dif.refNombre ?? ix.refNombre}.</p>{/if}
    {#if e.forma_de}<p class="sub">Forma de <button class="enlace" onclick={() => abrir('especie', e.forma_de)}>{nombreDe(ix.especies, e.forma_de)}</button></p>{/if}
  </header>

  <section>
    <h2>Estadísticas base</h2>
    <table class="stats">
      <tbody>
        {#each ix.reglas.stats as s}
          {@const o = dif?.stats?.[s]}
          <tr><th>{STAT_NOMBRE[s] ?? s}</th><td class="n" class:cambiado={o !== undefined}>{e.stats[s] ?? '—'}</td>
            <td class="bar"><span style:width={Math.min(100, (e.stats[s] ?? 0) / 2.55) + '%'} class:alta={(e.stats[s] ?? 0) >= 120} class:media={(e.stats[s] ?? 0) >= 80 && (e.stats[s] ?? 0) < 120} class:baja={(e.stats[s] ?? 0) < 50}></span></td>
            {#if dif?.stats}<td class="ofi">{#if o !== undefined}<span class:sube={e.stats[s] > o}>{e.stats[s] > o ? '▲' : '▼'} {ix.refEtiqueta ?? 'oficial'} {o}</span>{/if}</td>{/if}</tr>
        {/each}
        <tr class="total"><th>Total</th><td class="n" class:cambiado={!!dif?.stats}>{total}</td><td></td>{#if dif?.stats}{@const ot = Object.entries(e.stats).reduce((a, [s, v]) => a + (dif.stats[s] ?? v), 0)}<td class="ofi">{ot !== total ? `${ix.refEtiqueta ?? 'oficial'} ${ot}` : ''}</td>{/if}</tr>
      </tbody>
    </table>
  </section>

  <section>
    <h2>Debilidades y resistencias</h2>
    {#each perfil as [m, tipos]}
      <div class="mult"><span class="x" class:malo={m > 1}>{fmtMult(m)}</span><span class="tipos">{#each tipos as t}<TipoBadge {ix} id={t} peque />{/each}</span></div>
    {:else}<p class="sub">Sin modificadores.</p>{/each}
  </section>

  <section class="datos">
    {#if ix.reglas.habilidades}
      <div><h3>Habilidades</h3>
        {#each e.habilidades as h}<p>{nombreDe(ix.habilidades, h.id)}{#if h.oculta}{' '}<em>(oculta)</em>{/if}
          {#if ix.habilidades.get(h.id)?.descripcion}{@const hb = ix.habilidades.get(h.id)}<br /><small>{hb.descripcion}{#if hb.descripcion_de}{' '}<span class="nota-in" class:aviso={hb.descripcion_cambio}>(texto de {ix.nombreJuego(hb.descripcion_de)}{hb.descripcion_cambio ? '; la habilidad cambió después' : ''})</span>{/if}</small>{/if}</p>
        {:else}<p class="sub">—</p>{/each}
        {#if dif?.habilidades}<p class="cambio">Oficial: {nomHabs(dif.habilidades)}</p>{/if}
      </div>
    {/if}
    <div><h3>Crecimiento</h3><p class:cambiado={!!dif?.crecimiento}>{CRECIMIENTO[e.crecimiento] ?? e.crecimiento}</p>{#if dif?.crecimiento}<p class="cambio">Oficial: {CRECIMIENTO[dif.crecimiento]}</p>{/if}</div>
    <div><h3>Ratio de captura</h3><p class:cambiado={dif?.ratio_captura !== undefined}>{e.ratio_captura}</p>{#if dif?.ratio_captura !== undefined}<p class="cambio">Oficial: {dif.ratio_captura}</p>{/if}</div>
    {#if e.objetos_salvaje && (e.objetos_salvaje.comun || e.objetos_salvaje.raro)}<div><h3>Lleva en estado salvaje</h3><p>{[e.objetos_salvaje.comun && `${ix.objetos.get(e.objetos_salvaje.comun)?.nombre ?? e.objetos_salvaje.comun} (50 %)`, e.objetos_salvaje.raro && `${ix.objetos.get(e.objetos_salvaje.raro)?.nombre ?? e.objetos_salvaje.raro} (5 %)`].filter(Boolean).join(', ')}</p></div>{/if}
    {#if ix.reglas.genero}<div><h3>Género</h3><p>{e.ratio_hembra == null ? 'Sin género' : `${+(e.ratio_hembra * 100).toFixed(1)} % hembra`}</p></div>{/if}
  </section>

  {#if cadena.filas.length}
    <section>
      <h2>Evolución</h2>
      <ul class="evo">
        <li><button class="enlace" class:actual={cadena.raiz === e.id} onclick={() => abrir('especie', cadena.raiz)}>{nombreDe(ix.especies, cadena.raiz)}</button></li>
        {#each cadena.filas as f}
          <li style:padding-left={(f.nivel + 1) * 16 + 'px'}>→ <button class="enlace" class:actual={f.ev.a === e.id} onclick={() => abrir('especie', f.ev.a)}>{nombreDe(ix.especies, f.ev.a)}</button>
            <small>{textoEvolucion(ix, f.ev)}</small></li>
        {/each}
      </ul>
      {#if dif?.evoluciones}
        <p class="cambio">Evolución cambiada · {ix.refEtiqueta ?? 'oficial'}: {dif.evoluciones.length ? dif.evoluciones.map(v => `${nombreDe(ix.especies, v.a)} (${textoEvolucion(ix, v)})`).join('; ') : 'no evoluciona'}</p>
      {/if}
    </section>
  {:else if dif?.evoluciones?.length}
    <section><h2>Evolución</h2><p class="cambio">En el {ix.refEtiqueta ?? 'oficial'} evoluciona: {dif.evoluciones.map(v => `${nombreDe(ix.especies, v.a)} (${textoEvolucion(ix, v)})`).join('; ')}. En este juego no evoluciona.</p></section>
  {/if}

  {#if formas.length}
    <section><h2>Otras formas</h2>
      <p class="formas">{#each formas as f}<button class="enlace" onclick={() => abrir('especie', f.id)}>{f.nombre}</button>{/each}</p>
    </section>
  {/if}

  <section>
    <h2>Movimientos</h2>
    {#if ap.heredado}<p class="sub">Usa los movimientos de {nombreDe(ix.especies, ap.heredado)}.</p>{/if}
    {#if ed.activo}
      <div class="edbar"><button class="peq" onclick={() => (editandoAp = !editandoAp)}>{editandoAp ? 'Cerrar editor de movimientos' : 'Editar movimientos'}</button></div>
      {#if editandoAp}{#key `${e.id}:${ed.revision}`}<EditorAprendizaje {ix} {e} {ap} deshacerPaso={() => ed.deshacer()} guardar={ap2 => ed.guardar('especies', { ...$state.snapshot(ix.especies.get(e.id) ?? e), aprendizaje: ap2 })} cerrar={() => (editandoAp = false)} />{/key}{/if}
    {/if}
    <div class="pestanas" role="tablist">
      {#each metodos as [k, t]}<button role="tab" aria-selected={pestana === k} class:on={pestana === k} onclick={() => (pestana = k)}>{t} <small>{(ap[k] ?? []).length}</small></button>{/each}
    </div>
    <table class="movs">
      <thead><tr><th></th><th>Movimiento</th><th>Tipo</th><th class="colcat">Cat.</th><th class="n">Pot.</th><th class="n">Prec.</th></tr></thead>
      <tbody>
        {#each filasMov as f}
          {@const m = ix.movimientos.get(f.mv)}
          {#if m}
            {@const nuevo = dif && (pestana === 'nivel' ? dif.nivelNuevo.has(`${f.lv}|${f.mv}`) : dif[pestana + 'Nuevo']?.has(f.mv))}
            {@const antes = nuevo && pestana === 'nivel' ? dif.nivelAntes.get(f.mv) : undefined}
            <tr onclick={() => abrir('movimiento', m.id)} class="click">
              <td class="et">{f.etiqueta}</td><td><button class="enlace">{m.nombre}</button>{#if nuevo}{' '}<span class="tag-cambio">{antes !== undefined ? `antes nv. ${antes}` : 'nuevo'}</span>{/if}</td><td><TipoBadge {ix} id={m.tipo} peque /></td>
              <td class="colcat">{#if CATEGORIA[categoriaMov(ix, m)]}<span class="cat cat-{categoriaMov(ix, m)}">{CATEGORIA[categoriaMov(ix, m)].slice(0, 3)}</span>{:else}—{/if}</td><td class="n">{m.potencia ?? '—'}</td><td class="n">{m.precision ?? '—'}</td>
            </tr>
          {/if}
        {:else}<tr><td colspan="6" class="sub">Ninguno.</td></tr>{/each}
      </tbody>
    </table>
    {#if dif}
      {@const quit = pestana === 'nivel' ? dif.nivelQuitado.map(x => x[1]) : dif[pestana + 'Quitado'] ?? []}
      {#if quit.length}<p class="cambio">Quitados respecto al {ix.refEtiqueta ?? 'oficial'}: {quit.map(x => nombreDe(ix.movimientos, x)).join(', ')}</p>{/if}
    {/if}
  </section>
</article>
