<script>
  // Guía de partida (v0.50): lo que hay en el hack, para consultarlo mientras se juega.
  // Rutas (salvajes por zona y método, con % y niveles), jefes (equipos), objetos del suelo y tiendas.
  import { tick } from 'svelte';
  import Icono from './Icono.svelte';
  import Objeto from './Objeto.svelte'; // v1.48
  import Sprite from './Sprite.svelte';
  import TipoBadge from './TipoBadge.svelte';
  import { sprites } from '../lib/sprites.svelte.js';
  import { esJefe } from '../lib/dificultad.js';
  let { ix } = $props();

  const conSprites = $derived(!!(sprites.conjunto || sprites.web));
  const nEsp = id => ix.especies.get(id)?.nombre ?? id;
  const nMov = id => ix.movimientos.get(id)?.nombre ?? id;
  const nObjMap = $derived(new Map((ix.p.objetos ?? []).map(o => [o.id, o])));
  const nObj = id => nObjMap.get(id)?.nombre ?? id;
  const norm = s => (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const PEST = [
    ['rutas', 'Rutas', 'salvajes', () => (ix.p.zonas ?? []).length],
    ['jefes', 'Jefes', 'entrenadores', () => (ix.p.entrenadores ?? []).length],
    ['objetos', 'Objetos', 'objetos', () => (ix.p.objetos_mapa ?? []).length],
    ['tiendas', 'Tiendas', 'tienda', () => (ix.p.tiendas ?? []).length],
  ];
  const pestanas = $derived(PEST.filter(p => p[3]()));
  let pest = $state(null), busca = $state(''), imprimiendo = $state(false);
  // Para imprimir se abren todas las zonas
  async function imprimir() { imprimiendo = true; await tick(); window.print(); imprimiendo = false; }
  $effect(() => { if (!pest || !pestanas.some(p => p[0] === pest)) pest = pestanas[0]?.[0] ?? null; });
  const q = $derived(norm(busca.trim()));

  // ---- Rutas: por zona y método, cada especie con su probabilidad total y su rango de niveles
  const nv = (a, b) => (a === b ? `nv. ${a}` : `nv. ${a}-${b}`);
  const rutas = $derived((ix.p.zonas ?? []).map(z => ({
    id: z.id, nombre: z.nombre, descripcion: z.descripcion,
    metodos: z.metodos.map(m => {
      const por = new Map();
      for (const r of m.ranuras) {
        if (!r.especie) continue;
        const x = por.get(r.especie) ?? { especie: r.especie, prob: 0, min: 999, max: 0 };
        x.prob += r.prob ?? 0; x.min = Math.min(x.min, r.nivel_min ?? 0); x.max = Math.max(x.max, r.nivel_max ?? 0);
        por.set(r.especie, x);
      }
      return { nombre: m.nombre, sinNivel: m.sin_nivel, filas: [...por.values()].sort((a, b) => b.prob - a.prob) };
    }).filter(m => m.filas.length),
  })).filter(z => z.metodos.length));
  const rutasVis = $derived(!q ? rutas : rutas.filter(z => norm(z.nombre).includes(q) || z.metodos.some(m => m.filas.some(f => norm(nEsp(f.especie)).includes(q)))));

  // ---- Jefes: líderes, Alto Mando, campeón, rival y ejecutivos Rocket; el rival se agrupa por inicial
  const esJefeGuia = t => esJefe(t) || /^Rocket Ejecutiv/.test(t.nombre);
  const maxNv = t => Math.max(0, ...(t.equipo ?? []).map(m => m.nivel));
  const jefes = $derived.by(() => {
    const l = (ix.p.entrenadores ?? []).filter(esJefeGuia), out = [];
    for (let i = 0; i < l.length; i++) {
      const t = l[i], g = [t];
      // Variantes seguidas que solo cambian el último Pokémon (el rival según el inicial elegido)
      while (i + 1 < l.length) {
        const u = l[i + 1];
        const igual = u.nombre === t.nombre && u.equipo.length === t.equipo.length && t.equipo.length > 0 &&
          JSON.stringify(u.equipo.slice(0, -1)) === JSON.stringify(t.equipo.slice(0, -1)) && u.equipo.at(-1).especie !== t.equipo.at(-1).especie;
        if (!igual || g.length >= 3) break;
        g.push(u); i++;
      }
      out.push({ id: t.id, nombre: t.nombre, equipo: t.equipo, variantes: g.length > 1 ? g.map(x => x.equipo.at(-1)) : null, max: maxNv(t), objetos: t.con_objetos, movs: t.con_movimientos });
    }
    return out.sort((a, b) => a.max - b.max);
  });
  const jefesVis = $derived(!q ? jefes : jefes.filter(j => norm(j.nombre).includes(q) || j.equipo.some(m => norm(nEsp(m.especie)).includes(q))));

  // ---- Objetos del suelo agrupados por lugar
  const objetos = $derived.by(() => {
    const m = new Map();
    for (const x of ix.p.objetos_mapa ?? []) { if (!m.has(x.lugar)) m.set(x.lugar, []); m.get(x.lugar).push(x); }
    return [...m].map(([lugar, l]) => ({ lugar, l }));
  });
  const objetosVis = $derived(!q ? objetos : objetos.map(g => ({ ...g, l: norm(g.lugar).includes(q) ? g.l : g.l.filter(x => norm(nObj(x.objeto)).includes(q)) })).filter(g => g.l.length));
  const tiendasVis = $derived(!q ? (ix.p.tiendas ?? []) : (ix.p.tiendas ?? []).filter(t => norm(t.nombre).includes(q) || t.objetos.some(o => norm(nObj(o)).includes(q))));
  const precio = id => nObjMap.get(id)?.precio;
  const PH = { rutas: 'Ruta o Pokémon', jefes: 'Entrenador o Pokémon', objetos: 'Lugar u objeto', tiendas: 'Tienda u objeto' };
</script>

<p class="sub">Todo lo que hay en tu hack, para consultarlo mientras juegas. Refleja los cambios que hayas guardado.</p>

{#if pestanas.length}
  <div class="pestanas" role="tablist" aria-label="Partes de la guía">
    {#each pestanas as [k, t, ico]}<button role="tab" aria-selected={pest === k} class:activa={pest === k} onclick={() => (pest = k)}><Icono n={ico} tam={18} /><span>{t}</span></button>{/each}
  </div>
  <div class="barra-g">
    <input type="search" bind:value={busca} placeholder={PH[pest] ?? 'Buscar'} aria-label="Buscar en la guía" />
    <button class="imprimir" onclick={imprimir} title="Imprimir o guardar en PDF"><Icono n="descargar" tam={18} /><span>PDF</span></button>
  </div>
{:else}
  <p class="nota">Este juego todavía no tiene salvajes, entrenadores ni objetos leídos de la ROM.</p>
{/if}

{#if pest === 'rutas'}
  <p class="cuenta">{rutasVis.length} de {rutas.length} zonas</p>
  {#each rutasVis as z (z.id)}
    <details class="zona" open={!!q || imprimiendo}>
      <summary><b>{z.nombre}</b><small>{[...new Set(z.metodos.flatMap(m => m.filas.map(f => nEsp(f.especie))))].slice(0, 5).join(' · ')}</small></summary>
      {#if z.descripcion}<p class="nota">{z.descripcion}</p>{/if}
      {#each z.metodos as m}
        <h4>{m.nombre}</h4>
        <ul class="filas">
          {#each m.filas as f (f.especie)}
            {@const e = ix.especies.get(f.especie)}
            <li class:marca={q && norm(nEsp(f.especie)).includes(q)}>
              {#if conSprites && e}<Sprite id={e.id} numero={e.numero} tam={34} />{/if}
              <span class="n">{nEsp(f.especie)}</span>
              {#if e}<span class="tipos">{#each e.tipos as t}<TipoBadge {ix} id={t} peque />{/each}</span>{/if}
              <span class="pct">{f.prob} %</span>
              {#if !m.sinNivel}<span class="nv">{nv(f.min, f.max)}</span>{/if}
            </li>
          {/each}
        </ul>
      {/each}
    </details>
  {:else}<p class="nota">Ninguna zona coincide.</p>{/each}
{:else if pest === 'jefes'}
  <p class="cuenta">{jefesVis.length} combates, ordenados por el nivel más alto de su equipo</p>
  {#each jefesVis as j (j.id)}
    <div class="jefe">
      <header><b>{j.nombre}</b><span class="max">nivel máx. {j.max}</span></header>
      <ul class="equipo">
        {#each j.equipo as m, k}
          {@const e = ix.especies.get(m.especie)}
          <li>
            {#if conSprites && e}<Sprite id={e.id} numero={e.numero} tam={40} />{/if}
            <div class="m-txt">
              <b>{j.variantes && k === j.equipo.length - 1 ? j.variantes.map(v => nEsp(v.especie)).join(' / ') : nEsp(m.especie)}</b>
              <small>nv. {m.nivel}{#if j.objetos && m.objeto} · <Objeto {ix} id={m.objeto} tam={24} /> {nObj(m.objeto)}{/if}</small>
              {#if j.movs && (m.movimientos ?? []).some(Boolean)}<small class="lin-movs">{m.movimientos.filter(Boolean).map(nMov).join(', ')}</small>{/if}
            </div>
          </li>
        {/each}
      </ul>
      {#if j.variantes}<p class="nota">El último Pokémon depende del inicial que elegiste.</p>{/if}
    </div>
  {:else}<p class="nota">Ningún combate coincide.</p>{/each}
{:else if pest === 'objetos'}
  {#each objetosVis as g (g.lugar)}
    <div class="lugar">
      <b>{g.lugar}</b>
      <ul>{#each g.l as x (x.id)}<li><Objeto {ix} id={x.objeto} />{nObj(x.objeto)}{#if x.oculto}<span class="oculto">oculto</span>{/if}</li>{/each}</ul>
    </div>
  {:else}<p class="nota">Ningún objeto coincide.</p>{/each}
{:else if pest === 'tiendas'}
  {#each tiendasVis as t (t.id)}
    <div class="lugar">
      <b>{t.nombre}</b>
      <ul>{#each t.objetos as o}<li><Objeto {ix} id={o} />{nObj(o)}{#if precio(o) != null}<span class="precio">{precio(o)}</span>{/if}</li>{/each}</ul>
    </div>
  {:else}<p class="nota">Ninguna tienda coincide.</p>{/each}
{/if}

<style>
  .pestanas { display: flex; gap: 4px; padding: 4px; background: var(--hundido); border: 1px solid var(--line); border-radius: 14px; margin: 6px 0 10px; }
  .pestanas button { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px; border: 0; background: none; color: var(--sub); border-radius: 10px; min-height: 42px; font-weight: 600; cursor: pointer; padding: 0 6px; }
  .pestanas button.activa { background: var(--card); color: var(--ink); box-shadow: var(--sombra); }
  .pestanas button.activa :global(.icono) { color: var(--red2); }
  @media (max-width: 420px) { .pestanas button :global(.icono) { display: none; } }
  .barra-g { display: flex; gap: 8px; margin-bottom: 8px; }
  .barra-g input { flex: 1; min-width: 0; }
  .imprimir { display: inline-flex; align-items: center; gap: 6px; }
  .cuenta { color: var(--sub); font-size: 13px; margin: 4px 2px 8px; }
  .zona { background: var(--card); border: 1px solid var(--line); border-radius: 14px; margin-bottom: 8px; padding: 0 12px; }
  .zona > summary { display: grid; gap: 2px; padding: 10px 0; cursor: pointer; list-style: none; }
  .zona > summary::-webkit-details-marker { display: none; }
  .zona > summary b { font-size: 15.5px; }
  .zona > summary small { color: var(--sub); font-size: 13px; }
  .zona[open] > summary { border-bottom: 1px solid var(--line); margin-bottom: 4px; }
  h4 { margin: 10px 0 4px; font: 700 13px var(--texto); color: var(--sub); }
  .filas { list-style: none; margin: 0 0 8px; padding: 0; }
  .filas li { display: flex; align-items: center; gap: 8px; min-height: 40px; border-top: 1px solid var(--line); }
  .filas li:first-child { border-top: 0; }
  .filas li.marca { background: var(--red-suave); border-radius: 8px; }
  .filas .n { flex: 1; font-weight: 600; min-width: 0; }
  .filas .tipos { display: flex; gap: 3px; }
  .pct { font: 700 13.5px var(--texto); min-width: 44px; text-align: right; }
  .nv { color: var(--sub); font-size: 13px; min-width: 62px; text-align: right; }
  @media (max-width: 420px) { .filas .tipos { display: none; } }
  .jefe { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 10px 12px; margin-bottom: 8px; }
  .jefe header { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 4px; }
  .jefe header b { font: 700 16px var(--display); }
  .max { font: 700 12.5px var(--texto); color: var(--warn); background: var(--warn-suave); border-radius: 99px; padding: 3px 9px; white-space: nowrap; }
  .equipo { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr)); gap: 4px 10px; }
  .equipo li { display: flex; gap: 8px; align-items: center; min-height: 44px; }
  .m-txt { display: grid; min-width: 0; }
  .m-txt small { color: var(--sub); font-size: 12.5px; }
  .m-txt .lin-movs { font-size: 12px; }
  .lugar { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 10px 12px; margin-bottom: 8px; }
  .lugar ul { margin: 6px 0 0; padding-left: 18px; columns: 2 180px; }
  .lugar li { font-size: 14px; line-height: 1.6; break-inside: avoid; }
  .oculto { margin-left: 6px; font-size: 11.5px; font-weight: 700; color: var(--sub); border: 1px solid var(--line2); border-radius: 6px; padding: 0 5px; }
  .precio { margin-left: 6px; color: var(--sub); font-size: 12.5px; }
  @media print {
    .pestanas, .barra-g, .sub { display: none; }
    .zona, .jefe, .lugar { break-inside: avoid; box-shadow: none; }
  }
</style>
