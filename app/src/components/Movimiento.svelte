<script>
  import TipoBadge from './TipoBadge.svelte';
  import EditorMovimiento from './EditorMovimiento.svelte';
  import { CATEGORIA, EFECTO, categoriaMov, nombreDe, colorTipo } from '../lib/ui.js';
  let { ix, id, abrir, ed } = $props();
  let editando = $state(false), confirmar = $state(false);
  const m = $derived(ix.movimientos.get(id));
  const dif = $derived(ix.difMov?.get(id) ?? null);
  const cat = $derived(categoriaMov(ix, m));
  const quien = $derived.by(() => {
    const g = { nivel: [], maquinas: [], huevo: [], tutor: [] };
    for (const a of ix.aprendices.get(id) ?? []) g[a.metodo]?.push(a);
    g.nivel.sort((a, b) => a.nivel - b.nivel);
    return g;
  });
  const mq = $derived(ix.maquinaDe.get(id));
  const TIT = { nivel: 'Por nivel', maquinas: 'Por máquina', huevo: 'Por huevo', tutor: 'Por tutor' };
</script>
<article class="ficha">
  <header class="hero" style:--c1={colorTipo(m.tipo)} style:--c2={colorTipo(m.tipo)}>
    <h1>{m.nombre}</h1>
    {#if ed.activo && ed.nuevo('movimientos', m.id)}<span class="mod">Nuevo</span>{/if}
    <div class="tipos"><TipoBadge {ix} id={m.tipo} /> <span class="cat">{CATEGORIA[cat] ?? '—'}</span></div>
    {#if ed.activo}
      <div class="edbar">
        {#if ed.modificado('movimientos', m.id) && !ed.nuevo('movimientos', m.id)}<span class="mod">Modificado</span>{/if}
        <button class="peq" onclick={() => (editando = !editando)}>{editando ? 'Cerrar editor' : 'Editar'}</button>
        {#if ed.modificado('movimientos', m.id) && !ed.nuevo('movimientos', m.id)}<button class="peq" onclick={() => { ed.restaurar('movimientos', m.id); editando = false; }}>Restaurar original</button>{/if}
        {#if !ed.deRom || ed.nuevo('movimientos', m.id)}<button class="peq peligro" onclick={() => (confirmar = true)}>Eliminar</button>{/if}
      </div>
      {#if confirmar}
        {@const n = new Set((ix.aprendices.get(m.id) ?? []).map(a => a.especie)).size}
        <div class="confirma">
          <p>¿Eliminar {m.nombre} de este hack?{#if n}{' '}Lo aprenden {n} Pokémon: desaparecerá de sus listas (aviso en Paquetes).{/if}{#if mq}{' '}También lo enseña la {mq.nombre}.{/if}</p>
          <p class="sub">Se puede deshacer desde Paquetes → Eliminados.</p>
          <div class="acciones"><button class="prim peligro" onclick={() => { confirmar = false; ed.eliminar('movimientos', m.id); }}>Eliminar</button><button onclick={() => (confirmar = false)}>Cancelar</button></div>
        </div>
      {/if}
      {#if editando}{#key `${m.id}:${ed.revision}`}<EditorMovimiento {ix} {m} orig={ed.original?.('movimientos', m.id)} deshacerPaso={() => ed.deshacer()} guardar={x => ed.guardar('movimientos', x)} cerrar={() => (editando = false)} />{/key}{/if}
    {/if}
    {#if !m.categoria && cat && cat !== 'estado'}<p class="sub">Categoría deducida del tipo (regla de esta generación).</p>{/if}
  </header>
  {#if dif && Object.keys(dif).some(k => k !== 'efecto' || dif.efecto)}<p class="leyenda-cambio">Los datos en ámbar cambian respecto a {dif.refNombre ?? ix.refNombre}.</p>{/if}
  {#if dif && ('tipo' in dif || 'categoria' in dif)}
    <p class="cambio">Oficial:{#if 'tipo' in dif}{' '}<TipoBadge {ix} id={dif.tipo} peque />{/if}{#if 'categoria' in dif}{' '}{CATEGORIA[dif.categoria] ?? '—'}{/if}</p>
  {/if}
  <section class="cifras">
    {#each [['potencia', 'Potencia'], ['precision', 'Precisión'], ['pp', 'PP'], ['prioridad', 'Prioridad']] as [k, t]}
      {@const v = k === 'prioridad' ? `${m.prioridad > 0 ? '+' : ''}${m.prioridad}` : m[k] ?? '—'}
      <div class:cambiado={dif && k in dif}><span>{t}</span><b>{v}</b>{#if dif && k in dif}<small>{ix.refEtiqueta ?? 'oficial'} {dif[k] ?? '—'}</small>{/if}</div>
    {/each}
  </section>
  {#if m.descripcion}
    <p class="desc">{m.descripcion}</p>
    {#if m.descripcion_de}
      <p class="nota" class:aviso={m.descripcion_cambio}>Texto de {ix.nombreJuego(m.descripcion_de)}: este juego no tiene descripción en español.{#if m.descripcion_cambio}{' '}El movimiento cambió entre ambos juegos; la descripción puede no corresponder a sus datos aquí.{/if}</p>
    {/if}
  {:else}<p class="sub">Sin descripción en español.</p>{/if}
  <!-- El paquete oficial no recoge todos los efectos (p. ej. bajadas de estadísticas): si allí no hay efecto, no se marca como cambio -->
  {#if m.efecto}<p class:cambiado={dif && 'efecto' in dif && dif.efecto}>Efecto: {EFECTO[m.efecto.codigo] ?? m.efecto.codigo}{#if m.efecto.probabilidad != null}{' '}({m.efecto.probabilidad} %){/if}</p>{/if}
  {#if dif && 'efecto' in dif && (dif.efecto || !m.efecto)}<p class="cambio">Efecto {ix.refEtiqueta ?? 'oficial'}: {dif.efecto ? `${EFECTO[dif.efecto.codigo] ?? dif.efecto.codigo}${dif.efecto.probabilidad != null ? ` (${dif.efecto.probabilidad} %)` : ''}` : 'ninguno'}</p>{/if}
  {#if mq}<p>Máquina: {mq.nombre}</p>{/if}
  <section>
    <h2>Quién lo aprende</h2>
    {#each Object.entries(quien) as [k, l]}
      {#if l.length}
        <h3>{TIT[k]} <small>({l.length})</small></h3>
        <p class="formas">{#each l as a}<button class="enlace" onclick={() => abrir('especie', a.especie)}>{nombreDe(ix.especies, a.especie)}{#if k === 'nivel'}{' '}<small>{a.nivel === 0 ? 'evo.' : 'nv. ' + a.nivel}</small>{/if}</button>{/each}</p>
      {/if}
    {/each}
    {#if !Object.values(quien).some(l => l.length)}<p class="sub">Ningún Pokémon de este juego lo aprende.</p>{/if}
  </section>
</article>
