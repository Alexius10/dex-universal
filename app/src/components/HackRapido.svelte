<script>
  import { GRUPOS_LEG, LEGENDARIOS } from '../lib/dificultad.js'; // v2.02
  import { esGen2 } from '../lib/rom/familia2.js';
  import { avisar } from '../lib/dialogo.svelte.js';
  // Hack rápido (v0.62): elegir en una pantalla y aplicar todo de una vez. Rellena la receta del hack entera (v0.83).
  import { cargarResuelto } from '../lib/datos.js';
  import { cargarFuentes } from '../lib/actualizar.js';
  import { calcularHackRapido, recetaDeRapido } from '../lib/hackRapido.js';
  import { PERFILES } from '../lib/dificultad.js';
  import { MEJORAS_PT, MEJORAS_HG, MEJORAS_BW, MEJORAS_B2, CON_IVEV } from '../lib/mejoras.js'; // v1.59
  import { propios, propioDe, describir, guardarPropio } from '../lib/perfilesPropios.svelte.js';
  import Variocolor from './Variocolor.svelte'; // v2.03
  import { crearCodigo, leerCodigo, claveJuego } from '../lib/codigoRapido.js';
  let { ix, ed, hack, importados, irA } = $props();

  const es2 = esGen2(hack.base.manifiesto.juego_base), esFRLG = ['frlg', 'e', 'rs'].includes(hack.base.manifiesto.juego_base), esE = ['e', 'rs'].includes(hack.base.manifiesto.juego_base), esRS = hack.base.manifiesto.juego_base === 'rs', esDP = hack.base.manifiesto.juego_base === 'dp', esHG = hack.base.manifiesto.juego_base === 'hgss', esB2 = hack.base.manifiesto.juego_base === 'b2w2', esBW = esB2 || hack.base.manifiesto.juego_base === 'bw', esPt = esDP || esHG || hack.base.manifiesto.juego_base === 'pt'; // v1.33: Esmeralda con las mejoras de Rojo Fuego
  let o = $state({ variocolor: null, regMov: true, regEsp: true, salv: false, variedad: false, ent: false, libre: false, reg: false, movs: false, hab: false, habFijas: false, habCada: true, suelo: false, sueloLibre: false, tiendas: false, tiendasLibre: false, tiendasTodo: false, mts: false, mtsLibre: false, legMen: false, legMay: false, legSin: false, evo: true, perfil: 'dificil', semilla: Math.floor(Math.random() * 1e6), mejoras: Object.fromEntries(['limite', 'caramelo', 'repelente', 'correr', 'mt', 'texto', 'obediencia', 'botiquin', 'mo', 'recordador', 'tickets', 'dobles', 'evonac', 'vida', 'miel', 'feebas', 'ivev', 'sinTriples', 'sinDobles', 'reto', 'claves'].map(k => [k, k === 'sinDobles' || k === 'reto' ? false : esB2 ? MEJORAS_B2.includes(k) : esBW ? MEJORAS_BW.includes(k) : k === 'sinTriples' || k === 'claves' ? false : esHG ? MEJORAS_HG.includes(k) : esPt ? MEJORAS_PT.includes(k) : k === 'evonac' ? esFRLG && !esE : k === 'ivev' ? CON_IVEV.includes(hack.base.manifiesto.juego_base) : ['vida', 'miel', 'feebas'].includes(k) ? false : ['tickets', 'dobles'].includes(k) ? esFRLG : es2 || esFRLG])) });
  let ocupado = $state(false), error = $state(''), hecho = $state(null);
  // v0.77: código del Hack rápido. Un perfil propio que llega en un código se usa sin guardarlo (se puede guardar)
  let propioCodigo = $state(null), textoCodigo = $state(''), errCodigo = $state(''), codigo = $state(hack.hijo.fragua?.codigoRapido ?? ''), copiado = $state(false);
  const perfilDe = k => (k === 'propio:codigo' ? propioCodigo : propioDe(k));
  function usarCodigo() {
    errCodigo = '';
    try {
      const r = leerCodigo(textoCodigo);
      if (r.juego !== claveJuego(hack.base.manifiesto)) throw new Error(r.juego === 'vh' || claveJuego(hack.base.manifiesto) === 'vh' ? 'Este código es de otro juego (Rojo Fuego y Verde Hoja tienen códigos distintos porque sus Pokémon salvajes no son los mismos).' : 'Este código es de otro juego.');
      const mejoras = es2 || esFRLG || esPt || esBW ? { ...o.mejoras, ...r.o.mejoras } : { ...o.mejoras };
      Object.assign(o, r.o, { mejoras }); if (!r.o.hab) o.habCada = true;
      if (r.propio) { propioCodigo = r.propio; o.perfil = 'propio:codigo'; }
      textoCodigo = '';
      avisar('Opciones del código cargadas. Revísalas y pulsa «Aplicar todo»');
    } catch (e) { errCodigo = e.message; }
  }
  function guardarDelCodigo() {
    try { const id = guardarPropio(propioCodigo.nombre, propioCodigo.cfg); o.perfil = `propio:${id}`; propioCodigo = null; avisar('Perfil guardado'); }
    catch (e) { error = e.message; }
  }
  async function copiar() { try { await navigator.clipboard.writeText(codigo); copiado = true; setTimeout(() => (copiado = false), 2000); } catch { copiado = false; } }
  const CAMPO_LEG = { men: 'legMen', may: 'legMay', sin: 'legSin' }, conLeg = (hack.base.especies ?? []).some(e => LEGENDARIOS.has(e.numero));
  const ejemplosLeg = k => { const l = (hack.base.especies ?? []).filter(e => !e.forma_de && GRUPOS_LEG[k].ids.has(e.numero)).map(e => e.nombre); return l.length > 6 ? `${l.slice(0, 6).join(', ')}…` : l.join(', '); };
  const hay = s => (hack.base[s] ?? []).length > 0;

  async function aplicar() {
    error = ''; hecho = null;
    const sem = Number(o.semilla);
    if (!Number.isInteger(sem) || sem < 0 || sem > 4294967295) { error = 'La semilla debe ser un número entero entre 0 y 4294967295.'; return; }
    ocupado = true;
    try {
      const fuentes = o.regMov || o.regEsp ? await cargarFuentes(id => cargarResuelto(id, importados)) : null;
      const pr = perfilDe(o.perfil);
      if (o.perfil.startsWith('propio:') && !pr) { error = 'Ese perfil ya no existe.'; ocupado = false; return; }
      const r = calcularHackRapido($state.snapshot(ix.p), hack.base, fuentes, { ...$state.snapshot(o), semilla: sem, perfilCfg: pr ? $state.snapshot(pr) : null });
      let cod = '';
      try { cod = crearCodigo(claveJuego(hack.base.manifiesto), { ...$state.snapshot(o), semilla: sem }, pr ? $state.snapshot(pr) : null); } catch {}
      // v0.83: el Hack rápido rellena la receta entera; las mejoras del juego (reglas y sus objetos) van aparte
      const receta = recetaDeRapido({ ...$state.snapshot(o), semilla: sem, perfilCfg: pr ? $state.snapshot(pr) : null });
      const datos = Object.fromEntries(['objetos_mapa', 'tiendas', 'objetos'].filter(s => r.porSeccion[s]).map(s => [s, r.porSeccion[s]]));
      if (o.suelo && datos.objetos_mapa) { const b = new Map(hack.base.objetos_mapa.map(x => [x.id, x.objeto])); datos.objetos_mapa = datos.objetos_mapa.filter(x => b.get(x.id) === 'repel' && x.objeto === 'super-repel'); } // v1.80: lo demás lo pone la receta
      if (o.tiendas) delete datos.tiendas; // v2.02: las pone la receta, ya sin Repelente
      await ed.copia('Antes del hack rápido');
      await ed.fijarReceta(receta, { reglas: { ...r.reglas, jefes_cristal: null }, datos, fragua: { dificultad: null, difCfg: null, codigoRapido: cod || null } });
      codigo = cod;
      hecho = r.resumen;
      avisar('Hack rápido aplicado', { deshacer: () => ed.deshacer() });
    } catch (e) { error = e.message; }
    ocupado = false;
  }
