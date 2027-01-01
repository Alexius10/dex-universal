<script>
  import { GRUPOS_LEG, LEGENDARIOS } from '../lib/dificultad.js'; // v2.02
  import { sitioRasca5 } from '../lib/rom/pwt5.js'; import { esBlanco2 } from '../lib/rom/gen5.js'; // v2.00
  import { configsAzar, guardarConfigAzar, borrarConfigAzar } from '../lib/perfilesAleatorio.svelte.js';
  import { nombreFrente } from '../lib/rom/frente4.js';
  import { confirmar } from '../lib/dialogo.svelte.js';
  import { avisar } from '../lib/dialogo.svelte.js';
  // Aleatorio de salvajes, entrenadores, iniciales y regalos (parte de los datos originales; semilla reproducible)
  let { ix, ed, hack, solo = false } = $props();

  let salv = $state(true), ent = $state(true), reg = $state(true), enc = $state(true), libre = $state(false), modoSalv = $state('zona'), variedad = $state(false), todos = $state(false), modoIni = $state('parecida'), mts = $state(false), tut = $state(false), hab = $state(false), habFijas = $state(false), habCada = $state(true), suelo = $state(false), sueloLibre = $state(false), sinRevivir = $state(false), tiendas = $state(false), tiendasLibre = $state(false), tiendasBasico = $state(true), mtsLibre = $state(false), leg = $state([]), legEnFijos = $state(true), objs = $state(false), fre = $state(false), freLibre = $state(false);
  // v0.61: movimientos que aprenden
  let movs = $state(false), mo = $state({ modo: 'estadisticas', umbral: 15, progresiva: true, stab1: true, pctStab: 30, pctEstado: 20, sinFulminantes: true, mt: false });
  const porTipo = $derived((ix.reglas.categoria_dano ?? 'por_tipo') === 'por_tipo');
  let semilla = $state(Math.floor(Math.random() * 1e6)), msg = $state(''), error = $state(''), ocupado = $state(false);
  const hay = s => (hack.base[s] ?? []).length > 0;
  const conObjs = (hack.base.especies ?? []).some(e => e.objetos_salvaje); // v1.06
  const conHab = (hack.base.habilidades ?? []).length > 0 && (hack.base.especies ?? []).some(e => e.habilidades?.length); // v1.06

  // v0.83: el aleatorio es una capa de la receta (se calcula desde el original, antes de las evoluciones y la dificultad)
  const previo = hack.hijo.receta?.aleatorio;
  if (previo) { salv = previo.salv; ent = previo.ent; reg = previo.reg; enc = !!previo.enc; libre = !!previo.libre; modoSalv = previo.modoSalv ?? 'zona'; variedad = !!previo.variedad; todos = !!previo.todos; modoIni = previo.modoIni ?? 'parecida'; mts = !!previo.mts; mtsLibre = previo.mts === 'libre'; tiendas = !!previo.tiendas; tiendasLibre = previo.tiendas === 'libre'; tiendasBasico = !previo.tiendasTodo; leg = [...(previo.leg ?? [])]; legEnFijos = previo.legFijos !== 'normal'; tut = !!previo.tut; hab = !!previo.hab; habFijas = !!previo.habFijas; habCada = previo.hab ? !!previo.habCada : true; suelo = !!previo.suelo; sueloLibre = previo.suelo === 'libre'; sinRevivir = !!previo.sinRevivir; objs = !!previo.objs; fre = !!previo.fre; freLibre = previo.fre === 'libre'; movs = previo.movs; if (previo.mo) mo = { ...mo, ...previo.mo }; semilla = previo.semilla; }
  // v0.91: «Sortear otra vez» da semilla nueva solo a lo marcado; lo no marcado queda como estaba (si el aleatorio se
  // hizo antes de la v0.91 todo usa una sola secuencia, y la primera vez cambia también lo demás)
  const ejemplosLeg = k => { const l = (hack.base.especies ?? []).filter(e => !e.forma_de && GRUPOS_LEG[k].ids.has(e.numero)).map(e => e.nombre); return l.length > 6 ? `${l.slice(0, 6).join(', ')}…` : l.join(', '); };
  const conLeg = (hack.base.especies ?? []).some(e => LEGENDARIOS.has(e.numero));
  const conCasino = $derived((hack.base.encuentros ?? []).some(x => x.tipo === 'casino'));
  const PARTES = { salv: 'Pokémon salvajes', ent: 'Entrenadores', reg: 'Iniciales y regalos', enc: 'Combates fijos, Casino e intercambios', mts: 'Qué enseña cada MT', tut: 'Qué enseña cada tutor', hab: 'Habilidades', suelo: 'Objetos del suelo', tiendas: 'Tiendas', objs: 'Objetos de los salvajes', fre: nombreFrente(hack.base.manifiesto?.juego_base), movs: 'Movimientos que aprenden' };
  async function aplicar(resortear = null) {
    msg = ''; error = '';
    const sem = Number(semilla);
    if (!Number.isInteger(sem) || sem < 0 || sem > 4294967295) { error = 'La semilla debe ser un número entero entre 0 y 4294967295.'; return; }
    const a = { salv: salv && hay('zonas'), ent: ent && hay('entrenadores'), reg: reg && hay('regalos'), enc: enc && hay('encuentros'), movs: !!movs, semilla: sem };
    if (mts && hay('maquinas')) a.mts = mtsLibre ? 'libre' : true;
    if (tut && hay('tutores')) a.tut = true;
    if (hab && conHab) { a.hab = true; if (habFijas) a.habFijas = true; if (habCada) a.habCada = true; }
    if (suelo && hay('objetos_mapa')) { a.suelo = sueloLibre ? 'libre' : 'parecido'; if (sinRevivir) a.sinRevivir = true; } // v1.80
    if (tiendas && hay('tiendas')) { a.tiendas = tiendasLibre ? 'libre' : 'parecido'; if (!tiendasBasico) a.tiendasTodo = true; if (sinRevivir) a.sinRevivir = true; } // v2.02
    if (leg.length && (a.salv || a.ent || a.reg || a.enc || fre && hay('frente'))) a.leg = Object.keys(GRUPOS_LEG).filter(k => leg.includes(k));
    if (a.enc && !legEnFijos) a.legFijos = 'normal';
    if (objs && conObjs) a.objs = true;
    if (fre && hay('frente')) a.fre = freLibre ? 'libre' : 'parecida';
    if (a.ent && libre) a.libre = true;
    if (a.salv && modoSalv !== 'zona') a.modoSalv = modoSalv;
    if (a.salv && variedad && modoSalv === 'zona') a.variedad = true;
    if (a.salv && todos) a.todos = true;
    if (a.reg && modoIni !== 'parecida') a.modoIni = modoIni;
    if (!a.salv && !a.ent && !a.reg && !a.enc && !a.movs && !a.mts && !a.tut && !a.hab && !a.suelo && !a.tiendas && !a.objs && !a.fre) { error = 'Marca al menos una opción.'; return; }
    if (a.movs) a.mo = { ...$state.snapshot(mo), umbral: Number(mo.umbral) || 0, pctStab: Number(mo.pctStab) || 0, pctEstado: Number(mo.pctEstado) || 0 };
    const actual = hack.hijo.receta?.aleatorio;
    // Sortear otra vez una parte: el resto de opciones, como están en la receta (no como estén marcadas ahora)
    if (resortear && actual) { for (const k of ['salv', 'modoSalv', 'variedad', 'todos', 'ent', 'libre', 'reg', 'modoIni', 'enc', 'mts', 'tut', 'hab', 'habFijas', 'habCada', 'suelo', 'tiendas', 'tiendasTodo', 'sinRevivir', 'leg', 'legFijos', 'objs', 'fre', 'movs', 'mo', 'semilla']) { if (actual[k] !== undefined) a[k] = structuredClone($state.snapshot(actual[k])); else delete a[k]; } }
    const antiguo = actual && actual.v !== 2;
    if (!actual || !antiguo || resortear) {
      a.v = 2;
      a.semillas = { ...(actual?.v === 2 && actual.semilla === a.semilla ? actual.semillas ?? {} : {}) };
      if (resortear) a.semillas[resortear] = Math.floor(Math.random() * 4294967295);
      if (!Object.keys(a.semillas).length) delete a.semillas;
    }
    ocupado = true;
    try {
      await ed.copia('Antes del aleatorio');
      await ed.fijarReceta({ aleatorio: a });
      avisar(resortear ? `${PARTES[resortear]}: sorteado otra vez` : previo ? 'Aleatorio actualizado' : 'Aleatorio aplicado', { deshacer: () => ed.deshacer() });
      msg = resortear ? `Sorteado otra vez: ${PARTES[resortear].toLowerCase()}${antiguo ? ' (como el aleatorio era de una versión anterior, esta vez cambia también lo demás)' : ''}. Lo demás se queda igual. La dificultad y las evoluciones de la receta se recalculan encima.` : `Hecho con la semilla ${sem}. Con la misma semilla y las mismas opciones sale lo mismo; para que salgan otros Pokémon, usa «Sortear otra vez». La dificultad y las evoluciones de la receta se recalculan encima.`;
    } catch (e) { error = e.message; }
    ocupado = false;
  }
  // v0.95: configuraciones guardadas
  let nombreCfg = $state(''), msgCfg = $state('');
  function cargarCfg(x) {
    const c = x.cfg;
    salv = !!c.salv; modoSalv = c.modoSalv ?? 'zona'; variedad = !!c.variedad; todos = !!c.todos; ent = !!c.ent; libre = !!c.libre; reg = !!c.reg; modoIni = c.modoIni ?? 'parecida'; enc = c.enc !== undefined ? !!c.enc : enc; movs = !!c.movs; mts = !!c.mts; mtsLibre = c.mts === 'libre'; tiendas = !!c.tiendas; tiendasLibre = c.tiendas === 'libre'; tiendasBasico = !c.tiendasTodo; leg = [...(c.leg ?? [])]; legEnFijos = c.legFijos !== 'normal'; tut = !!c.tut; hab = !!c.hab; habFijas = !!c.habFijas; habCada = c.hab ? !!c.habCada : true; suelo = !!c.suelo; sueloLibre = c.suelo === 'libre'; sinRevivir = !!c.sinRevivir; objs = !!c.objs; fre = !!c.fre; freLibre = c.fre === 'libre';
    if (c.mo) mo = { ...mo, ...c.mo };
    msgCfg = `Cargada «${x.nombre}». Pulsa ${hack.hijo.receta?.aleatorio ? '«Actualizar aleatorio»' : '«Hacer aleatorio»'} para aplicarla.`;
  }
  function guardarCfg() {
    msgCfg = '';
    try { guardarConfigAzar(nombreCfg, { salv, modoSalv, variedad, todos, ent, libre, reg, modoIni, enc, mts: mts && mtsLibre ? 'libre' : mts, tut, hab, habFijas, habCada, ...(suelo ? { suelo: sueloLibre ? 'libre' : 'parecido', sinRevivir } : {}), ...(tiendas ? { tiendas: tiendasLibre ? 'libre' : 'parecido', tiendasTodo: !tiendasBasico, sinRevivir } : {}), leg: $state.snapshot(leg), ...(legEnFijos ? {} : { legFijos: 'normal' }), objs, ...(fre ? { fre: freLibre ? 'libre' : 'parecida' } : {}), movs, mo: $state.snapshot(mo) }); msgCfg = `Guardada «${nombreCfg.trim()}» en este dispositivo.`; nombreCfg = ''; }
    catch (e) { msgCfg = e.message; }
  }
  async function borrarCfg(x) { if (await confirmar({ titulo: `¿Borrar «${x.nombre}»?`, texto: 'Se borra solo la configuración guardada; tus hacks no cambian.', si: 'Borrar', peligro: true })) borrarConfigAzar(x.id); }
  async function quitar() {
    msg = ''; error = ''; ocupado = true;
    try { await ed.fijarReceta({ aleatorio: null }, { preguntar: false }); avisar('Aleatorio quitado', { deshacer: () => ed.deshacer() }); }
    catch (e) { error = e.message; }
    ocupado = false;
  }
