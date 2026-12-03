<script>
  // Editor del equipo de un entrenador (Crear hack)
  let { t, ix, guardar, cerrar } = $props();

  const copia = $state.snapshot(t);
  let conMov = $state(!!copia.con_movimientos), conObj = $state(!!copia.con_objetos);
  let equipo = $state(copia.equipo.map(m => ({ ...m, movimientos: [...(m.movimientos ?? [])] })));
  let error = $state(''), guardando = $state(false);

  // Nombres visibles <-> ids
  const elegibles = ix.p.especies.filter(e => e.indice_juego != null || !e.forma_de || e.indice_forma);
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
    txt.push({ esp: txt[txt.length - 1]?.esp ?? elegibles[0].nombre, obj: '', movs: ['', '', '', ''] });
  }
  function quitar(k) { if (equipo.length > 1) { equipo.splice(k, 1); txt.splice(k, 1); } }

  async function enviar(ev) {
    ev.preventDefault(); error = '';
    const nuevo = [];
    for (let k = 0; k < equipo.length; k++) {
      const x = txt[k], m = equipo[k];
      const e = idEsp.get(x.esp.trim().toLowerCase()) ?? (nomEsp.get(m.especie) === x.esp ? m.especie : null);
      if (!e) return (error = `Pokémon ${k + 1}: «${x.esp}» no existe en este juego.`);
      const nivel = Number(m.nivel);
      if (!Number.isInteger(nivel) || nivel < 1 || nivel > 100) return (error = `Pokémon ${k + 1}: el nivel debe estar entre 1 y 100.`);
      let objeto = null, movimientos = null;
      if (conObj && x.obj.trim()) { objeto = idObj.get(x.obj.trim().toLowerCase()); if (!objeto) return (error = `Pokémon ${k + 1}: el objeto «${x.obj}» no existe.`); }
      if (conMov) {
        movimientos = [];
        for (const s of x.movs) { if (!s.trim()) continue; const id = idMov.get(s.trim().toLowerCase()); if (!id) return (error = `Pokémon ${k + 1}: el movimiento «${s}» no existe.`); movimientos.push(id); }
        if (!movimientos.length) return (error = `Pokémon ${k + 1}: pon al menos un movimiento.`);
      }
      nuevo.push({ ...$state.snapshot(m), especie: e, nivel, objeto, movimientos, crudo: e === copia.equipo[k]?.especie ? copia.equipo[k].crudo : undefined });
    }
    guardando = true;
    try { await guardar({ ...copia, equipo: nuevo, con_objetos: conObj, con_movimientos: conMov, n_pokemon: nuevo.length }); cerrar(); }
    catch (e) { error = e.message; }
    guardando = false;
  }
</script>

<form class="eq" onsubmit={enviar}>
  <datalist id="esp-{uid}">{#each elegibles as e}<option value={e.nombre}></option>{/each}</datalist>
  <datalist id="mov-{uid}">{#each ix.p.movimientos as m}<option value={m.nombre}></option>{/each}</datalist>
  {#if conObj}<datalist id="obj-{uid}">{#each ix.p.objetos ?? [] as o}<option value={o.nombre}></option>{/each}</datalist>{/if}
  <div class="opc">
    <label><input type="checkbox" checked={conMov} onchange={e => activarMov(e.currentTarget.checked)} /> Movimientos propios</label>
    <label><input type="checkbox" bind:checked={conObj} /> Objetos</label>
  </div>
  {#if !conMov}<p class="nota">Sin movimientos propios, cada Pokémon usa los 4 últimos que aprende por nivel.</p>{/if}
  {#each equipo as m, k}
    <fieldset>
      <legend>Pokémon {k + 1}</legend>
      <div class="fila">
        <label class="esp">Pokémon<input list="esp-{uid}" bind:value={txt[k].esp} aria-label="Pokémon {k + 1}" /></label>
        <label class="nv">Nivel<input type="number" min="1" max="100" bind:value={m.nivel} aria-label="Nivel del Pokémon {k + 1}" /></label>
        {#if equipo.length > 1}<button type="button" class="quitar" onclick={() => quitar(k)} aria-label="Quitar Pokémon {k + 1}">Quitar</button>{/if}
      </div>
      {#if conObj}<label>Objeto<input list="obj-{uid}" bind:value={txt[k].obj} placeholder="Ninguno" aria-label="Objeto del Pokémon {k + 1}" /></label>{/if}
      {#if conMov}
        <div class="movs">{#each [0, 1, 2, 3] as j}<input list="mov-{uid}" bind:value={txt[k].movs[j]} placeholder="—" aria-label="Movimiento {j + 1} del Pokémon {k + 1}" />{/each}</div>
      {/if}
    </fieldset>
  {/each}
  {#if error}<p class="error">{error}</p>{/if}
  <div class="acciones">
    {#if equipo.length < 6}<button type="button" onclick={anadir}>Añadir Pokémon</button>{/if}
    <button type="button" onclick={cerrar}>Cancelar</button>
    <button class="prim" disabled={guardando}>Guardar equipo</button>
  </div>
</form>

<style>
  .eq { padding: 10px 0 4px; display: grid; gap: 10px; }
  .opc { display: flex; gap: 16px; flex-wrap: wrap; font-size: 14px; }
  .opc label { display: flex; gap: 6px; align-items: center; }
  fieldset { border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px 10px; margin: 0; display: grid; gap: 8px; }
  legend { font-size: 13px; color: var(--muted, #777); padding: 0 4px; }
  label { display: grid; gap: 3px; font-size: 13px; color: var(--muted, #666); }
  input:not([type=checkbox]) { padding: 8px; border: 1px solid var(--line2); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card2); min-height: 42px; min-width: 0; }
  .fila { display: flex; gap: 8px; align-items: end; }
  .esp { flex: 1; }
  .nv { width: 76px; }
  .quitar { padding: 8px 12px; min-height: 42px; border: 1px solid var(--line2); border-radius: 10px; background: var(--card); color: var(--ink); cursor: pointer; }
  .movs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
</style>
