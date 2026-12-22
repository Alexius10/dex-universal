<script>
  import { especiesJuego, movimientosJuego } from '../lib/ui.js';
  // Editor del equipo de un entrenador (Crear hack). v0.41: tarjetas con sprite, tipos, nivel −/+ y «antes».
  import ElegirPokemon from './ElegirPokemon.svelte';
  import Paso from './Paso.svelte';
  import Icono from './Icono.svelte';
  import { autoguardar } from '../lib/autoguardar.svelte.js';
  import TipoBadge from './TipoBadge.svelte';
  let { t, ix, guardar, cerrar, deshacerPaso = null, orig = null, restaurar = null, txtRestaurar = 'Volver al original' } = $props();

  const copia = $state.snapshot(t);
  let conMov = $state(!!copia.con_movimientos), conObj = $state(!!copia.con_objetos);
  let equipo = $state(copia.equipo.map(m => ({ ...m, movimientos: [...(m.movimientos ?? [])] })));
  // v1.06 (3.ª gen): objetos que el entrenador usa en combate (hasta 4) y si piensa como un líder (IA)
  const conIA = copia.ia != null;
  let piensa = $state(conIA && (copia.ia & 7) === 7);
  let curasTxt = $state([0, 1, 2, 3].map(k => (copia.curas?.[k] ? (ix.p.objetos ?? []).find(o => o.id === copia.curas[k])?.nombre ?? copia.curas[k] : '')));

  // Nombres visibles <-> ids
  const elegibles = especiesJuego(ix);
  const nomEsp = new Map(ix.p.especies.map(e => [e.id, e.nombre]));
  const idEsp = new Map(elegibles.map(e => [e.nombre.toLowerCase(), e.id]));
  const nomMov = new Map(ix.p.movimientos.map(m => [m.id, m.nombre]));
  const idMov = new Map(ix.p.movimientos.map(m => [m.nombre.toLowerCase(), m.id]));
  const nomObj = new Map((ix.p.objetos ?? []).map(o => [o.id, o.nombre]));
  const idObj = new Map((ix.p.objetos ?? []).map(o => [o.nombre.toLowerCase(), o.id]));
  const uid = Math.random().toString(36).slice(2);

  // Texto editable de cada campo (nombre visible); se convierte a id al guardar
  let txt = $state(equipo.map(m => ({ esp: nomEsp.get(m.especie) ?? m.especie, obj: m.objeto ? nomObj.get(m.objeto) ?? m.objeto : '', movs: [0, 1, 2, 3].map(k => (m.movimientos[k] ? nomMov.get(m.movimientos[k]) ?? m.movimientos[k] : '')) })));

  // Los 4 últimos movimientos que aprende por nivel hasta ese nivel (lo que el juego usa si no hay movimientos propios)
  function porDefecto(idE, nivel) {
    const e = ix.especies.get(idE);
    const l = (e?.aprendizaje?.nivel ?? []).filter(([nv]) => nv <= nivel).map(([, m]) => m);
    return [...new Set(l)].slice(-4);
  }
  function activarMov(v) {
    conMov = v;
    if (v) txt.forEach((x, k) => { if (x.movs.every(s => !s)) { const d = porDefecto(idEsp.get(x.esp.toLowerCase()) ?? equipo[k].especie, equipo[k].nivel); x.movs = [0, 1, 2, 3].map(j => (d[j] ? nomMov.get(d[j]) : '')); } });
  }
  function anadir() {
    if (equipo.length >= 6) return;
    const ult = equipo[equipo.length - 1];
    equipo.push({ especie: ult?.especie ?? elegibles[0].id, nivel: ult?.nivel ?? 5, objeto: null, movimientos: [], iv: ult?.iv ?? 0 });
    // «propios» sin tocar: siguen a la especie y al nivel hasta que escribas uno
    txt.push({ esp: txt[txt.length - 1]?.esp ?? elegibles[0].nombre, obj: '', movs: ['', '', '', ''], solos: true });
  }
  // Deshacer: vuelve a como estaba al abrir el editor
  const inicioTxt = $state.snapshot(txt), inicioEq = $state.snapshot(equipo);
  function deshacer() { curasTxt = [...curasIni]; piensa = piensaIni; equipo = structuredClone(inicioEq); txt = structuredClone(inicioTxt); conMov = !!copia.con_movimientos; conObj = !!copia.con_objetos; }
  const curasIni = $state.snapshot(curasTxt), piensaIni = piensa;
  const tocado = $derived(JSON.stringify($state.snapshot(curasTxt)) !== JSON.stringify(curasIni) || piensa !== piensaIni || JSON.stringify($state.snapshot(equipo)) !== JSON.stringify(inicioEq) || JSON.stringify($state.snapshot(txt)) !== JSON.stringify(inicioTxt) || conMov !== !!copia.con_movimientos || conObj !== !!copia.con_objetos);
  // «antes»: lo que había en el juego original en ese hueco del equipo
  function antes(k) {
    const o = orig?.equipo?.[k];
    if (!orig) return null;
    if (!o) return 'nuevo';
    const e = idEsp.get((txt[k]?.esp ?? '').trim().toLowerCase());
    if (e === o.especie && Number(equipo[k]?.nivel) === o.nivel) return null;
    return `antes: ${nomEsp.get(o.especie) ?? o.especie} nv. ${o.nivel}`;
  }
  const tiposDe = k => ix.especies.get(idEsp.get((txt[k]?.esp ?? '').trim().toLowerCase()))?.tipos ?? [];
  function quitar(k) { if (equipo.length > 1) { equipo.splice(k, 1); txt.splice(k, 1); } }

  // Devuelve un texto si algo no vale; si no, guarda
  function enviar() {
    const nuevo = [];
    for (let k = 0; k < equipo.length; k++) {
      const x = txt[k], m = equipo[k];
      const e = idEsp.get(x.esp.trim().toLowerCase()) ?? (nomEsp.get(m.especie) === x.esp ? m.especie : null);
      if (!e) return `Pokémon ${k + 1}: «${x.esp}» no existe en este juego.`;
      const nivel = Number(m.nivel);
      if (!Number.isInteger(nivel) || nivel < 1 || nivel > 100) return `Pokémon ${k + 1}: el nivel debe estar entre 1 y 100.`;
      let objeto = null, movimientos = null;
      if (conObj && x.obj.trim()) { objeto = idObj.get(x.obj.trim().toLowerCase()); if (!objeto) return `Pokémon ${k + 1}: el objeto «${x.obj}» no existe.`; }
      if (conMov) {
        if (x.solos) { const d = porDefecto(e, nivel); x.movs = [0, 1, 2, 3].map(j => (d[j] ? nomMov.get(d[j]) : '')); }
        movimientos = [];
        for (const s of x.movs) { if (!s.trim()) continue; const id = idMov.get(s.trim().toLowerCase()); if (!id) return `Pokémon ${k + 1}: el movimiento «${s}» no existe.`; movimientos.push(id); }
        if (!movimientos.length) return `Pokémon ${k + 1}: pon al menos un movimiento.`;
      }
      nuevo.push({ ...$state.snapshot(m), especie: e, nivel, objeto, movimientos, crudo: e === m.especie ? $state.snapshot(m).crudo : undefined });
    }
    let extra = {};
    if (conIA) {
      const curas = [];
      for (const n of curasTxt) { if (!n.trim()) continue; const id = idObj.get(n.trim().toLowerCase()); if (!id) return `El objeto «${n}» no existe.`; curas.push(id); }
      extra = { curas, ia: piensa ? copia.ia | 7 : (copia.ia & 7) === 7 ? (copia.ia & ~6) >>> 0 : copia.ia };
    }
    return guardar({ ...copia, ...extra, equipo: nuevo, con_objetos: conObj, con_movimientos: conMov, n_pokemon: nuevo.length });
  }
  const auto = autoguardar({ firma: () => JSON.stringify([equipo, txt, conMov, conObj, piensa, curasTxt]), guardar: enviar, deshacer: deshacerPaso, titulo: () => copia.nombre });
