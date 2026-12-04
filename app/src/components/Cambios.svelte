<script>
  // Pantalla de Cambios (v0.43): todo lo que el hack cambia respecto al juego base, por secciones,
  // con un resumen «antes → ahora» y la opción de devolver cada cosa (o una sección entera) al original.
  import Icono from './Icono.svelte';
  import { STAT_NOMBRE } from '../lib/ui.js';
  let { hack, ix, ed } = $props();

  const SECC = [
    ['especies', 'Pokémon', 'pokemon'], ['movimientos', 'Movimientos', 'movimientos'], ['entrenadores', 'Entrenadores', 'entrenadores'],
    ['zonas', 'Pokémon salvajes', 'salvajes'], ['objetos_mapa', 'Objetos del suelo', 'objetos'], ['tiendas', 'Tiendas', 'tienda'],
    ['regalos', 'Iniciales y regalos', 'regalos'], ['habilidades', 'Habilidades', 'efectos'], ['objetos', 'Objetos', 'objetos'],
    ['tipos', 'Tipos', 'tipos'], ['naturalezas', 'Naturalezas', 'efectos'], ['maquinas', 'Máquinas', 'efectos'],
  ];
  const nEsp = id => ix.especies.get(id)?.nombre ?? id;
  const nMov = id => ix.movimientos.get(id)?.nombre ?? id;
  const nTipo = id => ix.tipos.get(id)?.nombre ?? id;
  const nObj = $derived(new Map((ix.p.objetos ?? []).map(o => [o.id, o.nombre])));
  const obj = id => (id ? nObj.get(id) ?? id : 'nada');
  const equipoTxt = eq => (eq ?? []).map(m => `${nEsp(m.especie)} ${m.nivel}`).join(' · ');
  const flecha = (a, b) => `${a ?? '—'} → ${b ?? '—'}`;
  const CAT = { fisico: 'Físico', especial: 'Especial', estado: 'Estado' };
  const CAMPOS_MOV = { potencia: 'Potencia', precision: 'Precisión', pp: 'PP', prioridad: 'Prioridad' };

  // Líneas de resumen de lo que cambia en una entidad (b = juego base, c = ahora, d = diferencia guardada)
  function resumen(s, b, c, d) {
    if (!b) return ['Nuevo, no existe en el juego base'];
    const out = [], k = new Set(Object.keys(d).filter(x => x !== 'id'));
    const usar = x => k.delete(x);
    if (usar('nombre')) out.push(`Nombre: ${flecha(b.nombre, c.nombre)}`);
    if (s === 'especies') {
      if (usar('tipos')) out.push(`Tipo: ${flecha(b.tipos.map(nTipo).join('/'), c.tipos.map(nTipo).join('/'))}`);
      if (usar('stats')) out.push(Object.keys(d.stats).map(x => `${STAT_NOMBRE[x] ?? x} ${flecha(b.stats[x], c.stats[x])}`).join(', '));
      if (usar('evoluciones')) out.push('Evoluciones');
      if (usar('aprendizaje')) out.push('Movimientos que aprende');
      if (usar('habilidades')) out.push('Habilidades');
    } else if (s === 'movimientos') {
      if (usar('tipo')) out.push(`Tipo: ${flecha(nTipo(b.tipo), nTipo(c.tipo))}`);
      const n = Object.keys(CAMPOS_MOV).filter(x => usar(x)).map(x => `${CAMPOS_MOV[x]} ${flecha(b[x], c[x])}`);
      if (n.length) out.push(n.join(', '));
      if (usar('efecto')) out.push(`Probabilidad del efecto: ${flecha(b.efecto?.probabilidad, c.efecto?.probabilidad)} %`);
      if (usar('categoria')) out.push(`Categoría: ${CAT[b.categoria] ?? 'según el tipo'} → ${CAT[c.categoria] ?? 'según el tipo'}`);
      usar('descripcion_de'); usar('descripcion_cambio');
      if (usar('descripcion')) out.push('Descripción');
    } else if (s === 'entrenadores') {
      if (k.has('equipo') || k.has('con_objetos') || k.has('con_movimientos') || k.has('n_pokemon')) {
        ['equipo', 'con_objetos', 'con_movimientos', 'n_pokemon'].forEach(usar);
        const a = equipoTxt(b.equipo), z = equipoTxt(c.equipo);
        out.push(a === z ? 'Objetos o movimientos del equipo' : `${a} → ${z}`);
      }
      if (usar('combate')) out.push(`Combate: ${flecha(b.combate, c.combate)}`);
    } else if (s === 'zonas') {
      usar('metodos');
      const cam = [];
      const nv = r => (r.nivel_min === r.nivel_max ? `nv. ${r.nivel_min}` : `nv. ${r.nivel_min}-${r.nivel_max}`);
      (c.metodos ?? []).forEach((m, i) => m.ranuras.forEach((r, j) => { const o = b.metodos?.[i]?.ranuras?.[j]; if (o && (o.especie !== r.especie || o.nivel_min !== r.nivel_min || o.nivel_max !== r.nivel_max)) cam.push(`${m.nombre}: ${nEsp(o.especie)} ${nv(o)} → ${nEsp(r.especie)} ${nv(r)}`); }));
      if (cam.length <= 3) out.push(...cam); else out.push(`${cam.length} ranuras cambiadas (${cam.slice(0, 2).join('; ')}…)`);
    } else if (s === 'objetos_mapa') {
      if (usar('objeto')) out.push(flecha(obj(b.objeto), obj(c.objeto)));
    } else if (s === 'tiendas') {
      if (usar('objetos')) {
        const mas = c.objetos.filter(o => !b.objetos.includes(o)).map(obj), menos = b.objetos.filter(o => !c.objetos.includes(o)).map(obj);
        const t = [mas.length ? `añade ${mas.join(', ')}` : '', menos.length ? `quita ${menos.join(', ')}` : ''].filter(Boolean).join('; ');
        out.push(t ? t[0].toUpperCase() + t.slice(1) : 'Orden de los objetos');
      }
    } else if (s === 'regalos') {
      ['especie', 'nivel', 'objeto'].forEach(usar);
      out.push(`${nEsp(b.especie)} nv. ${b.nivel} → ${nEsp(c.especie)} nv. ${c.nivel}${b.objeto !== c.objeto ? ` (objeto: ${flecha(obj(b.objeto), obj(c.objeto))})` : ''}`);
    }
    usar('crudo');
    if (k.size) out.push(`Otros datos (${[...k].join(', ')})`);
    return out.length ? out : ['Datos internos'];
  }
  function nombre(s, c, b) {
    const x = c ?? b;
    if (!x) return '';
    if (s === 'objetos_mapa') return `${x.lugar}${x.oculto ? ' (oculto)' : ''}`;
    if (s === 'entrenadores') return `${x.nombre}${x.indice != null ? ` n.º ${x.indice}` : ''}`;
    return x.nombre ?? x.id;
  }

  const grupos = $derived(SECC.map(([s, t, ico]) => {
    const lista = (hack.hijo[s] ?? []).map(d => {
      const b = (hack.base[s] ?? []).find(e => e.id === d.id), c = (ix.p[s] ?? []).find(e => e.id === d.id);
      return { id: d.id, nombre: nombre(s, c, b), lineas: resumen(s, b, c ?? b, d) };
    });
    return { s, t, ico, lista };
  }).filter(g => g.lista.length));
  const celdas = $derived(Object.entries(hack.hijo.tabla_tipos ?? {}).flatMap(([a, f]) => Object.entries(f).map(([d, v]) => ({ a, d, v, b: hack.base.tabla_tipos?.[a]?.[d] ?? 1 }))));
  const eliminados = $derived(Object.values(hack.hijo.eliminar ?? {}).reduce((n, l) => n + l.length, 0));

  let abiertos = $state({}), confirmar = $state(null), ocupado = $state(false);
  const LIM = 25;
  async function todoSeccion(s) {
    if (confirmar !== s) { confirmar = s; return; }
    ocupado = true; confirmar = null;
    try { await ed.restaurarSeccion(s); } finally { ocupado = false; }
  }
  const mult = v => (v === 0 ? '×0' : v === 0.5 ? '×½' : v === 0.25 ? '×¼' : `×${v}`);
