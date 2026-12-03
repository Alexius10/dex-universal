<script>
  // Cambiar de golpe las evoluciones por intercambio (imposibles jugando solo) y, si se quiere, las de amistad,
  // por evolución a un nivel o con una piedra. Valores propuestos por Claude; el usuario los cambia antes de aplicar.
  let { ix, ed, solo = false } = $props();

  // Propuestas: piedra para las ramas que chocarían con otra evolución por nivel; nivel para el resto
  const PROPUESTA = {
    alakazam: 37, machamp: 37, golem: 37, gengar: 37, steelix: 30, scizor: 30, kingdra: 40, porygon2: 30,
    slowking: 'water-stone', politoed: 'sun-stone', espeon: 'sun-stone', umbreon: 'moon-stone',
    crobat: 30, blissey: 40, pikachu: 10, clefairy: 10, jigglypuff: 10, togetic: 15,
  };
  const piedras = (ix.p.objetos ?? []).filter(o => /-stone$/.test(o.id) && !['everstone', 'hard-stone'].includes(o.id));
  const nombre = id => ix.especies.get(id)?.nombre ?? id;
  const esAmistad = v => v.condiciones?.amistad_minima != null;

  // Filas: cada evolución por intercambio o por amistad del juego
  let filas = $state(ix.p.especies.flatMap(e => (e.evoluciones ?? []).map((v, k) => ({ v, k }))
    .filter(({ v }) => v.metodo === 'intercambio' || esAmistad(v))
    .map(({ v, k }) => {
      const p = PROPUESTA[v.a] ?? (v.metodo === 'intercambio' ? 37 : 30);
      const piedra = typeof p === 'string' && piedras.some(x => x.id === p);
      return { de: e.id, k, a: v.a, tipo: v.metodo === 'intercambio' ? 'intercambio' : 'amistad', v,
        marcada: v.metodo === 'intercambio', modo: piedra ? 'piedra' : 'nivel', nivel: typeof p === 'number' ? p : 36, piedra: piedra ? p : piedras[0]?.id };
    })));
  let msg = $state(''), error = $state(''), guardando = $state(false);

  function texto(v) {
    const c = v.condiciones ?? {};
    if (v.metodo === 'intercambio') return c.objeto_equipado ? `intercambio con ${ix.objetos?.get?.(c.objeto_equipado)?.nombre ?? (ix.p.objetos ?? []).find(o => o.id === c.objeto_equipado)?.nombre ?? c.objeto_equipado}` : 'intercambio';
    return `amistad${c.momento === 'dia' ? ' de día' : c.momento === 'noche' ? ' de noche' : ''}`;
  }

  async function aplicar() {
    msg = ''; error = '';
    const elegidas = filas.filter(f => f.marcada);
    if (!elegidas.length) { error = 'Marca al menos una evolución.'; return; }
    for (const f of elegidas) if (f.modo === 'nivel' && !(Number.isInteger(Number(f.nivel)) && f.nivel >= 2 && f.nivel <= 100)) { error = `${nombre(f.de)}: el nivel debe estar entre 2 y 100.`; return; }
    const porEsp = new Map();
    for (const f of elegidas) {
      if (!porEsp.has(f.de)) porEsp.set(f.de, structuredClone($state.snapshot(ix.especies.get(f.de))));
      const e = porEsp.get(f.de);
      e.evoluciones[f.k] = f.modo === 'nivel'
        ? { a: f.a, metodo: 'subir_nivel', condiciones: { nivel_minimo: Number(f.nivel) } }
        : { a: f.a, metodo: 'usar_objeto', condiciones: { objeto: f.piedra } };
    }
    guardando = true;
    try {
      await ed.guardarVarios('especies', [...porEsp.values()]);
      msg = `Cambiadas ${elegidas.length} evoluciones. Puedes revisarlas en la ficha de cada Pokémon.`;
      filas = filas.filter(f => !f.marcada);
    } catch (e) { error = e.message; }
    guardando = false;
  }
</script>

<details class="evf" class:solo open={solo}>
  <summary>Evoluciones por intercambio y amistad</summary>
  {#if filas.length}
    <p class="nota">Cambia las marcadas por evolución a un nivel o con una piedra. Las de intercambio vienen marcadas; las de amistad se pueden hacer jugando, márcalas si quieres simplificarlas. Los valores son una propuesta: cámbialos antes de aplicar. Si un Pokémon tiene dos evoluciones, usa una piedra para una de ellas: con dos por nivel solo saldría siempre la primera.</p>
    <ul>
      {#each filas as f, i (f.de + f.k)}
        <li>
          <label class="chk"><input type="checkbox" bind:checked={f.marcada} aria-label="Cambiar {nombre(f.de)} a {nombre(f.a)}" />
            <span><b>{nombre(f.de)} → {nombre(f.a)}</b> <small>{texto(f.v)}</small></span></label>
          {#if f.marcada}
            <div class="como">
              <select bind:value={f.modo} aria-label="Nuevo método de {nombre(f.a)}"><option value="nivel">Nivel</option>{#if piedras.length}<option value="piedra">Piedra</option>{/if}</select>
              {#if f.modo === 'nivel'}<input type="number" min="2" max="100" bind:value={f.nivel} aria-label="Nivel de {nombre(f.a)}" />
              {:else}<select bind:value={f.piedra} aria-label="Piedra de {nombre(f.a)}">{#each piedras as o}<option value={o.id}>{o.nombre}</option>{/each}</select>{/if}
            </div>
          {/if}
        </li>
      {/each}
    </ul>
    {#if error}<p class="error">{error}</p>{/if}
    <div class="acciones"><button class="prim" disabled={guardando} onclick={aplicar}>Cambiar evoluciones marcadas</button></div>
    {#if msg}<p class="ok">{msg}</p>{/if}
  {:else}<p class="nota">Este juego no tiene evoluciones por intercambio ni por amistad (o ya se han cambiado todas).</p>{/if}
</details>

<style>
  .evf.solo { border: 0; background: none; padding: 0; margin: 0; }
  .evf.solo > summary { display: none; }
  .evf { margin: 10px 0 4px; border: 1px solid var(--line2); border-radius: 12px; padding: 10px 12px; background: var(--card2); }
  summary { cursor: pointer; font-weight: 600; min-height: 32px; display: flex; align-items: center; }
  ul { list-style: none; padding: 0; margin: 8px 0; display: grid; gap: 8px; }
  li { display: grid; gap: 6px; padding: 6px 0; border-bottom: 1px solid var(--line); }
  .chk { display: flex; gap: 8px; align-items: center; font-size: 14.5px; }
  .chk small { color: var(--sub); }
  .como { display: flex; gap: 8px; padding-left: 28px; }
  select, input { padding: 7px; border: 1px solid var(--line2); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card); min-height: 40px; }
  input { width: 90px; }
  .ok { font-size: 14px; color: var(--sub); }
</style>