</script>

<form class="eq" use:auto.nodo>
  <datalist id="mov-{uid}">{#each movimientosJuego(ix) as m}<option value={m.nombre}></option>{/each}</datalist>
  {#if conObj}<datalist id="obj-{uid}">{#each ix.p.objetos ?? [] as o}<option value={o.nombre}></option>{/each}</datalist>{/if}
  <div class="opc">
    <label class="interruptor"><input type="checkbox" checked={conMov} onchange={e => activarMov(e.currentTarget.checked)} /><span></span> Movimientos propios</label>
    <label class="interruptor"><input type="checkbox" bind:checked={conObj} /><span></span> Objetos</label>
  </div>
  {#if !conMov}<p class="nota">Sin movimientos propios, cada Pokémon usa los 4 últimos que aprende por nivel.</p>{/if}
  <div class="tarjetas">
  {#each equipo as m, k}
    {@const a = antes(k)}
    <div class="poke" role="group" aria-label="Pokémon {k + 1}">
      <ElegirPokemon {ix} bind:texto={txt[k].esp} etiqueta="Pokémon {k + 1}" lista={elegibles} />
      <div class="fila">
        <span class="nv-et">Nivel</span>
        <Paso bind:valor={m.nivel} etiqueta="Nivel del Pokémon {k + 1}" />
        <span class="tipos-m">{#each tiposDe(k) as ti}<TipoBadge {ix} id={ti} peque />{/each}</span>
        {#if equipo.length > 1}<button type="button" class="quitar" onclick={() => quitar(k)} aria-label="Quitar Pokémon {k + 1}" title="Quitar"><Icono n="cerrar" tam={18} /></button>{/if}
      </div>
      {#if a}<p class="antes" class:nuevo={a === 'nuevo'}>{a === 'nuevo' ? 'Nuevo en el equipo' : a}</p>{/if}
      {#if conObj}<label class="campo"><Icono n="objetos" tam={18} /><input list="obj-{uid}" bind:value={txt[k].obj} placeholder="Sin objeto" aria-label="Objeto del Pokémon {k + 1}" /></label>{/if}
      {#if conMov}
        <div class="movs">{#each [0, 1, 2, 3] as j}<input list="mov-{uid}" bind:value={txt[k].movs[j]} oninput={() => (txt[k].solos = false)} placeholder="Movimiento {j + 1}" aria-label="Movimiento {j + 1} del Pokémon {k + 1}" />{/each}</div>
      {/if}
    </div>
  {/each}
  {#if equipo.length < 6}<button type="button" class="anadir" onclick={anadir}><Icono n="mas" tam={20} />Añadir Pokémon</button>{/if}
  </div>
  {#if conIA}
    <datalist id="cura-{uid}">{#each ix.p.objetos ?? [] as o}<option value={o.nombre}></option>{/each}</datalist>
    <div class="combate-ent">
      <p class="paso-t">En combate</p>
      <label class="chk ex"><input type="checkbox" bind:checked={piensa} /><span>Piensa como un líder<small class="exp">Elige ataques eficaces según los tipos y evita los que no sirven.</small></span></label>
      <p class="nota">Objetos que usa durante el combate (hasta 4), como pociones. Ej.: dos Superpociones.</p>
      <div class="curas">{#each curasTxt as _, k (k)}<input list="cura-{uid}" bind:value={curasTxt[k]} placeholder="Objeto {k + 1}" aria-label="Objeto de combate {k + 1}" />{/each}</div>
    </div>
  {/if}
  {#if auto.error}<p class="error" role="alert">{auto.error} No se guarda hasta que lo corrijas.</p>{/if}
  <div class="acciones">
    {#if tocado}<button type="button" onclick={deshacer}><Icono n="deshacer" tam={18} />Deshacer</button>{/if}
    {#if restaurar}<button type="button" onclick={() => { auto.asentar(); restaurar(); cerrar(); }}><Icono n="original" tam={18} />{txtRestaurar}</button>{/if}
    <button type="button" class="prim" onclick={cerrar}>Listo</button>
  </div>
</form>

<style>
  .eq { padding: 12px 0 4px; display: grid; gap: 12px; }
  .opc { display: flex; gap: 18px; flex-wrap: wrap; font-size: 14.5px; }
  .tarjetas { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 10px; }
  .poke { display: grid; gap: 8px; align-content: start; background: var(--card2); border: 1px solid var(--line); border-radius: 14px; padding: 10px; }
  .poke :global(.elegir) { background: var(--card); }
  .fila { display: flex; gap: 8px; align-items: center; }
  .nv-et { font-size: 13px; color: var(--sub); }
  .tipos-m { flex: 1; display: none; gap: 4px; flex-wrap: wrap; justify-content: flex-end; }
  .quitar { width: 40px; height: 40px; display: grid; place-items: center; border: 1px solid var(--line2); border-radius: 10px; background: none; color: var(--sub); cursor: pointer; flex: none; }
  .quitar:hover { color: var(--red2); border-color: var(--red); }
  @media (max-width: 420px) { .tipos-m { display: flex; } }
  .fila > .quitar { margin-left: auto; }
  .antes { margin: 0; font-size: 13px; color: var(--warn); }
  .antes.nuevo { color: var(--good); }
  .campo { display: flex; align-items: center; gap: 8px; border: 1px solid var(--borde-ctl); border-radius: var(--r-ctl); background: var(--card); padding: 0 10px; color: var(--sub); }
  .campo input, .campo input:focus { border: 0; box-shadow: none; padding: 0; background: none; flex: 1; min-height: 42px; font: inherit; color: var(--ink); outline: none; min-width: 0; }
  .movs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .movs input { padding: 8px 10px; border: 1px solid var(--borde-ctl); border-radius: 10px; font: 14px var(--texto); color: var(--ink); background: var(--card); min-height: 40px; min-width: 0; }
  .anadir { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 64px; border: 1.5px dashed var(--line2); border-radius: 14px; background: none; color: var(--sub); font: 600 15px var(--texto); cursor: pointer; }
  .anadir:hover { color: var(--red2); border-color: var(--red); }
  .acciones button { display: inline-flex; align-items: center; gap: 6px; }
  .interruptor { position: relative; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
  .interruptor input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; margin: 0; cursor: pointer; z-index: 1; }
  .interruptor span { width: 38px; height: 22px; border-radius: 999px; background: var(--line2); position: relative; transition: background var(--t-rapida); flex: none; }
  .interruptor span::after { content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: var(--card); transition: transform var(--t-rapida) var(--curva); }
  .interruptor input:checked + span { background: var(--red); }
  .interruptor input:checked + span::after { transform: translateX(16px); }
  .interruptor input:focus-visible + span { outline: 2px solid var(--red); outline-offset: 2px; }
  .combate-ent { margin-top: 12px; }
  .curas { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .curas input { min-width: 0; }
</style>