</script>

{#if !grupos.length && !celdas.length && !eliminados && !hack.hijo.reglas?.categoria_dano}
  <div class="vacio">
    <Icono n="cambios" tam={32} />
    <p><b>Todavía no has cambiado nada.</b><br />Elige una sección para empezar; cada cambio aparecerá aquí.</p>
  </div>
{/if}

{#each grupos as g (g.s)}
  {@const ver = abiertos[g.s] ? g.lista : g.lista.slice(0, LIM)}
  <section class="grupo">
    <header>
      <span class="g-ico"><Icono n={g.ico} tam={20} /></span>
      <h3>{g.t}</h3>
      <span class="n">{g.lista.length}</span>
      <button class="todo" class:confirma={confirmar === g.s} disabled={ocupado} onclick={() => todoSeccion(g.s)}>{confirmar === g.s ? 'Pulsa otra vez para confirmar' : 'Volver todo al original'}</button>
    </header>
    <ul>
      {#each ver as x (x.id)}
        <li>
          <div class="txt"><b>{x.nombre}</b>{#each x.lineas as l}<small>{l}</small>{/each}</div>
          <button class="volver-o" disabled={ocupado} onclick={() => ed.restaurar(g.s, x.id)} aria-label="Volver al original: {x.nombre}" title="Volver al original"><Icono n="original" tam={18} /></button>
        </li>
      {/each}
    </ul>
    {#if g.lista.length > LIM && !abiertos[g.s]}<button class="mas" onclick={() => (abiertos[g.s] = true)}>Ver los {g.lista.length}</button>{/if}
  </section>
{/each}

{#if celdas.length}
  <section class="grupo">
    <header><span class="g-ico"><Icono n="tipos" tam={20} /></span><h3>Tabla de tipos</h3><span class="n">{celdas.length}</span></header>
    <ul>
      {#each celdas as c (c.a + c.d)}
        <li>
          <div class="txt"><b>{nTipo(c.a)} contra {nTipo(c.d)}</b><small>{mult(c.b)} → {mult(c.v)}</small></div>
          <button class="volver-o" disabled={ocupado} onclick={() => ed.celda(c.a, c.d, c.b)} aria-label="Volver al original: {nTipo(c.a)} contra {nTipo(c.d)}" title="Volver al original"><Icono n="original" tam={18} /></button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
{#if hack.hijo.reglas?.categoria_dano}
  <section class="grupo">
    <header><span class="g-ico"><Icono n="categorias" tam={20} /></span><h3>Reglas</h3><span class="n">1</span></header>
    <ul><li>
      <div class="txt"><b>División física/especial</b><small>Cada movimiento usa su propia categoría en vez de la de su tipo</small></div>
      <button class="volver-o" disabled={ocupado} onclick={() => ed.division(false)} aria-label="Volver al original: división física/especial" title="Volver al original (quita también las categorías cambiadas)"><Icono n="original" tam={18} /></button>
    </li></ul>
  </section>
{/if}
{#if eliminados}<p class="nota">{eliminados === 1 ? 'Hay 1 elemento eliminado' : `Hay ${eliminados} elementos eliminados`}; se recuperan desde Juegos.</p>{/if}

<style>
  .vacio { display: flex; gap: 14px; align-items: center; padding: 18px; border: 1.5px dashed var(--line2); border-radius: var(--r); color: var(--sub); }
  .vacio p { margin: 0; line-height: 1.45; }
  .vacio b { color: var(--ink); }
  .grupo { background: var(--card); border: 1px solid var(--line); border-radius: var(--r); padding: 6px 12px 10px; margin: 0 0 12px; box-shadow: var(--sombra); }
  header { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 6px 0; }
  .g-ico { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: var(--red-suave); color: var(--red2); }
  .grupo h3 { margin: 0; font: 700 16px var(--display); color: var(--ink); }
  .n { min-width: 24px; height: 24px; padding: 0 7px; border-radius: 99px; display: grid; place-items: center; background: var(--warn-suave); color: var(--warn); font: 700 12.5px var(--texto); }
  .todo { margin-left: auto; border: 1px solid var(--line2); background: none; color: var(--sub); border-radius: 10px; min-height: 36px; padding: 0 10px; font: 600 13px var(--texto); cursor: pointer; }
  .todo.confirma { color: var(--sobre-acento); background: var(--red); border-color: var(--red); }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; align-items: center; gap: 10px; padding: 9px 0; border-top: 1px solid var(--line); }
  .txt { flex: 1; min-width: 0; display: grid; gap: 2px; }
  .txt b { font-size: 14.5px; }
  .txt small { color: var(--sub); font-size: 13px; overflow-wrap: anywhere; }
  .volver-o { width: 40px; height: 40px; flex: none; display: grid; place-items: center; border: 1px solid var(--line2); border-radius: 10px; background: none; color: var(--sub); cursor: pointer; }
  .volver-o:hover { color: var(--red2); border-color: var(--red); }
  .mas { width: 100%; min-height: 40px; border: 0; background: none; color: var(--red2); font-weight: 600; cursor: pointer; }
</style>