</script>

<details class="azar" class:solo open={solo}>
  <summary>Aleatorio</summary>
  <p class="nota">Cambia los Pokémon del juego por otros de fuerza parecida, y también objetos, tiendas, habilidades y movimientos. Los legendarios solo salen si los marcas. Elige qué partes cambian.</p><details class="mas-info"><summary>Más información</summary><p>«Fuerza parecida» quiere decir que la suma de sus estadísticas base no se aleja más de un 10 %: un Pidgey no pasa a ser un Tyranitar. El rival lleva la evolución que toque del inicial nuevo. Se puede combinar con la dificultad y con tus cambios a mano: los cambios que hagas tú a mano siempre se respetan.</p></details>
  {#if configsAzar.lista.length}
    <div class="cfgs"><span>Mis configuraciones:</span>
      {#each configsAzar.lista as x (x.id)}<span class="cfg"><button class="sec" onclick={() => cargarCfg(x)}>{x.nombre}</button><button class="enlace" aria-label="Borrar {x.nombre}" onclick={() => borrarCfg(x)}>×</button></span>{/each}
    </div>
  {/if}
  <div class="opc">
    {#if hay('zonas')}<label class="chk ex"><input type="checkbox" bind:checked={salv} /><span>Pokémon salvajes<small class="exp">Los que salen en la hierba, las cuevas, el agua… Elige cómo se reparten:</small></span></label>
      {#if salv}<div class="modo-ent" role="radiogroup" aria-label="Cómo cambian los salvajes">
        <label class="chk ex"><input type="radio" name="modo-salv" checked={modoSalv === 'zona'} onchange={() => (modoSalv = 'zona')} /><span>Por zona<small class="exp">Dentro de cada zona, un Pokémon cambia siempre por el mismo. Ej.: en una ruta todos los Pidgey son Zubat; en la siguiente pueden ser otro.</small></span></label>
        <label class="chk ex"><input type="radio" name="modo-salv" checked={modoSalv === 'global'} onchange={() => (modoSalv = 'global')} /><span>Igual en todo el juego<small class="exp">Un Pokémon cambia siempre por el mismo. Ej.: todos los Pidgey del juego pasan a ser Zubat.</small></span></label>
        <label class="chk ex"><input type="radio" name="modo-salv" checked={modoSalv === 'hueco'} onchange={() => (modoSalv = 'hueco')} /><span>Cada aparición por separado<small class="exp">La que más variedad da. Ej.: en la misma ruta, un Pidgey puede ser Zubat y otro, Geodude.</small></span></label>
        {#if modoSalv === 'zona'}<label class="chk ex"><input type="checkbox" bind:checked={variedad} /><span>Más variedad entre rutas<small class="exp">Un Pokémon no se repite en otra ruta mientras queden candidatos de fuerza parecida. Ej.: si Whismur sale en la primera ruta, en las siguientes salen otros. Con esto marcado, la misma semilla da otros salvajes.</small></span></label>{/if}
        <label class="chk ex"><input type="checkbox" bind:checked={todos} /><span>Que se puedan conseguir todos<small class="exp">Los Pokémon que no salen en ningún sitio del juego se añaden como salvajes en alguna zona. Los legendarios, solo los grupos que marques abajo.</small></span></label>
      </div>{/if}
    {/if}
    {#if hay('entrenadores')}<label class="chk ex"><input type="checkbox" bind:checked={ent} /><span>Entrenadores<small class="exp">Todos llevan otros Pokémon de fuerza parecida, sin repetir ninguno en el mismo equipo. Para los jefes:</small></span></label>
      {#if ent}<div class="modo-ent" role="radiogroup" aria-label="Cómo cambian los jefes">
        <label class="chk ex"><input type="radio" name="modo-ent" checked={!libre} onchange={() => (libre = false)} /><span>Jefes con su tipo<small class="exp">Líderes y Alto Mando siguen llevando Pokémon de su tipo. Ej.: el líder de tipo Volador sigue llevando Voladores.</small></span></label>
        <label class="chk ex"><input type="radio" name="modo-ent" checked={libre} onchange={() => (libre = true)} /><span>Jefes también al azar<small class="exp">Los jefes pueden llevar cualquier Pokémon. Ej.: el líder de tipo Volador puede no llevar ninguno.</small></span></label>
      </div>{/if}
    {/if}
    {#if hay('regalos')}<label class="chk ex"><input type="checkbox" bind:checked={reg} /><span>Iniciales y regalos<small class="exp">Los iniciales y los Pokémon que te regalan (Eevee, los fósiles…) cambian por otros de fuerza parecida. Para los iniciales:</small></span></label>
      {#if reg && (hack.base.regalos ?? []).some(x => x.inicial)}<div class="modo-ent" role="radiogroup" aria-label="Cómo cambian los iniciales">
        <label class="chk ex"><input type="radio" name="modo-ini" checked={modoIni === 'parecida'} onchange={() => (modoIni = 'parecida')} /><span>De fuerza parecida<small class="exp">Cada inicial cambia por un Pokémon de fuerza parecida, de cualquier tipo.</small></span></label>
        <label class="chk ex"><input type="radio" name="modo-ini" checked={modoIni === 'tres_fases'} onchange={() => (modoIni = 'tres_fases')} /><span>Que evolucionen dos veces<small class="exp">Pokémon sin evolucionar con dos evoluciones, como los iniciales de siempre. Ej.: Mareep, Dratini o Larvitar.</small></span></label>
        <label class="chk ex"><input type="radio" name="modo-ini" checked={modoIni === 'trio'} onchange={() => (modoIni = 'trio')} /><span>Planta, Fuego y Agua al azar<small class="exp">Uno de cada tipo, en el sitio del inicial de ese tipo. Si hay, que evolucionen dos veces. Ej.: Oddish, Growlithe y Poliwag.</small></span></label>
        <label class="chk ex"><input type="radio" name="modo-ini" checked={modoIni === 'libre'} onchange={() => (modoIni = 'libre')} /><span>Cualquiera<small class="exp">Cualquier Pokémon, también ya evolucionados. Ej.: puedes empezar con un Gyarados. Los legendarios, solo los grupos que marques abajo.</small></span></label>
      </div>{/if}
    {/if}
    {#if hay('objetos_mapa')}<label class="chk ex"><input type="checkbox" bind:checked={suelo} /><span>Objetos del suelo<small class="exp">Los objetos que recoges por los mapas, también los ocultos, cambian por otros. Las MT se reparten entre los sitios donde había una MT, así que no se pierde ninguna. No cambian las MO ni los objetos clave.</small></span></label>
      {#if suelo}<div class="modo-ent" role="radiogroup" aria-label="Cómo cambian los objetos del suelo">
        <label class="chk ex"><input type="radio" name="modo-suelo" checked={!sueloLibre} onchange={() => (sueloLibre = false)} /><span>De valor parecido<small class="exp">Cada objeto por otro que cuesta entre la mitad y el doble. Ej.: una Superpoción por un Superrepel.</small></span></label>
        <label class="chk ex"><input type="radio" name="modo-suelo" checked={sueloLibre} onchange={() => (sueloLibre = true)} /><span>Cualquiera<small class="exp">Para bien y para mal. Ej.: en la primera ruta puede haber un Caramelo Raro y en la última cueva, una Poción.</small></span></label>
        <label class="chk ex"><input type="checkbox" bind:checked={sinRevivir} /><span>Sin Revivir<small class="exp">No sale ningún Revivir ni Revivir Máx.{tiendas ? ' Tampoco se venden.' : ''} Útil para un Nuzlocke.</small></span></label>
      </div>{/if}
    {/if}
    {#if hay('tiendas')}<label class="chk ex"><input type="checkbox" bind:checked={tiendas} /><span>Tiendas<small class="exp">Lo que venden las tiendas cambia por otros objetos, sin repetir en la misma tienda y al precio de cada uno. Las MT, las bayas y las cartas se quedan.</small></span></label>
      {#if tiendas}<div class="modo-ent" role="radiogroup" aria-label="Cómo cambian las tiendas">
        <label class="chk ex"><input type="radio" name="modo-tie" checked={!tiendasLibre} onchange={() => (tiendasLibre = false)} /><span>De valor parecido<small class="exp">Cada objeto por otro que cuesta entre la mitad y el doble. Ej.: una Cuerda Huida por un Ataque X.</small></span></label>
        <label class="chk ex"><input type="radio" name="modo-tie" checked={tiendasLibre} onchange={() => (tiendasLibre = true)} /><span>Cualquiera<small class="exp">Para bien y para mal. Ej.: la primera tienda puede vender Restos y la última, Antídotos.</small></span></label>
        <label class="chk ex"><input type="checkbox" bind:checked={tiendasBasico} /><span>Conservar lo básico<small class="exp">Poké Balls, pociones y piedras evolutivas siguen donde estaban. Sin marcar, puede que no haya dónde comprar Poké Balls.</small></span></label>
        {#if !suelo}<label class="chk ex"><input type="checkbox" bind:checked={sinRevivir} /><span>Sin Revivir<small class="exp">No se vende ningún Revivir ni Revivir Máx. Útil para un Nuzlocke.</small></span></label>{/if}
      </div>{/if}
    {/if}
    {#if conObjs}<label class="chk ex"><input type="checkbox" bind:checked={objs} /><span>Objetos de los salvajes<small class="exp">Los Pokémon salvajes que llevaban un objeto llevan otro al azar (objetos de la mochila y bayas). Ej.: Pikachu con Restos en lugar de Bola Luminosa.</small></span></label>{/if}
    {#if conHab}<label class="chk ex"><input type="checkbox" bind:checked={hab} /><span>Habilidades<small class="exp">Cada Pokémon recibe habilidades nuevas al azar. Al evolucionar:</small></span></label>{#if hab}<div class="modo-ent" role="radiogroup" aria-label="Qué pasa con la habilidad al evolucionar">
        <label class="chk ex"><input type="radio" name="modo-hab" checked={habCada} onchange={() => (habCada = true)} /><span>Cambia al evolucionar<small class="exp">Cada Pokémon tiene las suyas. Ej.: Charmander con Levitación, Charmeleon con Intimidación y Charizard con otra.</small></span></label>
        <label class="chk ex"><input type="radio" name="modo-hab" checked={!habCada} onchange={() => (habCada = false)} /><span>Se conserva al evolucionar<small class="exp">Toda la familia tiene las mismas. Ej.: Charmander, Charmeleon y Charizard con Levitación.</small></span></label>
      </div><label class="chk ex sub-chk"><input type="checkbox" bind:checked={habFijas} /><span>Respetar Superguarda y Pereza<small class="exp">Shedinja y Slaking conservan la suya y no se reparten a otros. Sin marcar, todo es al azar: un Slaking sin Pereza es muy fuerte y un Shedinja sin Superguarda cae de un golpe.</small></span></label>{/if}{/if}
    {#if hay('maquinas') && ['cristal', 'oro-plata', 'frlg', 'e', 'rs', 'pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(hack.base.manifiesto?.juego_base)}<label class="chk ex"><input type="checkbox" bind:checked={mts} /><span>Qué enseña cada MT<small class="exp">Cada MT enseña otro movimiento: una de ataque, otro ataque; una de estado, otro de estado. Lo aprenden los de su tipo y los que ya lo sabían (si es Normal, casi todos). Las MO no cambian.</small></span></label>{#if mts}<label class="chk ex sub-chk"><input type="checkbox" bind:checked={mtsLibre} /><span>Cualquier movimiento<small class="exp">Mezcla ataque y estado, y entran también los fulminantes y los raros. Ej.: una MT de ataque puede pasar a ser Espora, Fisura o Salpicadura.</small></span></label>{/if}{/if}
    {#if hay('tutores')}<label class="chk ex"><input type="checkbox" bind:checked={tut} /><span>Qué enseña cada tutor<small class="exp">Los tutores de movimientos enseñan otros: uno de ataque, otro ataque; uno de estado, otro de estado. Lo aprenden los de su tipo y los que ya lo sabían.{hack.base.manifiesto?.juego_base === 'frlg' ? ' Planta Feroz, Anillo Ígneo e Hidrocañón no cambian.' : hack.base.manifiesto?.juego_base === 'hgss' ? ' El de Golpe Cabeza no cambia.' : ''}</small></span></label>{/if}
    {#if hay('encuentros')}<label class="chk ex"><input type="checkbox" bind:checked={enc} /><span>{conCasino ? 'Combates fijos, Casino e intercambios' : 'Combates fijos e intercambios'}<small class="exp">Los Pokémon de los combates fijos ({hack.base.manifiesto?.juego_base === 'e' ? 'Kecleon, Electrode, los legendarios…' : ['pt', 'dp'].includes(hack.base.manifiesto?.juego_base) ? 'Drifloon, Rotom, los legendarios…' : hack.base.manifiesto?.juego_base === 'hgss' ? 'Sudowoodo, Snorlax, los legendarios…' : hack.base.manifiesto?.juego_base === 'bw' ? 'Darmanitan, Musharna, los legendarios…' : 'Snorlax, los legendarios…'}){conCasino ? ', los premios del Casino' : ''} y los de los intercambios{hack.base.manifiesto?.juego_base === 'hgss' ? ' y préstamos' : ''}.</small></span></label>{#if enc}<label class="chk ex sub-chk"><input type="checkbox" bind:checked={legEnFijos} /><span>Legendarios en sus combates<small class="exp">Donde había un legendario sale otro: de los grupos que marques abajo o, si no marcas ninguno, cualquiera. Sin marcar, sale un Pokémon normal fuerte. Ej.: Dragonite en la cueva de Mewtwo.</small></span></label>{/if}{/if}
    {#if hay('frente')}<label class="chk ex"><input type="checkbox" bind:checked={fre} /><span>{PARTES.fre}<small class="exp">{hack.base.manifiesto?.juego_base === 'b2w2' ? `Los Pokémon de los rivales del Metro Batalla, de los Jefes Metro, de todos los torneos del PWT (también los prestados) y de los entrenadores del ${sitioRasca5(esBlanco2(hack.base.manifiesto.codigo_juego))} cambian por otros. Los Líderes del PWT siguen con su tipo.` : hack.base.manifiesto?.juego_base === 'bw' ? 'Los Pokémon de los rivales y acompañantes del Metro Batalla y los equipos de Fero y Caril, los Jefes Metro, cambian por otros.' : hack.base.manifiesto?.juego_base === 'dp' ? 'Los Pokémon de los rivales y acompañantes de la Torre y los dos equipos de Jericor cambian por otros.' : hack.base.manifiesto?.juego_base === 'rs' ? 'Los Pokémon de los rivales de la Torre (nivel 50 y nivel 100) cambian por otros.' : ['pt', 'hgss'].includes(hack.base.manifiesto?.juego_base) ? 'Los Pokémon de los rivales, los de alquiler de la Fábrica Batalla, los de la Sala Batalla y los equipos de los Ases cambian por otros. En la Sala, cada uno por otro que comparte un tipo con él.' : 'Los Pokémon de los rivales, los de alquiler de la Fábrica Batalla y los equipos de los Ases cambian por otros.'} Llevan los mejores movimientos que pueden aprender (también por MT y tutor) y una naturaleza acorde a si son físicos o especiales; el objeto se conserva.</small></span></label>
      {#if fre}<div class="modo-ent" role="radiogroup" aria-label="Cómo cambia la {PARTES.fre}">
        <label class="chk ex"><input type="radio" name="modo-fre" checked={!freLibre} onchange={() => (freLibre = false)} /><span>De fuerza parecida<small class="exp">Cada Pokémon por otro de estadísticas parecidas. Ej.: Sunkern por Caterpie, Metagross por Salamence.</small></span></label>
        <label class="chk ex"><input type="radio" name="modo-fre" checked={freLibre} onchange={() => (freLibre = true)} /><span>Cualquiera<small class="exp">Cualquier Pokémon; legendarios, solo los grupos que marques abajo. Desequilibra: puede tocar un Sunkern en la última ronda o un Slaking en la primera.</small></span></label>
      </div>{/if}
    {/if}
{#if conLeg && (salv || ent || reg || enc || fre)}<fieldset class="leg-grupos"><legend>Legendarios</legend>
      <p class="nota">Cuáles pueden salir en lo que has marcado arriba. Sin marcar ninguno, no sale ninguno.</p>
      {#each Object.entries(GRUPOS_LEG) as [k, g] (k)}{@const ej = ejemplosLeg(k)}{#if ej}<label class="chk ex"><input type="checkbox" value={k} bind:group={leg} /><span>{g.nombre}<small class="exp">{ej}</small></span></label>{/if}{/each}
      <p class="nota">Salen en lugar de Pokémon de fuerza parecida, así que casi siempre tarde en la partida.</p></fieldset>{/if}
    <label class="chk ex"><input type="checkbox" bind:checked={movs} /><span>Movimientos que aprenden<small class="exp">Lo que aprende cada Pokémon al subir de nivel cambia por otros movimientos al azar.</small></span></label>
  </div>
  {#if movs}
    <fieldset class="mov">
      <legend>Movimientos que aprenden</legend>
      <p class="nota">Aprenden a los mismos niveles que ahora, pero otros movimientos. No cambia cómo evolucionan.</p>
      <label>Qué pueden aprender<select bind:value={mo.modo} aria-label="Modo del aleatorio de movimientos">
        <option value="estadisticas">Según sus estadísticas</option>
        <option value="general">Cualquier movimiento</option>
      </select></label>
      {#if mo.modo === 'estadisticas'}
        <label>Diferencia para ser físico o especial (%)<input type="number" min="0" max="100" step="5" bind:value={mo.umbral} aria-label="Umbral físico/especial" /></label>
        <p class="nota">Ej.: con 15 %, si su Ataque es más de un 15 % mayor que su Ataque Especial, solo aprende ataques físicos (y de estado); al revés, solo especiales. Si están parejos, de todo.{porTipo ? ' Ojo: en este hack la categoría la decide el tipo (activa Físico/Especial para usar la de cada movimiento).' : ''}</p>
      {/if}
      <div class="dos">
        <label>Del propio tipo (%)<input type="number" min="0" max="100" step="5" bind:value={mo.pctStab} aria-label="Porcentaje del propio tipo" /></label>
        <label>De estado (%)<input type="number" min="0" max="80" step="5" bind:value={mo.pctEstado} aria-label="Porcentaje de estado" /></label>
      </div>
      <p class="nota">Del propio tipo: cuántos de sus movimientos son de su mismo tipo. Ej.: con 40 %, unos 4 de cada 10 de un Charmander son de Fuego. De estado: cuántos no hacen daño, como Gruñido o Somnífero.</p>
      <label class="chk ex"><input type="checkbox" bind:checked={mo.progresiva} /><span>Potencia progresiva<small class="exp">Ataques flojos a nivel bajo y fuertes a nivel alto, como en el juego original.</small></span></label>
      <label class="chk ex"><input type="checkbox" bind:checked={mo.stab1} /><span>Un ataque de su tipo desde el principio<small class="exp">Ej.: un Pokémon de Fuego empieza sabiendo un ataque de Fuego.</small></span></label>
      <label class="chk ex"><input type="checkbox" bind:checked={mo.sinFulminantes} /><span>Sin ataques fulminantes<small class="exp">Fuera Fisura, Guillotina, Perforador y Frío Polar, que debilitan de un golpe.</small></span></label>
      <label class="chk ex"><input type="checkbox" bind:checked={mo.mt} /><span>Qué MT puede aprender cada uno<small class="exp">Cada Pokémon puede aprender otras MT al azar, tantas como antes. Las MO no cambian.</small></span></label>
    </fieldset>
  {/if}
  <div class="fila acciones">
    <label>Semilla<input type="number" min="0" bind:value={semilla} aria-label="Semilla del aleatorio" /></label>
    <button class="prim" disabled={ocupado} onclick={() => aplicar(null)}>{hack.hijo.receta?.aleatorio ? 'Actualizar aleatorio' : 'Hacer aleatorio'}</button>

    {#if hack.hijo.receta?.aleatorio}<button class="sec" disabled={ocupado} onclick={quitar}>Quitar aleatorio</button>{/if}
  </div>
  <p class="nota">La semilla es el número que decide el sorteo: con la misma semilla y las mismas opciones sale lo mismo.</p>
  {#if hack.hijo.receta?.aleatorio}
    {@const ra = hack.hijo.receta.aleatorio}
    <div class="resortear"><span>Sortear otra vez solo:</span>
      {#each Object.keys(PARTES).filter(k => ra[k]) as k (k)}<button class="sec" disabled={ocupado} onclick={() => aplicar(k)}>{PARTES[k]}</button>{/each}
    </div>
    <p class="nota">Vuelve a sortear solo esa parte; lo demás se queda como está.</p>
  {/if}
  <div class="guardar-cfg"><input type="text" maxlength="30" placeholder="Nombre de estas opciones" bind:value={nombreCfg} aria-label="Nombre de la configuración" /><button class="sec" onclick={guardarCfg}>Guardar estas opciones</button></div>
  {#if msgCfg}<p class="nota">{msgCfg}</p>{/if}
  {#if error}<p class="error">{error}</p>{/if}
  {#if msg}<p class="ok">{msg}</p>{/if}
</details>

<style>
  .cfgs { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 8px 0; }
  .cfgs > span:first-child { font-size: 14px; color: var(--sub); }
  .cfg { display: inline-flex; align-items: center; gap: 2px; }
  .cfg .enlace { min-width: 32px; min-height: 40px; font-size: 18px; }
  .guardar-cfg { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .guardar-cfg input { flex: 1 1 200px; min-height: 44px; }
  .modo-ent { margin: 2px 0 6px 26px; display: grid; gap: 4px; }
  .resortear { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 10px; }
  .resortear span { font-size: 14px; color: var(--sub); }
  .azar.solo { border: 0; background: none; padding: 0; margin: 0; }
  .azar.solo > summary { display: none; }
  .azar { margin: 10px 0 4px; border: 1px solid var(--line2); border-radius: 12px; padding: 10px 12px; background: var(--card2); }
  summary { cursor: pointer; font-weight: 600; min-height: 32px; display: flex; align-items: center; }
  .opc { display: flex; flex-wrap: wrap; gap: 6px 16px; margin: 6px 0; }
  .chk { display: flex; gap: 6px; align-items: center; font-size: 14px; min-height: 36px; }
  .fila { display: flex; gap: 10px; align-items: end; flex-wrap: wrap; }
  .fila label { display: grid; gap: 3px; font-size: 13px; color: var(--sub); }
  input[type=number] { width: 130px; padding: 8px; border: 1px solid var(--line2); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card); min-height: 42px; }
  .ok { font-size: 14px; color: var(--sub); }
  .leg-grupos { border: 1px solid var(--line); border-radius: 14px; padding: 6px 12px 10px; margin: 6px 0; display: grid; gap: 4px; background: var(--card); width: 100%; box-sizing: border-box; }
  .leg-grupos legend { font-weight: 700; padding: 0 4px; }
  .leg-grupos .nota { margin: 0; }
  .mov { border: 1px solid var(--line); border-radius: 14px; padding: 8px 12px 12px; margin: 8px 0; display: grid; gap: 8px; background: var(--card); }
  .mov legend { font-weight: 700; padding: 0 4px; }
  .mov > label:not(.chk), .dos label { display: grid; gap: 3px; font-size: 13px; color: var(--sub); }
  .mov select { padding: 8px; border: 1px solid var(--line2); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card); min-height: 42px; }
  .mov .chk { align-items: flex-start; line-height: 1.35; }
  .mov .chk input { margin-top: 3px; flex: none; }
  .dos { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .dos input { width: 100%; box-sizing: border-box; }
</style>
