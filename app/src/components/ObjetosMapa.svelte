<script>
  import { esGen2 } from '../lib/rom/familia2.js';
  // Objetos del suelo (visibles y ocultos) y tiendas de un hack de Cristal, Rojo Fuego o Esmeralda, con las ayudas de Nuzlocke y el aleatorio
  import { MAX_TIENDA } from '../lib/rom/objetos2.js';
  let { ix, ed, hack, parte = 'todo', irAzar = null } = $props(); // v1.80: el azar del suelo pasa a Aleatorio
  import Icono from './Icono.svelte';
  import Objeto from './Objeto.svelte'; // v1.48
  import ElegirObjeto from './ElegirObjeto.svelte'; // v1.48
  let pestana = $state('suelo');

  const suelo = $derived(ix.p.objetos_mapa ?? []);
  const tiendas = $derived(ix.p.tiendas ?? []);
  const objs = $derived(ix.p.objetos ?? []);
  const nom = $derived(new Map(objs.map(o => [o.id, o.nombre])));
  const idDe = $derived(new Map(objs.map(o => [o.nombre.toLowerCase(), o.id])));
  const baseSuelo = $derived(new Map((hack.base.objetos_mapa ?? []).map(x => [x.id, x])));
  const baseTiendas = $derived(new Map((hack.base.tiendas ?? []).map(x => [x.id, x])));
  const esB2 = $derived(ix.p.manifiesto?.juego_base === 'b2w2'); // v1.97
  const esBW = $derived(esB2 || ix.p.manifiesto?.juego_base === 'bw'); // v1.86
  const esHG = $derived(ix.p.manifiesto?.juego_base === 'hgss'), esPt = $derived(['pt', 'dp', 'hgss'].includes(ix.p.manifiesto?.juego_base)); // v1.54; v1.66: Diamante y Perla son iguales
  const esCristal = $derived(esGen2(ix.p.manifiesto?.juego_base));

  let busca = $state(''), soloCambios = $state(false), error = $state('');
  const lista = $derived.by(() => {
    const q = busca.trim().toLowerCase();
    return suelo.filter(x => (!soloCambios || baseSuelo.get(x.id)?.objeto !== x.objeto || baseSuelo.get(x.id)?.precio !== x.precio) && (!q || x.lugar.toLowerCase().includes(q) || (nom.get(x.objeto) ?? '').toLowerCase().includes(q)));
  });

  async function cambiarSuelo(x, texto) {
    error = '';
    const id = idDe.get(texto.trim().toLowerCase());
    if (!id) { error = `${x.lugar}: «${texto}» no es un objeto de este juego.`; return; }
    if (id !== x.objeto) await ed.guardar('objetos_mapa', { ...$state.snapshot(x), objeto: id });
  }
  async function cambiarPrecio(x, campo) { // v1.95
    const v = Math.round(Number(campo.value)); error = '';
    if (!(v >= 1 && v <= 65535)) { error = `${x.lugar}: el precio va de 1 a 65 535.`; campo.value = x.precio; return; }
    if (v !== x.precio) await ed.guardar('objetos_mapa', { ...$state.snapshot(x), precio: v });
  }
  async function quitarDeTienda(t, k) {
    if (t.objetos.length <= 1 && !(t.puede_vaciarse && t.id !== tiendas[0]?.id)) { error = `${t.nombre}: una tienda necesita al menos un objeto.`; return; }
    error = '';
    await ed.guardar('tiendas', { ...$state.snapshot(t), objetos: t.objetos.filter((_, i) => i !== k) });
  }
  let recien = ''; // v1.54: al añadir, el campo se cierra y avisa otra vez: no es que ya se vendiera
  async function anadirATienda(t, texto) {
    if (!texto.trim()) return;
    const id = idDe.get(texto.trim().toLowerCase());
    if (id && recien === `${t.id} ${id}`) return;
    error = '';
    if (!id) { error = `${t.nombre}: «${texto}» no es un objeto de este juego.`; return; }
    if (t.objetos.length >= (t.max ?? MAX_TIENDA)) { error = `${t.nombre}: como mucho ${t.max ?? MAX_TIENDA} objetos.`; return; }
    if (t.objetos.includes(id)) { error = `${t.nombre}: ya lo vende.`; return; }
    const comun = esPt && t.puede_vaciarse && tiendas.find(x => x.puede_vaciarse && x.objetos.includes(id)); // v1.54: los seis tramos son la misma tienda
    if (comun) { error = `«${nom.get(id)}» ya se vende ${comun.nombre.replace(/^Todas las ciudades, /, 'en todas las ciudades ')}. Quítalo de ahí antes de cambiarlo de tramo.`; return; }
    recien = `${t.id} ${id}`; setTimeout(() => (recien = ''), 1000);
    await ed.guardar('tiendas', { ...$state.snapshot(t), objetos: [...t.objetos, id] });
  }
</script>


