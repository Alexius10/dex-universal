<script>
  // v1.48: campo para elegir un objeto viendo su dibujo. Al tocarlo sale la lista entera (en el orden del juego); al escribir, se filtra.
  // Dos usos: bind:texto (el editor valida al guardar) o valor + cambia(texto) (se avisa al elegir o al salir del campo).
  import { tick } from 'svelte';
  import Objeto from './Objeto.svelte';
  let { ix, texto = $bindable(null), valor = null, cambia = null, etiqueta, vacio = 'Sin objeto', lista = null } = $props();

  const todos = $derived([...new Map((lista ?? ix.p.objetos ?? []).map(o => (typeof o === 'string' ? ix.objetos.get(o) : o)).filter(Boolean).map(o => [o.id, o])).values()]);
  const porNombre = $derived(new Map(todos.map(o => [o.nombre.toLowerCase(), o])));
  const nombreDe = id => (id ? ix.objetos.get(id)?.nombre ?? id : '');
  let propio = $state(nombreDe(valor));
  $effect(() => { propio = nombreDe(valor); });
  const t = $derived(cambia ? propio : texto ?? '');
  function poner(v) { if (cambia) propio = v; else texto = v; }
  const actual = $derived(porNombre.get(t.trim().toLowerCase()) ?? null);

  let abierto = $state(false), tecleado = $state(false), marca = $state(-1), campo = $state(null), ul = $state(null);
  const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const opciones = $derived.by(() => {
    if (!abierto) return [];
    const q = llano(t.trim());
    if (!q || !tecleado) return todos;
    const a = [], b = [];
    for (const o of todos) { const n = llano(o.nombre); if (n.startsWith(q)) a.push(o); else if (n.includes(q)) b.push(o); }
    return [...a, ...b].slice(0, 40);
  });
  async function abrir() {
    if (abierto) return;
    abierto = true; tecleado = false; marca = actual ? todos.indexOf(actual) : -1;
    campo?.select?.();
    await tick(); ver();
  }
  function ver() { const li = ul?.children[marca]; if (li) ul.scrollTop = li.offsetTop - ul.clientHeight / 2 + li.clientHeight / 2; }
  function elegir(o) {
    poner(o.nombre); abierto = false;
    cambia?.(o.nombre); queueMicrotask(() => campo?.dispatchEvent(new CustomEvent('elegido', { bubbles: true })));
  }
  async function tecla(ev) {
    if (ev.key === 'Escape') { abierto = false; return; }
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault(); if (!abierto) return abrir();
      const n = opciones.length; if (!n) return;
      marca = ev.key === 'ArrowDown' ? (marca + 1) % n : (marca - 1 + n) % n; await tick(); ver();
    } else if (ev.key === 'Enter' && abierto && opciones[marca]) { ev.preventDefault(); elegir(opciones[marca]); }
  }
  const uid = Math.random().toString(36).slice(2);
</script>

<div class="elegir obje" class:invalido={t.trim() && !actual}>
  <span class="foto" aria-hidden="true">{#if actual}<Objeto {ix} id={actual.id} />{:else}<span class="hueco"></span>{/if}</span>
  <input bind:this={campo} value={t} aria-label={etiqueta} placeholder={vacio} autocomplete="off" spellcheck="false"
    role="combobox" aria-expanded={opciones.length > 0} aria-controls="ob-{uid}" aria-autocomplete="list" aria-activedescendant={abierto && opciones[marca] ? `ob-${uid}-${marca}` : undefined}
    onfocus={abrir} onclick={abrir} oninput={e => { poner(e.currentTarget.value); abierto = true; tecleado = true; marca = e.currentTarget.value.trim() ? 0 : -1; }}
    onblur={() => (abierto = false)} onchange={e => cambia?.(e.currentTarget.value)} onkeydown={tecla} />
  {#if opciones.length}
    <ul class="opciones" id="ob-{uid}" role="listbox" bind:this={ul} onmousedown={e => e.preventDefault()}>
      {#each opciones as o, k (o.id)}
        <li role="option" id="ob-{uid}-{k}" aria-selected={k === marca} class:sel={k === marca} onclick={() => elegir(o)}><Objeto {ix} id={o.id} /><span class="n">{o.nombre}</span></li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .elegir { position: relative; display: flex; align-items: center; gap: 8px; min-width: 0; padding: 0 8px 0 6px; min-height: 46px; }
  .elegir.invalido { outline: 2px solid var(--warn); }
  .foto { width: 32px; height: 32px; display: grid; place-items: center; flex: none; }
  .hueco { width: 18px; height: 18px; border: 2px dashed currentColor; opacity: .5; }
  .elegir input { flex: 1; min-width: 0; min-height: 44px; border: 0; background: none; font: 600 15px var(--texto); padding: 10px 0; }
  .opciones { position: absolute; z-index: 30; left: 0; right: 0; min-width: min(250px, 80vw); top: calc(100% + 6px); margin: 0; padding: 6px; list-style: none; max-height: 290px; overflow-y: auto; overscroll-behavior: contain; }
  .opciones li { display: flex !important; align-items: center; gap: 10px; padding: 4px 8px !important; min-height: 44px; cursor: pointer; border: 0 !important; background: none; }
  .opciones li.sel, .opciones li:hover { background: #f3c9a3 !important; }
  .opciones .n { flex: 1; font-weight: 600; font-size: 15px; }
</style>