</script>

<p class="sub">Elige y aplica todo de una vez. Después puedes retocar cualquier cosa en su sección o deshacerlo con un solo Deshacer.</p>

<details class="hr-codigo">
    <summary>¿Tienes un código de Hack rápido?</summary>
    <div class="cod-fila">
      <label class="sr" for="hr-cod">Código</label>
      <input id="hr-cod" type="text" bind:value={textoCodigo} placeholder="FR1-C-…" autocomplete="off" spellcheck="false" />
      <button class="sec" disabled={!textoCodigo.trim()} onclick={usarCodigo}>Usar código</button>
    </div>
    {#if errCodigo}<p class="error">{errCodigo}</p>{/if}
    <p class="nota">Rellena las opciones de abajo como las tenía quien te lo pasó. Con la misma ROM base y la misma versión de Fragua sale el mismo hack.</p>
  </details>

<fieldset class="hr-paso">
  <legend>1. Regulación actual</legend>
  <label class="chk ex"><input type="checkbox" bind:checked={o.regMov} /><span>Movimientos<small class="exp">Potencia, precisión, PP y tipo de cada movimiento como en los juegos más recientes. Ej.: Lanzallamas pasa de 95 a 90 de potencia.</small></span></label>
  <label class="chk ex"><input type="checkbox" bind:checked={o.regEsp} /><span>Pokémon<small class="exp">Estadísticas, tipos, movimientos que aprenden y MT como en los juegos más recientes. Ej.: Butterfree tiene más Ataque Especial.</small></span></label>
</fieldset>

<fieldset class="hr-paso">
  <legend>2. Aleatorio</legend>
  {#if hay('zonas')}<label class="chk ex"><input type="checkbox" bind:checked={o.salv} /><span>Pokémon salvajes<small class="exp">Dentro de cada zona, un Pokémon cambia siempre por el mismo. Ej.: en una ruta todos los Pidgey son Zubat.</small></span></label>{#if o.salv}<label class="chk ex sub-chk"><input type="checkbox" bind:checked={o.variedad} /><span>Más variedad entre rutas<small class="exp">Un Pokémon no se repite en otra ruta mientras queden candidatos de fuerza parecida. Ej.: si Whismur sale en la primera ruta, en las siguientes salen otros. Con esto marcado, la misma semilla da otros salvajes.</small></span></label>{/if}{/if}
  {#if hay('entrenadores')}<label class="chk ex"><input type="checkbox" bind:checked={o.ent} /><span>Entrenadores<small class="exp">Otros Pokémon de fuerza parecida, sin repetir ninguno en el mismo equipo. Para los jefes:</small></span></label>
    {#if o.ent}<div class="modo-ent" role="radiogroup" aria-label="Cómo cambian los jefes">
      <label class="chk ex"><input type="radio" name="hr-modo-ent" checked={!o.libre} onchange={() => (o.libre = false)} /><span>Jefes con su tipo<small class="exp">Ej.: el líder de tipo Volador sigue llevando Voladores.</small></span></label>
      <label class="chk ex"><input type="radio" name="hr-modo-ent" checked={o.libre} onchange={() => (o.libre = true)} /><span>Jefes también al azar<small class="exp">Ej.: el líder de tipo Volador puede no llevar ninguno.</small></span></label>
    </div>{/if}
  {/if}
  {#if hay('regalos')}<label class="chk ex"><input type="checkbox" bind:checked={o.reg} /><span>Iniciales y regalos<small class="exp">Los iniciales y los Pokémon que te regalan cambian por otros de fuerza parecida.</small></span></label>{/if}
  {#if hay('objetos_mapa')}<label class="chk ex"><input type="checkbox" bind:checked={o.suelo} /><span>Objetos del suelo<small class="exp">Los objetos que recoges por los mapas, también los ocultos, cambian por otros. Las MT se reparten entre los sitios donde había una MT, así que no se pierde ninguna. No cambian las MO ni los objetos clave.</small></span></label>
      {#if o.suelo}<div class="modo-ent" role="radiogroup" aria-label="Cómo cambian los objetos del suelo">
        <label class="chk ex"><input type="radio" name="hr-modo-suelo" checked={!o.sueloLibre} onchange={() => (o.sueloLibre = false)} /><span>De valor parecido<small class="exp">Cada objeto por otro que cuesta entre la mitad y el doble. Ej.: una Superpoción por un Superrepel.</small></span></label>
        <label class="chk ex"><input type="radio" name="hr-modo-suelo" checked={o.sueloLibre} onchange={() => (o.sueloLibre = true)} /><span>Cualquiera<small class="exp">Para bien y para mal. Ej.: en la primera ruta puede haber un Caramelo Raro y en la última cueva, una Poción.</small></span></label>
      </div>{/if}
    {/if}
  {#if hay('tiendas')}<label class="chk ex"><input type="checkbox" bind:checked={o.tiendas} /><span>Tiendas<small class="exp">Lo que venden cambia por otros objetos. Las MT, las bayas y las cartas se quedan.</small></span></label>
    {#if o.tiendas}<div class="modo-ent" role="radiogroup" aria-label="Cómo cambian las tiendas">
      <label class="chk ex"><input type="radio" name="hr-modo-tie" checked={!o.tiendasLibre} onchange={() => (o.tiendasLibre = false)} /><span>De valor parecido<small class="exp">Cada objeto por otro que cuesta entre la mitad y el doble.</small></span></label>
      <label class="chk ex"><input type="radio" name="hr-modo-tie" checked={o.tiendasLibre} onchange={() => (o.tiendasLibre = true)} /><span>Cualquiera<small class="exp">Para bien y para mal.</small></span></label>
      <label class="chk ex"><input type="checkbox" checked={!o.tiendasTodo} onchange={e => (o.tiendasTodo = !e.currentTarget.checked)} /><span>Conservar lo básico<small class="exp">Poké Balls, pociones y piedras evolutivas siguen donde estaban.</small></span></label>
    </div>{/if}{/if}
  {#if hay('maquinas')}<label class="chk ex"><input type="checkbox" bind:checked={o.mts} /><span>Qué enseña cada MT<small class="exp">Cada MT enseña otro movimiento: una de ataque, otro ataque; una de estado, otro de estado. Las MO no cambian.</small></span></label>{#if o.mts}<label class="chk ex sub-chk"><input type="checkbox" bind:checked={o.mtsLibre} /><span>Cualquier movimiento<small class="exp">Mezcla ataque y estado, y entran también los fulminantes y los raros.</small></span></label>{/if}{/if}
  {#if (hack.base.habilidades ?? []).length}<label class="chk ex"><input type="checkbox" bind:checked={o.hab} /><span>Habilidades<small class="exp">Cada Pokémon recibe habilidades nuevas al azar. Al evolucionar:</small></span></label>{#if o.hab}<div class="modo-ent" role="radiogroup" aria-label="Qué pasa con la habilidad al evolucionar">
        <label class="chk ex"><input type="radio" name="hr-modo-hab" checked={o.habCada} onchange={() => (o.habCada = true)} /><span>Cambia al evolucionar<small class="exp">Cada Pokémon tiene las suyas. Ej.: Charmander con Levitación, Charmeleon con Intimidación y Charizard con otra.</small></span></label>
        <label class="chk ex"><input type="radio" name="hr-modo-hab" checked={!o.habCada} onchange={() => (o.habCada = false)} /><span>Se conserva al evolucionar<small class="exp">Toda la familia tiene las mismas. Ej.: Charmander, Charmeleon y Charizard con Levitación.</small></span></label>
      </div><label class="chk ex sub-chk"><input type="checkbox" bind:checked={o.habFijas} /><span>Respetar Superguarda y Pereza<small class="exp">Shedinja y Slaking conservan la suya y no se reparten a otros. Sin marcar, todo es al azar: un Slaking sin Pereza es muy fuerte y un Shedinja sin Superguarda cae de un golpe.</small></span></label>{/if}{/if}
  {#if conLeg && (o.salv || o.ent || o.reg)}<fieldset class="leg-grupos"><legend>Legendarios</legend>
      <p class="nota">Cuáles pueden salir en lo que has marcado arriba. Sin marcar ninguno, no sale ninguno.</p>
      {#each Object.entries(GRUPOS_LEG) as [k, g] (k)}{@const ej = ejemplosLeg(k)}{#if ej}<label class="chk ex"><input type="checkbox" bind:checked={o[CAMPO_LEG[k]]} /><span>{g.nombre}<small class="exp">{ej}</small></span></label>{/if}{/each}
      <p class="nota">Salen en lugar de Pokémon de fuerza parecida, así que casi siempre tarde en la partida.</p></fieldset>{/if}
  <label class="chk ex"><input type="checkbox" bind:checked={o.movs} /><span>Movimientos que aprenden<small class="exp">Al subir de nivel aprenden otros movimientos: físicos si atacan más con Ataque, especiales si atacan más con Ataque Especial.</small></span></label>
</fieldset>

<fieldset class="hr-paso">
  <legend>3. Evoluciones</legend>
  <label class="chk ex"><input type="checkbox" bind:checked={o.evo} /><span>Evolución sin intercambio<small class="exp">Los que evolucionan al intercambiarlos lo hacen subiendo de nivel o con una piedra. Ej.: Kadabra a nivel 37. Se puede cambiar después en Evoluciones.</small></span></label>
</fieldset>

<fieldset class="hr-paso">
  <legend>4. Dificultad</legend>
  <div class="perfiles" role="radiogroup" aria-label="Perfil de dificultad">
    {#each Object.entries(PERFILES) as [k, pf] (k)}
      <button role="radio" aria-checked={o.perfil === k} class:on={o.perfil === k} onclick={() => (o.perfil = k)}>{pf.nombre}</button>
    {/each}
    {#if propioCodigo}<button role="radio" class="propio" aria-checked={o.perfil === 'propio:codigo'} class:on={o.perfil === 'propio:codigo'} onclick={() => (o.perfil = 'propio:codigo')} title="Perfil que venía en el código">{propioCodigo.nombre}</button>{/if}
    {#each propios.lista as pr (pr.id)}
      <button role="radio" class="propio" aria-checked={o.perfil === `propio:${pr.id}`} class:on={o.perfil === `propio:${pr.id}`} onclick={() => (o.perfil = `propio:${pr.id}`)} title="Perfil guardado por ti">{pr.nombre}</button>
    {/each}
  </div>
  {#if o.perfil === 'propio:codigo' && propioCodigo}<p class="nota">Perfil del código: {describir(propioCodigo.cfg)}. <button class="link" onclick={guardarDelCodigo}>Guardarlo en mis perfiles</button></p>{:else}
  <p class="nota">{propioDe(o.perfil) ? `Tu perfil: ${describir(propioDe(o.perfil).cfg)}.` : o.perfil === 'normal' ? 'Mismos niveles que el juego original; solo se quitan los Pokémon repetidos de cada equipo.' : o.perfil === 'dificil' ? `Niveles un 15 % más altos. Los jefes llevan más Pokémon cuanto más avanzas (4, 5 y 6) y mejores ataques y objetos, piensan mejor y usan más pociones.` : `Niveles un 30 % más altos. Los jefes llevan 6 Pokémon y mejores ataques y objetos de combate, piensan mejor y usan más pociones.`} Los detalles se cambian luego en Dificultad.</p>{/if}
</fieldset>

{#if es2}
  <fieldset class="hr-paso">
    <legend>5. Mejoras del juego</legend>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.limite} /><span>Límite de nivel<small class="exp">Tus Pokémon no pasan del nivel del próximo jefe hasta que le ganes.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.caramelo} /><span>Caramelo Raro infinito<small class="exp">Uno en la mochila desde el principio que no se gasta.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.repelente} /><span>Repelente infinito<small class="exp">Se activa y se quita a voluntad: no salen salvajes de menos nivel que tu primer Pokémon.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.correr} /><span>Correr con B<small class="exp">Manteniendo B se anda a la velocidad de la bici.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.mt} /><span>MT reutilizables<small class="exp">Enseñar una MT no la gasta.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.texto} /><span>Texto rápido por defecto<small class="exp">Las partidas nuevas empiezan con el texto en Rápido.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.obediencia} /><span>Obediencia total<small class="exp">Los Pokémon intercambiados te obedecen aunque te falten medallas.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.botiquin} /><span>Centro Pokémon portátil<small class="exp">Un objeto que cura a todo el equipo fuera de combate, sin gastarse.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.recordador} /><span>Recordador de movimientos<small class="exp">Un objeto para volver a enseñar movimientos que ya podría saber por nivel. Gratis.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.mo} /><span>MO sin enseñarlas<small class="exp">Corte, Surf, Fuerza… se usan si algún Pokémon del equipo puede aprenderlas, aunque no las sepa. Vuelo y Destello, no.</small></span></label>
    <Variocolor corto valor={o.variocolor} juego={hack.base.manifiesto.juego_base} cambiar={v => (o.variocolor = v)} />
  </fieldset>
{:else if esFRLG}
  <fieldset class="hr-paso">
    <legend>5. Mejoras del juego</legend>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.limite} /><span>Límite de nivel<small class="exp">Tus Pokémon no pasan del nivel del próximo combate importante hasta que lo ganes.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.caramelo} /><span>Caramelo Raro infinito<small class="exp">Uno en la mochila desde el principio que no se gasta.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.repelente} /><span>Repelente infinito<small class="exp">Objeto clave que se activa y se quita a voluntad.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.botiquin} /><span>Botiquín<small class="exp">Un objeto que cura a todo el equipo fuera de combate, sin gastarse.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.recordador} /><span>Recordador de movimientos<small class="exp">Un objeto para recordar movimientos olvidados, gratis y en cualquier sitio.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.tickets} /><span>{esRS ? 'Ticket Eón' : 'Tickets de evento'}<small class="exp">{esRS ? 'Ticket Eón' : esE ? 'Ticket Eón, Misti-ticket, Ori-ticket y Mapa Viejo' : 'Misti-ticket y Ori-ticket'} en la mochila desde el principio.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.mo} /><span>MO sin enseñarlas<small class="exp">Corte, Surf, Fuerza, Golpe Roca{esE ? ', Cascada y Buceo' : ' y Cascada'} con solo tener la MO. Vuelo y Destello, no.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.correr} /><span>Correr en interiores<small class="exp">Con las Deportivas también se corre dentro de edificios y cuevas.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.mt} /><span>MT reutilizables<small class="exp">Enseñar una MT no la gasta.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.texto} /><span>Texto rápido por defecto<small class="exp">Las partidas nuevas empiezan con el texto en Rápido.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.obediencia} /><span>Obediencia total<small class="exp">Los Pokémon intercambiados te obedecen aunque te falten medallas.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.dobles} /><span>Combates dobles solo con 2 Pokémon<small class="exp">Con un solo Pokémon que pueda luchar, el combate doble pasa a individual.</small></span></label>
    {#if CON_IVEV.includes(hack.base.manifiesto.juego_base)}
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.ivev} /><span>Naturaleza, IV y EV a la vista<small class="exp">En los datos del Pokémon: en rojo lo que sube su naturaleza, en azul lo que baja, y con A sus IV y sus EV.</small></span></label>
    {/if}
    {#if !esE}
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.evonac} /><span>Evolucionar sin la Pokédex Nacional<small class="exp">Los Pokémon de Johto y Hoenn evolucionan cuando les toca, sin esperar a pasarte la Liga.</small></span></label>
    {/if}
    <Variocolor corto valor={o.variocolor} juego={hack.base.manifiesto.juego_base} cambiar={v => (o.variocolor = v)} />
  </fieldset>
{:else if esPt}
  <fieldset class="hr-paso">
    <legend>5. Mejoras del juego</legend>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.limite} /><span>Límite de nivel<small class="exp">Tus Pokémon no pasan del nivel del próximo combate importante hasta que lo ganes.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.caramelo} /><span>Caramelo Raro infinito<small class="exp">Uno en la mochila desde el principio que no se gasta.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.repelente} /><span>Repelente infinito<small class="exp">Objeto clave que se activa y se quita a voluntad.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.botiquin} /><span>Botiquín<small class="exp">Un objeto que cura a todo el equipo fuera de combate, sin gastarse.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.recordador} /><span>Recordador de movimientos<small class="exp">Un objeto para recordar movimientos olvidados, gratis y en cualquier sitio.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.tickets} /><span>Objetos de evento<small class="exp">{esHG ? 'Misticristal en la mochila (Latios en HeartGold, Latias en SoulSilver), y Rayquaza y las escenas de Celebi, Arceus, Pichu y Shaymin sin intercambios ni repartos.' : esDP ? 'Carné Socio, Carta Pr Oak y Flauta Azur en la mochila (Darkrai, Shaymin y Arceus).' : 'Carné Socio, Carta Pr Oak, Flauta Azur y Ll. Secreta en la mochila (Darkrai, Shaymin, Arceus y las formas de Rotom).'}</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.mo} /><span>MO sin enseñarlas<small class="exp">{esHG ? 'Corte, Surf, Fuerza, Golpe Roca, Torbellino, Cascada y Treparrocas con solo tener la MO. Vuelo, no.' : 'Corte, Surf, Fuerza, Golpe Roca, Cascada y Treparrocas con solo tener la MO. Vuelo y Despejar, no.'}</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.mt} /><span>MT reutilizables<small class="exp">Enseñar una MT no la gasta.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.texto} /><span>Texto rápido por defecto<small class="exp">Las partidas nuevas empiezan con el texto en Rápido.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.obediencia} /><span>Obediencia total<small class="exp">Los Pokémon intercambiados te obedecen aunque te falten medallas.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.dobles} /><span>Combates dobles solo con 2 Pokémon<small class="exp">Con un solo Pokémon que pueda luchar, el combate doble pasa a individual.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.vida} /><span>Barra de vida rápida<small class="exp">Baja y sube en un segundo como mucho.</small></span></label>
    {#if !esHG}
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.miel} /><span>Árboles de miel sin espera<small class="exp">El Pokémon llega nada más poner la miel, no a las seis horas.</small></span></label>
    {/if}
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.ivev} /><span>Naturaleza, IV y EV a la vista<small class="exp">En los datos del Pokémon: en rojo lo que sube su naturaleza, en azul lo que baja, y con {esHG ? 'X' : 'A'} sus IV y sus EV.</small></span></label>
    {#if !esHG}
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.feebas} /><span>Feebas en todo su lago<small class="exp">Pica en cualquier casilla de su lago del Monte Corona, no solo en cuatro.</small></span></label>
    {/if}
    <Variocolor corto valor={o.variocolor} juego={hack.base.manifiesto.juego_base} cambiar={v => (o.variocolor = v)} />
  </fieldset>
{:else if esBW}
  <fieldset class="hr-paso">
    <legend>5. Mejoras del juego</legend>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.limite} /><span>Límite de nivel<small class="exp">Tus Pokémon no pasan del nivel del próximo combate importante hasta que lo ganes.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.caramelo} /><span>Caramelo Raro infinito<small class="exp">Uno en la mochila desde el principio que no se gasta.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.repelente} /><span>Repelente infinito<small class="exp">Objeto clave que se activa y se quita a voluntad.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.botiquin} /><span>Botiquín<small class="exp">Un objeto que cura a todo el equipo fuera de combate, sin gastarse.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.recordador} /><span>Recordador de movimientos<small class="exp">Un objeto para recordar movimientos olvidados, gratis y en cualquier sitio.</small></span></label>
    {#if esB2}
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.reto} /><span>Modo Reto desde el principio<small class="exp">El modo difícil del propio juego: entrenadores de 1 a 5 niveles más altos, y líderes y Alto Mando con un Pokémon más. Se suma a la dificultad que elijas arriba.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.claves} /><span>Sistema Clave abierto<small class="exp">Eliges modo Ayuda, Normal o Reto, y las salas de Regice o Registeel, sin intercambiar claves con la otra versión.</small></span></label>
    {:else}
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.tickets} /><span>Objetos de evento<small class="exp">Victini, Zorua, Zoroark y Landorus se consiguen jugando, sin repartos ni intercambios.</small></span></label>
    {/if}
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.sinTriples} /><span>Triples y rotatorios a individuales<small class="exp">Solo contra entrenadores.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.sinDobles} /><span>Dobles a individuales<small class="exp">Solo contra entrenadores: la hierba oscura sigue igual.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.mo} /><span>MO sin enseñarlas<small class="exp">Corte, Surf, Fuerza, Cascada y Buceo con solo tener la MO. Vuelo, no.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.texto} /><span>Texto rápido por defecto<small class="exp">Las partidas nuevas empiezan con el texto en Rápido.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.obediencia} /><span>Obediencia total<small class="exp">Los Pokémon intercambiados te obedecen aunque te falten medallas.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={o.mejoras.ivev} /><span>IV y EV a la vista<small class="exp">En los datos del Pokémon, con el botón SELECT.</small></span></label>
    <Variocolor corto valor={o.variocolor} juego={hack.base.manifiesto.juego_base} cambiar={v => (o.variocolor = v)} />
  </fieldset>
{/if}