{#if parte !== 'nuzlocke'}<p class="sub">{suelo.length} objetos en los mapas ({suelo.filter(x => x.oculto).length} ocultos) · {tiendas.length} tiendas</p>{/if}

{#if irAzar}<p class="nota">¿Objetos del suelo o tiendas al azar? Están en <button class="enlace" onclick={irAzar}>Aleatorio</button>, junto a lo demás.</p>{/if}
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
        <ElegirObjeto {ix} valor={x.objeto} cambia={v => cambiarSuelo(x, v)} etiqueta="Objeto en {x.lugar}" vacio="Elige un objeto" />
        {#if x.precio != null}<label class="precio">Precio (₽) <input type="number" min="1" max="65535" value={x.precio} onchange={e => cambiarPrecio(x, e.currentTarget)} />{#if b && b.precio !== x.precio} <small class="cambiado">antes {b.precio}</small>{/if}</label>{/if}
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
          {#each t.objetos as o, k}<span class="chip"><Objeto {ix} id={o} />{nom.get(o) ?? o}<button aria-label="Quitar {nom.get(o) ?? o} de {t.nombre}" onclick={() => quitarDeTienda(t, k)}>×</button></span>{/each}
        </div>
        {#if t.objetos.length < (t.max ?? MAX_TIENDA)}
          {#key t.objetos.length}<ElegirObjeto {ix} valor={null} cambia={v => anadirATienda(t, v)} etiqueta="Añadir objeto a {t.nombre}" vacio="Añadir objeto" lista={objs.filter(o => !t.objetos.includes(o.id))} />{/key}
        {/if}
      </li>
    {/each}
  </ul>
  <p class="nota">Como mucho {esBW ? 24 : MAX_TIENDA} objetos por tienda.{esBW ? ' El primer vendedor vende lo mismo en todas las ciudades y su lista cambia con tus medallas: aquí están las seis listas, cada una entera. Las MT salen siempre al final. El segundo tiene productos propios de cada sitio. Un objeto sin precio se vende gratis y una MT solo se puede comprar una vez.' + (esB2 ? ' No se cambian las máquinas de bebidas, las tiendas de la Galería Unión ni los premios que se pagan con PB.' : ' Lo que venden en Ciudad Negra según quién viva allí está en «Objetos del suelo». No se cambian las máquinas de bebidas, el mercadillo ni los premios del Metro Batalla.') : esPt ? ' El primer dependiente vende lo mismo en todas las ciudades y su lista crece con tus medallas (caben 12 objetos por tramo y 63 en total); el segundo tiene productos propios de cada ciudad. Las MT salen siempre al final de la lista. Un objeto sin precio se vende gratis. No se cambian ' + (esHG ? 'los sellos, las máquinas de bebidas, el Pokéathlon, los premios de los Casinos ni los del Frente Batalla.' : 'los sellos, los adornos del Subsuelo, las máquinas de bebidas ni los premios del Frente Batalla.') : esCristal ? ' Algunas tiendas cambian durante la historia (Ciudad Cerezo con y sin Pokédex, Pueblo Caoba con y sin el Team Rocket) y la 5.ª planta de Trigal según el día.' : ' Si una ciudad tiene varias tiendas (por ejemplo, las plantas del centro comercial), se numeran en el orden en que están en el juego.'}</p>
</div>
{/if}
{/if}

<style>
  button { padding: 8px 12px; min-height: 40px; border: 1px solid var(--line2); border-radius: 10px; background: var(--card); color: var(--ink); font: inherit; cursor: pointer; }
  button:disabled { opacity: .55; cursor: default; }
  .chk { display: flex; gap: 6px; align-items: center; font-size: 14px; }
  .filtros { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; margin: 8px 0; }
  input { padding: 7px; border: 1px solid var(--borde-ctl); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card); min-height: 40px; min-width: 0; }
  .filtros input[type=search] { flex: 1 1 200px; }
  .filas, .tiendas { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
  .filas li { display: grid; grid-template-columns: 1fr minmax(130px, 45%); gap: 8px; align-items: center; padding: 4px 0; border-bottom: 1px solid var(--line); }
  .lug { font-size: 14px; }
  .precio { grid-column: 1 / -1; justify-self: end; font-size: 13.5px; color: var(--sub); }
  .precio input { width: 96px; margin-left: 6px; }
  .lug small { color: var(--sub); margin-left: 6px; font-size: 13px; }
  .tiendas li { padding: 8px 0; border-bottom: 1px solid var(--line); display: grid; gap: 6px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { display: inline-flex; align-items: center; gap: 2px; padding: 2px 4px 2px 10px; border: 1px solid var(--line2); border-radius: 99px; font-size: 13.5px; background: var(--card); }
  .chip button { border: 0; background: none; min-height: 30px; padding: 0 8px; font-size: 16px; }
  .ok { font-size: 14px; color: var(--sub); }
  .cambiado { color: var(--warn); }
  .pestanas { display: flex; gap: 4px; padding: 4px; background: var(--hundido); border: 1px solid var(--line); border-radius: 14px; margin: 6px 0 12px; }
  .pestanas button { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 8px; border: 0; background: none; color: var(--sub); border-radius: 10px; min-height: 42px; font-weight: 600; }
  .pestanas button.activa { background: var(--card); color: var(--ink); box-shadow: var(--sombra); }
  .pestanas button.activa :global(.icono) { color: var(--red2); }
  .tiendas li { background: var(--card2); border: 1px solid var(--line) !important; border-radius: 14px; padding: 10px 12px !important; }
  .filas li .lug { line-height: 1.3; }
</style>
