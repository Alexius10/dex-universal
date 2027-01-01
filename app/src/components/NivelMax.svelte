<script>
  import { repelentesDelSuelo } from '../lib/objetosAzar.js'; // v1.80
  import { confirmar } from '../lib/dialogo.svelte.js';
  import { datosRepelente, esRuta29, datosBotiquin } from '../lib/mejoras.js';
  // Herramienta Mejoras del juego (Cristal): límite de nivel y Caramelo Raro infinito (v0.51), Repelente infinito (v0.52).
  import Icono from './Icono.svelte';
  import Variocolor from './Variocolor.svelte';
  import { calcularHitos } from '../lib/nivelmax.js';
  let { ix, ed, hack } = $props();

  const oroPlata = $derived(hack.base.manifiesto.juego_base === 'oro-plata'); // v1.50: sin Celebi (no existe el evento) y con Suicune errante
  const cfg = $derived(ix.reglas.parches_cristal ?? {});
  const enBase = $derived(hack.base.reglas?.parches_cristal ?? {});
  const r = $derived(calcularHitos(ix.p, cfg));
  let msg = $state(''), error = $state('');

  async function poner(cambio, datos = {}, restaurar = []) {
    msg = ''; error = '';
    const nuevo = { limite: false, caramelo: false, topes: {}, ...(ed.regla('parches_cristal') ?? {}), ...cambio };
    for (const [k, v] of Object.entries(nuevo.topes)) if (!Number.isInteger(v)) delete nuevo.topes[k];
    if (!Number.isInteger(nuevo.final)) delete nuevo.final;
    if (!nuevo.repelente) delete nuevo.repelente;
    if (!nuevo.correr) delete nuevo.correr;
    if (!nuevo.mt) delete nuevo.mt;
    if (!nuevo.texto) delete nuevo.texto;
    if (!nuevo.obediencia) delete nuevo.obediencia;
    if (!nuevo.botiquin) delete nuevo.botiquin;
    if (!nuevo.mo) delete nuevo.mo;
    if (!nuevo.gsball) delete nuevo.gsball;
    if (!nuevo.recordador) delete nuevo.recordador;
    if (!nuevo.variocolor) delete nuevo.variocolor; // v2.03
    const vacio = !nuevo.limite && !nuevo.caramelo && !nuevo.repelente && !nuevo.correr && !nuevo.mt && !nuevo.texto && !nuevo.obediencia && !nuevo.botiquin && !nuevo.mo && !nuevo.gsball && !nuevo.recordador && !nuevo.variocolor && !Object.keys(nuevo.topes).length && nuevo.final == null;
    try { await ed.reglaYDatos('parches_cristal', vacio ? null : nuevo, datos, restaurar); return true; } catch (e) { error = e.message; return false; }
  }

  // Repelente infinito (v0.52): el Repelente pasa a objeto clave; desde v0.82 está en la mochila al empezar;
  // los Repelentes de las tiendas se quitan y los del suelo pasan a Superrepelente (como objeto clave, comprarlo o
  // recogerlo varias veces no tiene sentido).
  const OBJ = $derived(ix.p.indices_juego?.objetos ?? {});
  async function repelente(activar) {
    const rep = OBJ[0x14], sup = OBJ[0x2a], poc = OBJ[0x12];
    if (!rep || !sup || !poc) { error = 'No se reconocen los objetos de este juego.'; return; }
    const suelo = ix.p.objetos_mapa ?? [], tiendas = ix.p.tiendas ?? [];
    if (activar) {
      const dr = datosRepelente($state.snapshot(ix.p), (s, id) => ed.original(s, id));
      const obj = ed.receta().aleatorio?.suelo ? repelentesDelSuelo(hack.base.objetos_mapa, sup) : dr.objetos_mapa, tie = dr.tiendas;
      if (await poner({ repelente: true }, { objetos_mapa: obj, tiendas: tie })) {
        const partes = ['estará en el bolsillo de objetos clave al empezar partida nueva'];
        const n = obj.filter(o => o.objeto === sup).length;
        if (n) partes.push(n === 1 ? 'el Repelente del suelo pasa a Superrepelente' : `${n} Repelentes del suelo pasan a Superrepelente`);
        if (tie.length) partes.push(`se quita de ${tie.length === 1 ? 'una tienda' : `${tie.length} tiendas`}`);
        msg = `Repelente infinito: ${partes.join('; ')}.`;
      }
    } else {
      const volver = [];
      for (const o of suelo) {
        const or = ed.original('objetos_mapa', o.id);
        if (or && ((o.objeto === rep && or.objeto === poc && esRuta29(o)) || (o.objeto === sup && or.objeto === rep))) volver.push(['objetos_mapa', o.id]);
      }
      for (const t of tiendas) {
        const or = ed.original('tiendas', t.id);
        if (or?.objetos.includes(rep) && JSON.stringify(or.objetos.filter(x => x !== rep)) === JSON.stringify(t.objetos)) volver.push(['tiendas', t.id]);
      }
      if (await poner({ repelente: false }, {}, volver)) msg = volver.length ? 'Repelente infinito quitado; los objetos y tiendas vuelven a como estaban.' : 'Repelente infinito quitado.';
    }
  }
  // Centro Pokémon portátil (v0.67)
  async function botiquin(activar) {
    const db = datosBotiquin($state.snapshot(ix.p), (s, id) => ed.original(s, id));
    if (!db) { error = 'No se reconocen los objetos de este juego.'; return; }
    if (activar) {
      if (await poner({ botiquin: true }, { objetos_mapa: db.objetos_mapa, objetos: db.objetos }))
        msg = 'Botiquín: estará en el bolsillo de objetos clave al empezar partida nueva.';
    } else {
      const volver = [['objetos', db.bot]];
      for (const o of ix.p.objetos_mapa ?? []) { const or = ed.original('objetos_mapa', o.id); if (or && o.objeto === db.bot && or.objeto === db.ant) volver.push(['objetos_mapa', o.id]); }
      if (await poner({ botiquin: false }, {}, volver)) msg = 'Botiquín quitado.';
    }
  }

  // Recordador de movimientos (v0.97): coste a elegir (gratis, dinero u objeto); se cobra solo si aprende el movimiento
  const PAGOS = ['pearl', 'big-pearl', 'nugget', 'tiny-mushroom', 'big-mushroom', 'stardust', 'star-piece'];
  const pagos = $derived(PAGOS.map(id => ix.p.objetos?.find(o => o.id === id)).filter(Boolean));
  const rec = $derived(cfg.recordador ?? null);
  function recordador(cambio) {
    const actual = rec ?? { tipo: 'gratis' };
    let n = cambio === false ? null : { ...actual, ...cambio };
    if (n) {
      if (n.tipo === 'dinero') n = { tipo: 'dinero', cantidad: Math.max(1, Math.min(99999, Math.round(Number(n.cantidad) || 500))) };
      else if (n.tipo === 'objeto') n = { tipo: 'objeto', objeto: pagos.some(o => o.id === n.objeto) ? n.objeto : pagos[0]?.id };
      else n = { tipo: 'gratis' };
      if (n.tipo === 'objeto' && !n.objeto) { error = 'No hay objetos de pago en este juego.'; return; }
    }
    poner({ recordador: n });
  }

  // Dos modos (v0.56): automático (topes = nivel más alto del equipo de cada combate, no se editan) o personalizado
  // (se guardan todos los topes y ya no cambian solos)
  const personal = $derived(Object.keys(cfg.topes ?? {}).length > 0 || cfg.final != null);
  const limpiar = v => Math.max(1, Math.min(100, Math.round(Number(v))));
  const todos = () => Object.fromEntries(r.hitos.map(h => [h.id, h.tope]));
  async function modo(p) {
    if (p === personal) return;
    if (p) await poner({ topes: todos(), final: r.final.tope });
    else if (await confirmar({ titulo: '¿Volver a los topes automáticos?', texto: 'Se pierden los topes que has escrito. Podrás deshacerlo.', si: 'Volver a automáticos' })) await poner({ topes: {}, final: undefined });
  }
  function tope(id, v, input) {
    if (v === '' || !Number.isFinite(Number(v))) { input.value = r.hitos.find(h => h.id === id)?.tope ?? ''; return; }
    poner({ topes: { ...todos(), [id]: limpiar(v) }, final: r.final.tope });
  }
  function tFinal(v, input) {
    if (v === '' || !Number.isFinite(Number(v))) { input.value = r.final.tope; return; }
    poner({ topes: todos(), final: limpiar(v) });
  }
