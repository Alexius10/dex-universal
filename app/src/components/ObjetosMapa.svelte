<script>
  import { confirmar, avisar } from '../lib/dialogo.svelte.js';
  // Objetos del suelo (visibles y ocultos) y tiendas de un hack de Cristal, Rojo Fuego o Esmeralda, con las ayudas de Nuzlocke y el aleatorio
  import { azarSuelo, quitarRevivir, ballsPrimeraTienda, REVIVIR } from '../lib/objetosAzar.js';
  import { MAX_TIENDA } from '../lib/rom/objetos2.js';
  let { ix, ed, hack, parte = 'todo' } = $props();
  import Icono from './Icono.svelte';
  let pestana = $state('suelo');

  const uid = Math.random().toString(36).slice(2);
  const suelo = $derived(ix.p.objetos_mapa ?? []);
  const tiendas = $derived(ix.p.tiendas ?? []);
  const objs = $derived(ix.p.objetos ?? []);
  const nom = $derived(new Map(objs.map(o => [o.id, o.nombre])));
  const idDe = $derived(new Map(objs.map(o => [o.nombre.toLowerCase(), o.id])));
  const baseSuelo = $derived(new Map((hack.base.objetos_mapa ?? []).map(x => [x.id, x])));
  const baseTiendas = $derived(new Map((hack.base.tiendas ?? []).map(x => [x.id, x])));
  const nRevSuelo = $derived(suelo.filter(x => REVIVIR.has(x.objeto)).length);
  const nRevTienda = $derived(tiendas.filter(t => t.objetos.some(i => REVIVIR.has(i))).length);
  const ballsYa = $derived(!!tiendas[0]?.objetos.includes('poke-ball'));
  const esCristal = $derived(ix.p.manifiesto?.juego_base === 'cristal');
  const primera = $derived(tiendas[0]?.nombre ?? 'la primera tienda');

  let busca = $state(''), soloCambios = $state(false), sinRev = $state(true), error = $state(''), msg = $state(''), ocupado = $state(false);
  const lista = $derived.by(() => {
    const q = busca.trim().toLowerCase();
    return suelo.filter(x => (!soloCambios || baseSuelo.get(x.id)?.objeto !== x.objeto) && (!q || x.lugar.toLowerCase().includes(q) || (nom.get(x.objeto) ?? '').toLowerCase().includes(q)));
  });

  // Guarda solo las entradas que cambian respecto a lo que hay ahora
  async function guardar(seccion, nuevas, actuales) {
    const ahora = new Map(actuales.map(x => [x.id, JSON.stringify($state.snapshot(x))]));
    const cambiadas = nuevas.filter(x => ahora.get(x.id) !== JSON.stringify(x));
    if (cambiadas.length) await ed.guardarVarios(seccion, cambiadas);
    return cambiadas.length;
  }
  async function hacer(f) {
    error = ''; msg = ''; ocupado = true;
    try { msg = await f(); } catch (e) { error = e.message; }
    ocupado = false;
  }
  const quitarRev = () => hacer(async () => {
    const enSuelo = nRevSuelo, enTiendas = nRevTienda;
    const r = quitarRevivir(ix.p, $state.snapshot(suelo), $state.snapshot(tiendas));
    await guardar('objetos_mapa', r.suelo, suelo); await guardar('tiendas', r.tiendas, tiendas);
    return `Quitados: ${enSuelo} del suelo (cambiados por otros de valor parecido) y de ${enTiendas} tiendas.`;
  });
  const balls = () => hacer(async () => { await guardar('tiendas', ballsPrimeraTienda($state.snapshot(tiendas), MAX_TIENDA), tiendas); return `La tienda de ${primera} vende Poké Balls desde el principio.`; });
  const azar = () => hacer(async () => {
    const tocados = suelo.filter(x => baseSuelo.get(x.id)?.objeto !== x.objeto).length;
    if (tocados && !await confirmar({ titulo: '¿Sustituir los objetos del suelo cambiados?', texto: `Has cambiado ${tocados} objetos del suelo. El aleatorio parte de los originales y los sustituye.`, si: 'Sustituir' })) return '';
    const n = await guardar('objetos_mapa', azarSuelo(ix.p, [...baseSuelo.values()], { sinRevivir: sinRev, actual: $state.snapshot(suelo) }), suelo);
    return `Cambiados ${n} objetos del suelo. Las MT, MO y objetos clave no se tocan.`;
  });

  async function cambiarSuelo(x, texto) {
    error = '';
    const id = idDe.get(texto.trim().toLowerCase());
    if (!id) { error = `${x.lugar}: «${texto}» no es un objeto de este juego.`; return; }
    if (id !== x.objeto) await ed.guardar('objetos_mapa', { ...$state.snapshot(x), objeto: id });
  }
  async function quitarDeTienda(t, k) {
    if (t.objetos.length <= 1) { error = `${t.nombre}: una tienda necesita al menos un objeto.`; return; }
    error = '';
    await ed.guardar('tiendas', { ...$state.snapshot(t), objetos: t.objetos.filter((_, i) => i !== k) });
  }
  async function anadirATienda(t, input) {
    error = '';
    const id = idDe.get(input.value.trim().toLowerCase());
    if (!id) { error = `${t.nombre}: «${input.value}» no es un objeto de este juego.`; return; }
    if (t.objetos.length >= MAX_TIENDA) { error = `${t.nombre}: como mucho ${MAX_TIENDA} objetos.`; return; }
    if (t.objetos.includes(id)) { error = `${t.nombre}: ya lo vende.`; return; }
    await ed.guardar('tiendas', { ...$state.snapshot(t), objetos: [...t.objetos, id] });
    input.value = '';
  }
