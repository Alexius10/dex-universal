<script>
  // Campo para elegir un Pokémon (v0.41): se escribe el nombre y aparece una lista con sprite y tipos.
  // El texto se valida al guardar (como antes); aquí solo se ayuda a elegir.
  import Sprite from './Sprite.svelte';
  import TipoBadge from './TipoBadge.svelte';
  import { sprites } from '../lib/sprites.svelte.js';
  let { ix, texto = $bindable(''), etiqueta, lista = null, vacio = '' } = $props();

  const todas = lista ?? ix.p.especies.filter(e => e.indice_juego != null || !e.forma_de || e.indice_forma);
  const porNombre = new Map(todas.map(e => [e.nombre.toLowerCase(), e]));
  const actual = $derived(porNombre.get((texto ?? '').trim().toLowerCase()) ?? null);
  const conSprites = $derived(!!(sprites.conjunto || sprites.web));

  let abierto = $state(false), marca = $state(0), campo = $state(null);
  const sinAcentos = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const opciones = $derived.by(() => {
    if (!abierto) return [];
    const q = sinAcentos((texto ?? '').trim());
    if (!q || (actual && sinAcentos(actual.nombre) === q)) return todas.slice(0, 0);
    const empiezan = [], contienen = [];
    for (const e of todas) {
      const n = sinAcentos(e.nombre);
      if (n.startsWith(q)) empiezan.push(e); else if (n.includes(q)) contienen.push(e);
      if (empiezan.length >= 8) break;
    }
    return [...empiezan, ...contienen].slice(0, 8);
  });
  $effect(() => { opciones; marca = 0; });

  function elegir(e) { texto = e.nombre; abierto = false; queueMicrotask(() => campo?.dispatchEvent(new CustomEvent('elegido', { bubbles: true }))); }
  function tecla(ev) {
    if (!opciones.length) return;
    if (ev.key === 'ArrowDown') { ev.preventDefault(); marca = (marca + 1) % opciones.length; }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); marca = (marca - 1 + opciones.length) % opciones.length; }
    else if (ev.key === 'Enter') { ev.preventDefault(); elegir(opciones[marca]); }
    else if (ev.key === 'Escape') { abierto = false; }
  }
  const uid = Math.random().toString(36).slice(2);
</script>

<div class="elegir" class:invalido={(texto ?? '').trim() && !actual}>
  <span class="foto" aria-hidden="true">
    {#if actual && conSprites}<Sprite id={actual.id} numero={actual.numero} tam={34} />{:else}<span class="hueco"></span>{/if}
  </span>
  <input bind:this={campo} bind:value={texto} aria-label={etiqueta} placeholder={vacio} autocomplete="off" spellcheck="false"
    role="combobox" aria-expanded={opciones.length > 0} aria-controls="op-{uid}" aria-autocomplete="list"
    onfocus={() => (abierto = true)} oninput={() => (abierto = true)} onblur={() => (abierto = false)} onkeydown={tecla} />
  {#if actual}<span class="tipos">{#each actual.tipos as t}<TipoBadge {ix} id={t} peque />{/each}</span>{/if}
  {#if opciones.length}
    <ul class="opciones" id="op-{uid}" role="listbox">
      {#each opciones as e, k (e.id)}
        <li role="option" aria-selected={k === marca} class:sel={k === marca} onmousedown={ev => { ev.preventDefault(); elegir(e); }}>
          {#if conSprites}<Sprite id={e.id} numero={e.numero} tam={32} />{/if}
          <span class="n">{e.nombre}</span>
          <span class="tipos">{#each e.tipos as t}<TipoBadge {ix} id={t} peque />{/each}</span>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .elegir { position: relative; display: flex; align-items: center; gap: 8px; min-width: 0; border: 1px solid var(--borde-ctl); border-radius: var(--r-ctl); background: var(--card2); padding: 0 8px 0 6px; min-height: 46px; transition: border-color var(--t-rapida); }
  .elegir:focus-within { border-color: var(--red); box-shadow: 0 0 0 3px color-mix(in srgb, var(--red) 22%, transparent); }
  .elegir.invalido { border-color: var(--warn); }
  .foto { width: 36px; height: 36px; display: grid; place-items: center; flex: none; }
  .hueco { width: 22px; height: 22px; border-radius: 50%; border: 1.5px dashed var(--line2); }
  .elegir input, .elegir input:focus, .elegir input:hover { flex: 1; min-width: 0; min-height: 0; border: 0; border-radius: 0; box-shadow: none; background: none; font: 600 15.5px var(--texto); color: var(--ink); padding: 10px 0; outline: none; }
  .tipos { display: flex; gap: 4px; flex: none; }
  .opciones { position: absolute; z-index: 30; left: -1px; right: -1px; top: calc(100% + 6px); margin: 0; padding: 6px; list-style: none; background: var(--card); border: 1px solid var(--line2); border-radius: var(--r-ctl); box-shadow: var(--sombra-alta); max-height: 340px; overflow: auto; }
  .opciones li { display: flex; align-items: center; gap: 10px; padding: 4px 8px; min-height: 44px; border-radius: 10px; cursor: pointer; }
  .opciones li.sel, .opciones li:hover { background: var(--red-suave); }
  .opciones .n { flex: 1; min-width: 0; font-weight: 600; }
  @media (max-width: 400px) { .opciones .tipos { flex-direction: column; align-items: flex-end; gap: 2px; } }
  @media (max-width: 420px) { .elegir > .tipos { display: none; } }
</style>