<div class="fila">
  <label>Semilla<input type="number" min="0" bind:value={o.semilla} aria-label="Semilla del hack rápido" /></label>
  <div class="acciones"><button class="prim" disabled={ocupado} onclick={aplicar}>{ocupado ? 'Aplicando…' : 'Aplicar todo'}</button></div>
</div>
<p class="nota">La semilla es el número que decide el sorteo: con la misma semilla y las mismas opciones sale el mismo hack.</p>

{#if error}<p class="error">{error}</p>{/if}
{#if hecho}
  <div class="hecho">
    <b>Hecho</b>
    <ul>{#each hecho as h (h)}<li>{h}</li>{/each}</ul>
    <div class="acciones"><button class="prim" onclick={() => irA('generar')}>Generar la ROM</button></div>
  </div>
{/if}
{#if codigo}
  <div class="hr-cod-final">
    <b>Código de este hack</b>
    <p class="nota">Pásalo a quien quiera crear el mismo hack: lo pega en «¿Tienes un código?». No incluye los cambios que hagas a mano después.</p>
    <div class="cod-fila"><code>{codigo}</code><button class="sec" onclick={copiar}>{copiado ? 'Copiado' : 'Copiar'}</button></div>
  </div>
{/if}

<style>
  .modo-ent { margin: 2px 0 6px 26px; display: grid; gap: 4px; }
  .hr-paso { border: 1px solid var(--line); border-radius: 14px; padding: 8px 12px 12px; margin: 10px 0; display: grid; gap: 4px; background: var(--card); }
  .hr-paso legend { font-weight: 700; padding: 0 4px; }
  .chk { align-items: flex-start; line-height: 1.35; min-height: 36px; }
  .chk input { margin-top: 3px; flex: none; accent-color: var(--red); width: 18px; height: 18px; }
  .leg-grupos { border: 1px solid var(--line); border-radius: 14px; padding: 6px 12px 10px; margin: 6px 0; display: grid; gap: 4px; min-width: 0; }
  .leg-grupos legend { font-weight: 700; padding: 0 4px; }
  .perfiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 4px 0; }
  .perfiles button { padding: 10px 4px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--card); font-weight: 700; font-size: 13.5px; cursor: pointer; color: var(--ink); }
  .perfiles button.on { border-color: var(--red); background: var(--hundido); box-shadow: inset 0 0 0 1px var(--red); }
  .fila { display: flex; gap: 10px; align-items: end; flex-wrap: wrap; margin: 10px 0; }
  .fila label { display: grid; gap: 3px; font-size: 13px; color: var(--sub); }
  .fila input { width: 130px; padding: 8px; border: 1px solid var(--line2); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card); min-height: 42px; }
  .hecho { border: 1px solid var(--line); border-radius: 14px; padding: 10px 14px; background: var(--card); }
  .hecho ul { margin: 6px 0 10px; padding-left: 18px; }
  .nota { color: var(--sub); font-size: 13px; margin: 0; }
  .perfiles button.propio { border-style: dashed; }
  .hr-codigo { border: 1px dashed var(--line2); border-radius: 14px; padding: 4px 12px; margin: 10px 0; background: var(--card); }
  .hr-codigo summary { min-height: 40px; display: flex; align-items: center; font-weight: 600; cursor: pointer; }
  .cod-fila { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin: 6px 0; }
  .cod-fila input { flex: 1 1 200px; font-family: ui-monospace, monospace; }
  .cod-fila code { flex: 1 1 200px; font-size: 14px; padding: 10px 12px; background: var(--hundido); border-radius: 10px; overflow-wrap: anywhere; user-select: all; }
  .sec { min-height: 44px; padding: 0 16px; border-radius: 12px; border: 1.5px solid var(--line2); background: var(--card); color: var(--ink); font-weight: 700; cursor: pointer; }
  .sec:disabled { opacity: .5; cursor: default; }
  .hr-cod-final { border: 1px solid var(--line); border-radius: 14px; padding: 12px; margin: 12px 0; background: var(--card); }
  .link { background: none; border: 0; padding: 0; color: var(--red); font-weight: 700; cursor: pointer; text-decoration: underline; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
