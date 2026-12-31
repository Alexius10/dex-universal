<script>
  // Herramienta Sustituir (v0.47): en un juego sobre ROM no caben Pokémon ni movimientos nuevos, pero se puede
  // convertir uno que ya existe en otro editando su ficha (nombre incluido). Ayuda a elegir cuál: dice dónde aparece.
  import Icono from './Icono.svelte';
  import Sprite from './Sprite.svelte';
  import TipoBadge from './TipoBadge.svelte';
  import ElegirPokemon from './ElegirPokemon.svelte';
  import { especiesJuego, movimientosJuego, CATEGORIA, categoriaMov } from '../lib/ui.js';
  let { ix, abrirFicha } = $props();

  const esPt = $derived(['pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(ix.p.manifiesto?.juego_base)); // v1.58
  let pestana = $state('pokemon');
  const especies = $derived(especiesJuego(ix).filter(e => !e.forma_de));
  const movs = $derived(movimientosJuego(ix));

  // ---- Dónde aparece cada Pokémon
  const usoEsp = $derived.by(() => {
    const u = new Map();
    const add = (id, k) => { if (!id) return; const x = u.get(id) ?? { ent: 0, zon: 0, reg: 0, enc: 0, evo: 0 }; x[k]++; u.set(id, x); };
    for (const t of ix.p.entrenadores ?? []) for (const m of t.equipo ?? []) add(m.especie, 'ent');
    for (const z of ix.p.zonas ?? []) { const vistos = new Set(); for (const m of z.metodos ?? []) for (const r of m.ranuras ?? []) vistos.add(r.especie); vistos.forEach(id => add(id, 'zon')); }
    for (const r of ix.p.regalos ?? []) add(r.especie, 'reg');
    for (const r of ix.p.encuentros ?? []) { add(r.especie, 'enc'); add(r.pide, 'enc'); } // v1.58
    for (const e of ix.p.especies) for (const v of e.evoluciones ?? []) add(v.a, 'evo');
    return u;
  });
  const sinUso = $derived(especies.filter(e => !usoEsp.get(e.id)).sort((a, b) => (a.numero ?? 0) - (b.numero ?? 0)));

  let txtEsp = $state('');
  const elegida = $derived(especies.find(e => e.nombre.toLowerCase() === txtEsp.trim().toLowerCase()) ?? null);

  // ---- Dónde aparece cada movimiento
  let txtMov = $state('');
  const movElegido = $derived(movs.find(m => m.nombre.toLowerCase() === txtMov.trim().toLowerCase()) ?? null);
  const usoMov = $derived.by(() => {
    if (!movElegido) return null;
    const id = movElegido.id;
    const deMov = x => (typeof x === 'object' && x ? x.movimiento ?? x[1] : x);
    const aprenden = ix.p.especies.filter(e => (e.aprendizaje?.nivel ?? []).some(x => deMov(x) === id) || (e.aprendizaje?.maquinas ?? []).includes(id) || (e.aprendizaje?.tutor ?? []).includes(id) || (e.aprendizaje?.huevo ?? []).includes(id)).length;
    const ents = (ix.p.entrenadores ?? []).filter(t => (t.equipo ?? []).some(m => (m.movimientos ?? []).includes(id))).length;
    const mt = (ix.p.maquinas ?? []).find(x => x.movimiento === id);
    return { aprenden, ents, mt: mt?.nombre ?? null };
  });
  const uid = Math.random().toString(36).slice(2);
  const usoTxt = x => [x.zon && `${x.zon} ${x.zon === 1 ? 'zona' : 'zonas'} de salvajes`, x.ent && `${x.ent} ${x.ent === 1 ? 'equipo' : 'equipos'} de entrenador`, x.reg && 'regalo o inicial', x.enc && 'combate fijo, errante, premio o intercambio', x.evo && 'evolución de otro Pokémon'].filter(Boolean).join(', ');
</script>

<p class="sub">En este juego no caben Pokémon ni movimientos nuevos: todos sus huecos están ocupados. Lo que sí puedes hacer es convertir uno que ya existe en otro: nombre, tipos, estadísticas, movimientos que aprende y evoluciones.</p>

<div class="pestanas" role="tablist" aria-label="Qué sustituir">
  <button role="tab" aria-selected={pestana === 'pokemon'} class:activa={pestana === 'pokemon'} onclick={() => (pestana = 'pokemon')}><Icono n="pokemon" tam={18} />Pokémon</button>
  <button role="tab" aria-selected={pestana === 'mov'} class:activa={pestana === 'mov'} onclick={() => (pestana = 'mov')}><Icono n="movimientos" tam={18} />Movimiento</button>
</div>

{#if pestana === 'pokemon'}
  <div class="caja">
    <p class="paso-t">Elige el Pokémon que vas a convertir</p>
    <ElegirPokemon {ix} bind:texto={txtEsp} etiqueta="Pokémon que se sustituye" lista={especies} vacio="Escribe un nombre" />
    {#if elegida}
      {@const u = usoEsp.get(elegida.id)}
      <div class="elegido">
        <Sprite id={elegida.id} numero={elegida.numero} tam={56} />
        <div class="e-txt">
          <b>{elegida.nombre}</b>
          <span class="tipos">{#each elegida.tipos as t}<TipoBadge {ix} id={t} peque />{/each}</span>
          <small>{u ? `Aparece en: ${usoTxt(u)}. Esos sitios pasarán a tener el Pokémon nuevo.` : 'No aparece en salvajes, entrenadores regalos ni combates fijos, ni es evolución de otro: buen candidato.'}</small>
        </div>
      </div>
      <div class="acciones"><button class="prim con-ico" onclick={() => abrirFicha('especie', elegida.id)}><Icono n="editar" tam={18} />Editar su ficha</button></div>
    {/if}
  </div>
  <details class="caja">
    <summary>Candidatos: {sinUso.length} Pokémon que no aparecen en el juego</summary>
    <p class="nota">No están en salvajes, entrenadores ni regalos y no son evolución de otro. Muchos solo se consiguen por intercambio o eventos.{ix.p.manifiesto?.juego_base === 'frlg' ? ' En Rojo Fuego y Verde Hoja casi todos los de Hoenn están aquí: no salen en ninguna parte del juego.' : ''}</p>
    <div class="cands">{#each sinUso as e (e.id)}<button class="cand" onclick={() => (txtEsp = e.nombre)}>{e.nombre}</button>{/each}</div>
  </details>
  <div class="nota-caja">
    <b>Qué cambia y qué no</b>
    <ul>
      <li>Cambia: nombre (hasta 10 letras), tipos, estadísticas, movimientos que aprende, MT y evoluciones.</li>
      <li>No cambia: el sprite, el grito, el texto y el número de la Pokédex, ni su sitio en el orden alfabético de la Pokédex.</li>
      <li>En tus partidas guardadas, los que ya tengas de ese Pokémon pasan a ser el nuevo.</li>
    </ul>
  </div>
{:else}
  <div class="caja">
    <p class="paso-t">Elige el movimiento que vas a convertir</p>
    <datalist id="sm-{uid}">{#each movs as m}<option value={m.nombre}></option>{/each}</datalist>
    <input list="sm-{uid}" bind:value={txtMov} placeholder="Escribe un nombre" aria-label="Movimiento que se sustituye" />
    {#if movElegido}
      <div class="elegido">
        <div class="e-txt">
          <b>{movElegido.nombre}</b>
          <span class="tipos"><TipoBadge {ix} id={movElegido.tipo} peque />{#if CATEGORIA[categoriaMov(ix, movElegido)]}<span class="cat cat-{categoriaMov(ix, movElegido)}">{CATEGORIA[categoriaMov(ix, movElegido)]}</span>{/if}<small>Potencia {movElegido.potencia ?? '—'} · Precisión {movElegido.precision ?? '—'} · PP {movElegido.pp}</small></span>
          <small>Lo aprenden {usoMov.aprenden} Pokémon{usoMov.mt ? ` (es la ${usoMov.mt})` : ''} y lo usan {usoMov.ents} equipos de entrenador. Todos pasarán a tener el movimiento nuevo.</small>
        </div>
      </div>
      <div class="acciones"><button class="prim con-ico" onclick={() => abrirFicha('movimiento', movElegido.id)}><Icono n="editar" tam={18} />Editar su ficha</button></div>
    {/if}
  </div>
  <div class="nota-caja">
    <b>Qué cambia y qué no</b>
    <ul>
      <li>Cambia: nombre{esPt ? '' : ' (como mucho tan largo como el más largo del juego)'}, tipo, potencia, precisión, {esPt ? 'PP y si es físico, especial o de estado' : 'PP, probabilidad del efecto y, con Físico/Especial activado, su categoría'}.</li>
      <li>No cambia: su efecto (por ejemplo, quemar o subir el Ataque), la animación ni la descripción.</li>
      {#if esPt}<li>El nombre puede tener hasta 12 letras.</li>{:else}<li>Los nombres de movimientos comparten espacio: si alargas uno, puede que haya que acortar otro.</li>{/if}
    </ul>
  </div>
{/if}

<style>
  .pestanas { display: flex; gap: 4px; padding: 4px; background: var(--hundido); border: 1px solid var(--line); border-radius: 14px; margin: 6px 0 12px; }
  .pestanas button { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 8px; border: 0; background: none; color: var(--sub); border-radius: 10px; min-height: 42px; font-weight: 600; cursor: pointer; }
  .pestanas button.activa { background: var(--card); color: var(--ink); box-shadow: var(--sombra); }
  .pestanas button.activa :global(.icono) { color: var(--red2); }
  .caja { display: grid; gap: 10px; background: var(--card); border: 1px solid var(--line); border-radius: var(--r); padding: 14px; margin-bottom: 12px; box-shadow: var(--sombra); }
  .caja summary { cursor: pointer; font-weight: 600; min-height: 32px; display: flex; align-items: center; }
  .paso-t { margin: 0; font: 700 15px var(--display); }
  .elegido { display: flex; gap: 12px; align-items: center; }
  .e-txt { display: grid; gap: 4px; }
  .e-txt b { font: 700 17px var(--display); }
  .e-txt small { color: var(--sub); line-height: 1.4; }
  .tipos { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
  .con-ico { display: inline-flex; align-items: center; gap: 8px; }
  .cands { display: flex; flex-wrap: wrap; gap: 6px; }
  .cand { border: 1px solid var(--line2); background: var(--card2); border-radius: 999px; padding: 6px 12px; min-height: 36px; font: 600 13.5px var(--texto); color: var(--ink); cursor: pointer; }
  .cand:hover { border-color: var(--red); color: var(--red2); }
  .nota-caja { background: var(--card2); border: 1px dashed var(--line2); border-radius: var(--r); padding: 12px 14px; font-size: 14px; }
  .nota-caja ul { margin: 6px 0 0; padding-left: 18px; color: var(--sub); line-height: 1.5; }
</style>