</script>


{#if parte !== 'nuzlocke'}<p class="sub">{suelo.length} objetos en los mapas ({suelo.filter(x => x.oculto).length} ocultos) · {tiendas.length} tiendas</p>{/if}
<datalist id="objm-{uid}">{#each objs as o}<option value={o.nombre}></option>{/each}</datalist>

{#if parte !== 'objetos'}
<details class="caja" class:solo={parte === 'nuzlocke'} open={parte === 'nuzlocke'}>
  <summary>Ayudas para Nuzlocke y aleatorio</summary>
  <div class="ayuda">
    <p><b>Quitar Revivir y Revivir Máx.</b> <small>Hay {nRevSuelo} en el suelo y {nRevTienda} tiendas los venden. Los del suelo se cambian por otro objeto de valor parecido.</small></p>
    <button disabled={ocupado || (!nRevSuelo && !nRevTienda)} onclick={quitarRev}>Quitar</button>
  </div>
  <div class="ayuda">
    <p><b>Poké Balls desde el principio</b> <small>{esCristal ? 'La tienda de Ciudad Cerezo las vende antes de tener la Pokédex.' : `La tienda de ${primera} las vende desde que abre.`}</small></p>
    <button disabled={ocupado || ballsYa} onclick={balls}>{ballsYa ? 'Hecho' : 'Activar'}</button>
  </div>
  <div class="ayuda">
    <p><b>Objetos del suelo al azar</b> <small>Cada uno por otro de precio parecido (entre la mitad y el doble). Se hace sobre los originales; las MT, MO y objetos clave no cambian.</small></p>
    <label class="chk"><input type="checkbox" bind:checked={sinRev} /> Sin Revivir</label>
    <button disabled={ocupado} onclick={azar}>Hacer aleatorios</button>
  </div>
  {#if msg}<p class="ok">{msg}</p>{/if}
</details>
{/if}
{#if error}<p class="error">{error}</p>{/if}
{#if parte !== 'nuzlocke'}

<div class="pestanas" role="tablist" aria-label="Objetos y tiendas">
  <button role="tab" aria-selected={pestana === 'suelo'} class:activa={pestana === 'suelo'} onclick={() => (pestana = 'suelo')}><Icono n="objetos" tam={18} />Objetos del suelo</button>
  <button role="tab" aria-selected={pestana === 'tiendas'} class:activa={pestana === 'tiendas'} onclick={() => (pestana = 'tiendas')}><Icono n="tienda" tam={18} />Tiendas</button>
</div>
{#if pestana === 'suelo'}
<div class="panel" role="tabpanel">
  <div class="filtros">
    <input type="search" placeholder="Buscar lugar u objeto" bind:value={busca} aria-label="Buscar objeto del suelo" />
    <label class="chk"><input type="checkbox" bind:checked={soloCambios} /> Solo con cambios</label>
  </div>
  <ul class="filas">
    {#each lista.slice(0, 150) as x (x.id)}
      {@const b = baseSuelo.get(x.id)}
      <li>
        <span class="lug">{x.lugar}{#if x.oculto} <small>oculto</small>{/if}{#if b && b.objeto !== x.objeto} <small class="cambiado">antes {nom.get(b.objeto) ?? b.objeto}</small>{/if}</span>
        <span class="campo-obj"><Icono n="objetos" tam={16} /><input list="objm-{uid}" value={nom.get(x.objeto) ?? x.objeto} aria-label="Objeto en {x.lugar}" onchange={e => cambiarSuelo(x, e.currentTarget.value)} /></span>
      </li>
    {:else}<li class="sub">Ninguno.</li>{/each}
  </ul>
  {#if lista.length > 150}<p class="nota">Se muestran 150 de {lista.length}; usa el buscador.</p>{/if}
  <p class="nota">Los objetos ocultos se encuentran pulsando A en su sitio o con el Detector. La cantidad de cada objeto no cambia.</p>
</div>
{:else}
<div class="panel" role="tabpanel">
  <ul class="tiendas">
    {#each tiendas as t (t.id)}
      {@const b = baseTiendas.get(t.id)}
      <li>
        <b>{t.nombre}</b>{#if b && JSON.stringify(b.objetos) !== JSON.stringify(t.objetos)} <small class="cambiado">con cambios</small>{/if}
        <div class="chips">
          {#each t.objetos as o, k}<span class="chip">{nom.get(o) ?? o}<button aria-label="Quitar {nom.get(o) ?? o} de {t.nombre}" onclick={() => quitarDeTienda(t, k)}>×</button></span>{/each}
        </div>
        {#if t.objetos.length < MAX_TIENDA}
          <form class="anadir" onsubmit={e => { e.preventDefault(); anadirATienda(t, e.currentTarget.elements.obj); }}>
            <input name="obj" list="objm-{uid}" placeholder="Añadir objeto" aria-label="Añadir objeto a {t.nombre}" /><button>Añadir</button>
          </form>
        {/if}
      </li>
    {/each}
  </ul>
  <p class="nota">Como mucho {MAX_TIENDA} objetos por tienda.{esCristal ? ' Algunas tiendas cambian durante la historia (Ciudad Cerezo con y sin Pokédex, Pueblo Caoba con y sin el Team Rocket) y la 5.ª planta de Trigal según el día.' : ' Si una ciudad tiene varias tiendas (por ejemplo, las plantas del centro comercial), se numeran en el orden en que están en el juego.'}</p>
</div>
{/if}
{/if}

<style>
  .caja { margin: 8px 0; border: 1px solid var(--line2); border-radius: 12px; padding: 10px 12px; background: var(--card2); }
  summary { cursor: pointer; font-weight: 600; min-height: 40px; display: flex; align-items: center; gap: 10px; }
  summary :global(.icono) { color: var(--red2); }
  .caja.solo { border: 0; background: none; padding: 0; margin: 0; }
  .caja.solo > summary { display: none; }
  .ayuda { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid var(--line); }
  .ayuda p { margin: 0; flex: 1 1 220px; font-size: 14.5px; }
  .ayuda small { display: block; color: var(--sub); }
  button { padding: 8px 12px; min-height: 40px; border: 1px solid var(--line2); border-radius: 10px; background: var(--card); color: var(--ink); font: inherit; cursor: pointer; }
  button:disabled { opacity: .55; cursor: default; }
  .chk { display: flex; gap: 6px; align-items: center; font-size: 14px; }
  .filtros { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; margin: 8px 0; }
  input { padding: 7px; border: 1px solid var(--borde-ctl); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card); min-height: 40px; min-width: 0; }
  .filtros input[type=search] { flex: 1 1 200px; }
  .filas, .tiendas { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
  .filas li { display: grid; grid-template-columns: 1fr minmax(130px, 45%); gap: 8px; align-items: center; padding: 4px 0; border-bottom: 1px solid var(--line); }
  .lug { font-size: 14px; }
  .lug small { color: var(--sub); margin-left: 6px; font-size: 13px; }
  .tiendas li { padding: 8px 0; border-bottom: 1px solid var(--line); display: grid; gap: 6px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { display: inline-flex; align-items: center; gap: 2px; padding: 2px 4px 2px 10px; border: 1px solid var(--line2); border-radius: 99px; font-size: 13.5px; background: var(--card); }
  .chip button { border: 0; background: none; min-height: 30px; padding: 0 8px; font-size: 16px; }
  .anadir { display: flex; gap: 6px; }
  .anadir input { flex: 1; }
  .ok { font-size: 14px; color: var(--sub); }
  .cambiado { color: var(--warn); }
  .pestanas { display: flex; gap: 4px; padding: 4px; background: var(--hundido); border: 1px solid var(--line); border-radius: 14px; margin: 6px 0 12px; }
  .pestanas button { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 8px; border: 0; background: none; color: var(--sub); border-radius: 10px; min-height: 42px; font-weight: 600; }
  .pestanas button.activa { background: var(--card); color: var(--ink); box-shadow: var(--sombra); }
  .pestanas button.activa :global(.icono) { color: var(--red2); }
  .campo-obj { display: flex; align-items: center; gap: 6px; border: 1px solid var(--borde-ctl); border-radius: 10px; background: var(--card); padding: 0 8px; color: var(--sub); min-width: 0; }
  .campo-obj input, .campo-obj input:focus { border: 0; box-shadow: none; padding: 0; background: none; flex: 1; min-height: 40px; }
  .tiendas li { background: var(--card2); border: 1px solid var(--line) !important; border-radius: 14px; padding: 10px 12px !important; }
  .filas li .lug { line-height: 1.3; }
</style>
