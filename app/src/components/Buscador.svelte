<script>
  // Buscador global del hack (v0.50): un nombre y todo lo que lo toca, con enlaces a cada sección.
  import Icono from './Icono.svelte';
  import Sprite from './Sprite.svelte';
  import { sprites } from '../lib/sprites.svelte.js';
  import { especiesJuego, movimientosJuego } from '../lib/ui.js';
  let { ix, irA, abrirFicha } = $props();

  let q = $state('');
  const norm = s => (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const conSprites = $derived(!!(sprites.conjunto || sprites.web));
  const qq = $derived(norm(q.trim()));
  const coincide = n => { const x = norm(n); return x.startsWith(qq) || x.includes(qq); };
  const orden = (a, b) => (norm(a.nombre).startsWith(qq) ? 0 : 1) - (norm(b.nombre).startsWith(qq) ? 0 : 1) || a.nombre.localeCompare(b.nombre, 'es');

  const res = $derived.by(() => {
    if (qq.length < 2) return null;
    const p = ix.p;
    const esp = especiesJuego(ix).filter(e => !e.forma_de && coincide(e.nombre)).sort(orden).slice(0, 5).map(e => {
      const zonas = (p.zonas ?? []).filter(z => z.metodos.some(m => m.ranuras.some(r => r.especie === e.id))).length;
      const equipos = (p.entrenadores ?? []).filter(t => t.equipo.some(m => m.especie === e.id)).length;
      const regalo = (p.regalos ?? []).some(r => r.especie === e.id);
      return { e, zonas, equipos, regalo };
    });
    const movs = movimientosJuego(ix).filter(m => coincide(m.nombre)).sort(orden).slice(0, 4).map(m => ({
      m, aprenden: p.especies.filter(e => (e.aprendizaje?.nivel ?? []).some(x => (x?.movimiento ?? x?.[1] ?? x) === m.id) || (e.aprendizaje?.maquinas ?? []).includes(m.id)).length,
    }));
    const objs = (p.objetos ?? []).filter(o => coincide(o.nombre)).sort(orden).slice(0, 4).map(o => ({
      o, suelo: (p.objetos_mapa ?? []).filter(x => x.objeto === o.id).length, tiendas: (p.tiendas ?? []).filter(t => t.objetos.includes(o.id)).length,
    })).filter(x => x.suelo || x.tiendas);
    const ents = [...new Map((p.entrenadores ?? []).filter(t => coincide(t.nombre)).map(t => [t.nombre, (p.entrenadores ?? []).filter(u => u.nombre === t.nombre).length]))].slice(0, 4);
    const zonas = (p.zonas ?? []).filter(z => coincide(z.nombre)).slice(0, 4);
    const total = esp.length + movs.length + objs.length + ents.length + zonas.length;
    return { esp, movs, objs, ents, zonas, total };
  });
  const pl = (n, s, p) => `${n} ${n === 1 ? s : p}`;
</script>

<div class="buscador">
  <label class="campo"><Icono n="buscar" tam={18} /><input type="search" bind:value={q} placeholder="Buscar en el hack: Pokémon, movimiento, objeto, entrenador, ruta…" aria-label="Buscar en el hack" /></label>
  {#if res}
    <div class="res">
      {#each res.esp as { e, zonas, equipos, regalo } (e.id)}
        <div class="fila">
          {#if conSprites}<Sprite id={e.id} numero={e.numero} tam={36} />{/if}
          <b>{e.nombre}</b>
          <span class="acc">
            {#if zonas}<button onclick={() => irA('salvajes', e.nombre)}>{pl(zonas, 'zona', 'zonas')}</button>{/if}
            {#if equipos}<button onclick={() => irA('entrenadores', e.nombre)}>{pl(equipos, 'equipo', 'equipos')}</button>{/if}
            {#if regalo}<button onclick={() => irA('regalos')}>Regalo</button>{/if}
            <button onclick={() => abrirFicha('especie', e.id)}>Ficha</button>
          </span>
        </div>
      {/each}
      {#each res.movs as { m, aprenden } (m.id)}
        <div class="fila"><span class="ico"><Icono n="movimientos" tam={18} /></span><b>{m.nombre}</b><span class="acc"><span class="dato">lo aprenden {aprenden}</span><button onclick={() => abrirFicha('movimiento', m.id)}>Ficha</button></span></div>
      {/each}
      {#each res.objs as { o, suelo, tiendas } (o.id)}
        <div class="fila"><span class="ico"><Icono n="objetos" tam={18} /></span><b>{o.nombre}</b><span class="acc"><button onclick={() => irA('objetos')}>{suelo ? pl(suelo, 'en el suelo', 'en el suelo') : ''}{suelo && tiendas ? ' · ' : ''}{tiendas ? pl(tiendas, 'tienda', 'tiendas') : ''}</button></span></div>
      {/each}
      {#each res.ents as [nombre, n] (nombre)}
        <div class="fila"><span class="ico"><Icono n="entrenadores" tam={18} /></span><b>{nombre}</b><span class="acc"><button onclick={() => irA('entrenadores', nombre)}>{pl(n, 'combate', 'combates')}</button></span></div>
      {/each}
      {#each res.zonas as z (z.id)}
        <div class="fila"><span class="ico"><Icono n="salvajes" tam={18} /></span><b>{z.nombre}</b><span class="acc"><button onclick={() => irA('salvajes', z.nombre)}>Ver zona</button></span></div>
      {/each}
      {#if !res.total}<p class="nada">Nada coincide con «{q.trim()}».</p>{/if}
    </div>
  {/if}
</div>

<style>
  .buscador { margin: 14px 0 0; }
  .campo { display: flex; align-items: center; gap: 8px; border: 1px solid var(--borde-ctl); border-radius: var(--r-ctl); background: var(--card); padding: 0 12px; color: var(--sub); }
  .campo input, .campo input:focus { flex: 1; min-width: 0; border: 0; box-shadow: none; background: none; padding: 12px 0; outline: none; }
  .campo:focus-within { border-color: var(--red); }
  .res { margin-top: 6px; background: var(--card); border: 1px solid var(--line); border-radius: var(--r); padding: 4px 10px; box-shadow: var(--sombra); }
  .fila { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-height: 46px; border-top: 1px solid var(--line); padding: 4px 0; }
  .fila:first-child { border-top: 0; }
  .fila b { flex: 1 1 auto; }
  .ico { width: 36px; display: grid; place-items: center; color: var(--red2); }
  .acc { display: flex; gap: 6px; flex-wrap: wrap; }
  .acc button { border: 1px solid var(--line2); background: var(--card2); border-radius: 999px; padding: 4px 10px; min-height: 34px; font: 600 13px var(--texto); color: var(--ink); cursor: pointer; }
  .acc button:hover { border-color: var(--red); color: var(--red2); }
  .dato { font-size: 13px; color: var(--sub); align-self: center; }
  .nada { color: var(--sub); font-size: 14px; margin: 10px 0; }
</style>