</script>

<p class="sub">Cambios en cómo funciona el juego. Cada uno se activa por separado.</p>

<div class="opciones">
  <label class="op"><input type="checkbox" checked={!!cfg.limite} disabled={!!enBase.limite} onchange={e => poner({ limite: e.currentTarget.checked })} />
    <span><b>Límite de nivel</b><small>{enBase.limite ? 'La ROM base ya lo lleva: solo se pueden cambiar los topes.' : 'Tus Pokémon no pueden subir del nivel del próximo jefe (líder, rival, Team Rocket o Alto Mando) hasta que le ganes. Los topes se ven y se cambian abajo.'}</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.caramelo} disabled={!!enBase.caramelo} onchange={e => poner({ caramelo: e.currentTarget.checked })} />
    <span><b>Caramelo Raro infinito</b><small>Uno en la mochila desde el principio, que no se gasta al usarlo. Con el límite activado solo sube hasta el tope.</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.repelente} disabled={!!enBase.repelente} onchange={e => repelente(e.currentTarget.checked)} />
    <span><b>Repelente infinito</b><small>{enBase.repelente ? 'La ROM base ya lo lleva.' : `El Repelente pasa a objeto clave: se usa una vez para activarlo y otra para quitarlo (se puede registrar en SELECT). Dejan de salir los salvajes de menos nivel que tu primer Pokémon, salvo ${oroPlata ? 'Raikou, Entei y Suicune' : 'Raikou y Entei'}. Está en la mochila desde el principio de la partida.`}</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.correr} disabled={!!enBase.correr} onchange={e => poner({ correr: e.currentTarget.checked })} />
    <span><b>Correr con B</b><small>{enBase.correr ? 'La ROM base ya lo lleva.' : 'Manteniendo B pulsado se anda a la velocidad de la bici. No cambia la bici, el surf ni el hielo.'}</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.mt} disabled={!!enBase.mt} onchange={e => poner({ mt: e.currentTarget.checked })} />
    <span><b>MT reutilizables</b><small>{enBase.mt ? 'La ROM base ya lo lleva.' : 'Enseñar una MT ya no la gasta: con una sola puedes enseñarla a todos los Pokémon compatibles.'}</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.texto} disabled={!!enBase.texto} onchange={e => poner({ texto: e.currentTarget.checked })} />
    <span><b>Texto rápido por defecto</b><small>{enBase.texto ? 'La ROM base ya lo lleva.' : 'Las partidas nuevas empiezan con la velocidad de texto en Rápido (si ya hay una partida guardada, se mantienen sus opciones). Las animaciones de combate no cambian.'}</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.obediencia} disabled={!!enBase.obediencia} onchange={e => poner({ obediencia: e.currentTarget.checked })} />
    <span><b>Obediencia total</b><small>{enBase.obediencia ? 'La ROM base ya lo lleva.' : 'Los Pokémon intercambiados (o de otro entrenador) te obedecen siempre, aunque te falten medallas.'}</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.botiquin} disabled={!!enBase.botiquin} onchange={e => botiquin(e.currentTarget.checked)} />
    <span><b>Centro Pokémon portátil</b><small>{enBase.botiquin ? 'La ROM base ya lo lleva.' : 'Un objeto clave nuevo, el Botiquín: al usarlo fuera de combate cura a todo el equipo, sin gastarse (se puede registrar en SELECT). Está en la mochila desde el principio de la partida.'}</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.mo} disabled={!!enBase.mo} onchange={e => poner({ mo: e.currentTarget.checked })} />
    <span><b>MO sin enseñarlas</b><small>{enBase.mo ? 'La ROM base ya lo lleva.' : 'Corte, Surf, Fuerza, Remolino, Cascada, Golpe Roca y Golpe Cabeza se usan en el mapa si algún Pokémon del equipo puede aprenderlos, aunque no los sepa (con su medalla, como siempre). Vuelo y Destello hay que enseñarlos.'}</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.recordador} disabled={!!enBase.recordador} onchange={e => recordador(e.currentTarget.checked ? {} : false)} />
    <span><b>Recordador de movimientos</b><small>{enBase.recordador ? 'La ROM base ya lo lleva.' : 'Un objeto clave nuevo, la Memoria: al usarlo eliges un Pokémon del equipo y uno de los movimientos que ya podría haber aprendido por nivel y no sabe. Está en la mochila desde el principio de la partida.'}</small></span></label>
  {#if cfg.recordador && !enBase.recordador}
    <div class="rec-coste" role="radiogroup" aria-label="Coste del recordador">
      <label><input type="radio" name="rec-coste" checked={rec.tipo === 'gratis'} onchange={() => recordador({ tipo: 'gratis' })} /> Gratis</label>
      <label><input type="radio" name="rec-coste" checked={rec.tipo === 'dinero'} onchange={() => recordador({ tipo: 'dinero', cantidad: rec.cantidad ?? 500 })} /> Dinero</label>
      {#if rec.tipo === 'dinero'}<label class="num">¥ por movimiento <input type="number" min="1" max="99999" step="100" inputmode="numeric" value={rec.cantidad} onchange={e => recordador({ tipo: 'dinero', cantidad: e.currentTarget.value })} /></label>{/if}
      {#if pagos.length}<label><input type="radio" name="rec-coste" checked={rec.tipo === 'objeto'} onchange={() => recordador({ tipo: 'objeto', objeto: rec.objeto ?? pagos[0].id })} /> Un objeto</label>{/if}
      {#if rec.tipo === 'objeto'}<label class="num">Objeto <select value={rec.objeto} onchange={e => recordador({ tipo: 'objeto', objeto: e.currentTarget.value })}>{#each pagos as o (o.id)}<option value={o.id}>{o.nombre}</option>{/each}</select></label>{/if}
      <small>Solo se cobra si el Pokémon aprende el movimiento.</small>
    </div>
  {/if}
  {#if !oroPlata}
  <label class="op"><input type="checkbox" checked={!!cfg.gsball} disabled={!!enBase.gsball} onchange={e => poner({ gsball: e.currentTarget.checked })} />
    <span><b>Celebi (GS Ball)</b><small>{enBase.gsball ? 'La ROM base ya lo lleva.' : 'La GS Ball, que en este cartucho solo daba un evento ya imposible, está en la mochila desde el principio. Cuando César te haga las Poké Balls, enséñasela: se la queda un día y, al devolvértela, puedes ir con ella al santuario del Encinar a por Celebi (nivel 30).'}</small></span></label>
  {/if}
</div>
<Variocolor valor={cfg.variocolor} juego={hack.base.manifiesto.juego_base} cambiar={v => poner({ variocolor: v })} />
{#if cfg.caramelo && !cfg.limite}<p class="aviso-c"><Icono n="aviso" tam={16} />Sin el límite, el Caramelo Raro infinito permite subir a nivel 100 desde el principio.</p>{/if}

{#if cfg.limite}
  <h3>Topes del límite de nivel</h3>
  <p class="nota">Tus Pokémon no pueden pasar del tope del siguiente combate importante: dejan de ganar experiencia útil, el Caramelo Raro no hace efecto y la Guardería no los sube.</p><details class="mas-info"><summary>Más información</summary><p>Al ganar ese combate, el tope pasa al siguiente. Si te saltas uno y ganas otro posterior, cuenta el más avanzado.</p></details>
  <div class="modos" role="radiogroup" aria-label="Cómo se fijan los topes">
    <button role="radio" aria-checked={!personal} class:on={!personal} onclick={() => modo(false)}><b>Automático</b><small>Cada tope es el nivel más alto del equipo de ese combate. Se actualizan solos si cambias equipos o dificultad.</small></button>
    <button role="radio" aria-checked={personal} class:on={personal} onclick={() => modo(true)}><b>Personalizado</b><small>Escribes tú cada tope. Empiezan con los automáticos y ya no cambian solos.</small></button>
  </div>
  {#if !personal}<p class="nota">Si un combate tiene un equipo más débil que el anterior, se mantiene el tope anterior.</p>{/if}
  <ol class="hitos">
    {#each r.hitos as h, k (h.id)}
      <li>
        <span class="n">{k + 1}</span>
        <div class="t"><b>{h.nombre}</b><small>{h.quien}{personal && h.nivelEquipo ? ` · su equipo llega a nivel ${h.nivelEquipo}` : ''}</small>{#if personal && h.baja}<small class="baja">Más bajo que el tope anterior: al llegar aquí el límite bajaría.</small>{/if}</div>
        {#if personal}
          <label class="v"><span class="sr">Tope de {h.nombre}</span>
            <input type="number" min="1" max="100" inputmode="numeric" value={h.tope} aria-label="Tope: {h.nombre}" onchange={e => tope(h.id, e.currentTarget.value, e.currentTarget)} /></label>
        {:else}
          <span class="fijo" aria-label="Tope: {h.nombre}">{h.tope}</span>
        {/if}
      </li>
    {/each}
    <li class="final">
      <span class="n"><Icono n="hecho" tam={14} /></span>
      <div class="t"><b>Después de todo</b><small>Hasta el combate final ({r.final.quien || 'Rojo'})</small></div>
      {#if personal}
        <label class="v"><input type="number" min="1" max="100" inputmode="numeric" value={r.final.tope} aria-label="Tope final" onchange={e => tFinal(e.currentTarget.value, e.currentTarget)} /></label>
      {:else}
        <span class="fijo" aria-label="Tope final">{r.final.tope}</span>
      {/if}
    </li>
  </ol>
  <p class="nota">Antes del primer hito, el tope es el de la 1.ª medalla.</p>
{/if}
{#if msg}<p class="ok">{msg}</p>{/if}
{#if error}<p class="error">{error}</p>{/if}

<style>
  .t small.baja { color: var(--warn); font-weight: 600; }
  .opciones { display: grid; gap: 8px; margin: 8px 0; }
  .op { display: flex; gap: 12px; align-items: flex-start; padding: 12px; border-radius: 14px; background: var(--card); border: 1px solid var(--line); cursor: pointer; }
  .op input { width: 20px; height: 20px; margin-top: 2px; accent-color: var(--red); flex: none; }
  .op span { display: grid; gap: 2px; }
  .op small { color: var(--sub); font-size: 13px; line-height: 1.4; }
  .aviso-c { display: flex; gap: 6px; align-items: center; color: var(--warn); font-size: 14px; }
  h3 { font: 700 16px var(--display); margin: 16px 0 4px; color: var(--ink); }
  .hitos { list-style: none; margin: 8px 0; padding: 0; display: grid; gap: 4px; }
  .hitos li { display: flex; align-items: center; gap: 10px; background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 6px 8px 6px 10px; }
  .n { width: 26px; height: 26px; flex: none; border-radius: 50%; display: grid; place-items: center; background: var(--hundido); color: var(--sub); font: 700 12.5px var(--texto); }
  .final .n { background: var(--red); color: var(--sobre-acento); }
  .t { flex: 1; min-width: 0; display: grid; }
  .t b { font-size: 14.5px; }
  .t small { color: var(--sub); font-size: 12.5px; }
  .v input { width: 70px; text-align: center; font-weight: 700; padding: 8px 6px; }
  .v input::placeholder { color: var(--sub); font-weight: 600; }
  .fijo { width: 70px; text-align: center; font: 700 16px var(--texto); color: var(--ink); }
  .modos { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 10px 0; }
  .modos button { display: grid; gap: 4px; text-align: left; padding: 12px; border-radius: 14px; background: var(--card); border: 1.5px solid var(--line); color: var(--ink); cursor: pointer; font: inherit; }
  .modos button small { color: var(--sub); font-size: 12.5px; line-height: 1.35; font-weight: 400; }
  .modos button.on { border-color: var(--red); background: var(--hundido); box-shadow: inset 0 0 0 1px var(--red); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .rec-coste { display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; margin: -4px 0 8px 34px; font-size: 0.92em; }
  .rec-coste label { display: inline-flex; gap: 6px; align-items: center; }
  .rec-coste input[type='number'] { width: 7em; }
  .rec-coste small { flex-basis: 100%; opacity: 0.75; }
</style>
