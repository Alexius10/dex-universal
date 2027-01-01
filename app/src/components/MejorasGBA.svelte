<script>
  // v1.14: mejoras del juego de Rojo Fuego / Verde Hoja (regla parches_gba); v1.33: también Esmeralda.
  import { repelentesDelSuelo } from '../lib/objetosAzar.js';
  import { datosRepelente3, MEJORAS_PT, MEJORAS_HG, MEJORAS_BW, MEJORAS_B2, CON_IVEV } from '../lib/mejoras.js';
  import { confirmar } from '../lib/dialogo.svelte.js';
  import ElegirObjeto from './ElegirObjeto.svelte';
  import Objeto from './Objeto.svelte';
  import Variocolor from './Variocolor.svelte';
  import { calcularHitos } from '../lib/nivelmax.js';
  let { ix, ed, hack } = $props();
  const cfg = $derived(ix.reglas.parches_gba ?? {});
  const enBase = $derived(hack.base.reglas?.parches_gba ?? {});
  let msg = $state(''), error = $state('');
  async function poner(cambio, datos = {}, restaurar = []) {
    msg = ''; error = '';
    const nuevo = { ...(ed.regla('parches_gba') ?? {}), ...cambio };
    // lo que ya da una mejora no se repite en la mochila elegida a mano
    if (nuevo.mochila) { const l = nuevo.mochila.filter(x => !(nuevo.caramelo && x.objeto === 'rare-candy') && !(nuevo.repelente && x.objeto === 'repel')); nuevo.mochila = l.length ? l : undefined; }
    if (!nuevo.sinTriples && !nuevo.sinDobles) delete nuevo.salvo; // v1.90
    for (const k of Object.keys(nuevo)) if (!nuevo[k]) delete nuevo[k];
    try { await ed.reglaYDatos('parches_gba', Object.keys(nuevo).length ? nuevo : null, datos, restaurar); msg = 'Guardado.'; return true; } catch (e) { error = e.message; return false; }
  }
  const esDP = $derived(hack.base.manifiesto.juego_base === 'dp'), esPt = $derived(hack.base.manifiesto.juego_base === 'pt' || hack.base.manifiesto.juego_base === 'dp'); // v1.59: Platino; v1.69: Diamante y Perla llevan las mismas
  const esHG = $derived(hack.base.manifiesto.juego_base === 'hgss'); // v1.77
  const esB2 = $derived(hack.base.manifiesto.juego_base === 'b2w2'), esBW = $derived(esB2 || hack.base.manifiesto.juego_base === 'bw'); // v1.88; v1.99: Negro 2 y Blanco 2
  const tiene = k => (esB2 ? MEJORAS_B2.includes(k) : esBW ? MEJORAS_BW.includes(k) : esHG ? MEJORAS_HG.includes(k) : esPt ? MEJORAS_PT.includes(k) : k === 'ivev' ? CON_IVEV.includes(hack.base.manifiesto.juego_base) : !['vida', 'miel', 'feebas'].includes(k));
  // v1.23: límite de nivel (mismos dos modos que en Cristal: automático o personalizado)
  const esRS = $derived(hack.base.manifiesto.juego_base === 'rs'); // v1.37: Rubí/Zafiro
  const esE = $derived(hack.base.manifiesto.juego_base === 'e' || esRS); // en casi todo, Rubí/Zafiro va como Esmeralda
  const r = $derived(calcularHitos(ix.p, cfg, esB2 ? 'b2w2' : esBW ? 'bw' : esHG ? 'hgss' : esDP ? 'dp' : esPt ? 'pt' : esRS ? 'rs' : esE ? 'e' : 'frlg'));
  const personal = $derived(Object.keys(cfg.topes ?? {}).length > 0 || cfg.final != null);
  const limpiar = v => Math.max(1, Math.min(100, Math.round(Number(v))));
  const todos = () => Object.fromEntries(r.hitos.map(h => [h.id, h.tope]));
  async function modo(p) {
    if (p === personal) return;
    if (p) await poner({ topes: todos(), final: r.final.tope });
    else if (await confirmar({ titulo: '¿Volver a los topes automáticos?', texto: 'Se pierden los topes que has escrito. Podrás deshacerlo.', si: 'Volver a automáticos' })) await poner({ topes: undefined, final: undefined });
  }
  function tope(id, v, input) {
    if (v === '' || !Number.isFinite(Number(v))) { input.value = r.hitos.find(h => h.id === id)?.tope ?? ''; return; }
    poner({ topes: { ...todos(), [id]: limpiar(v) }, final: r.final.tope });
  }
  function tFinal(v, input) {
    if (v === '' || !Number.isFinite(Number(v))) { input.value = r.final.tope; return; }
    poner({ topes: todos(), final: limpiar(v) });
  }
  // v1.29: coste del Recordador (como en Cristal)
  const PAGOS = [...(esBW ? ['heart-scale'] : []), 'pearl', 'big-pearl', 'nugget', 'tiny-mushroom', 'big-mushroom', 'stardust', 'star-piece'];
  const pagos = $derived(PAGOS.map(id => ix.p.objetos?.find(o => o.id === id)).filter(Boolean));
  const rec = $derived(typeof cfg.recordador === 'object' && cfg.recordador ? cfg.recordador : { tipo: 'gratis' });
  function recordador(c) {
    let n = { ...c };
    if (n.tipo === 'dinero') n = { tipo: 'dinero', cantidad: Math.max(1, Math.min(esBW ? 65535 : 99999, Math.round(Number(n.cantidad) || 500))) };
    else if (n.tipo === 'objeto') n = { tipo: 'objeto', objeto: pagos.some(o => o.id === n.objeto) ? n.objeto : pagos[0]?.id };
    else n = { tipo: 'gratis' };
    poner({ recordador: n });
  }
  // v1.61: objetos elegidos para empezar (Platino)
  const MAX_MOCHILA = 30;
  const deMejora = $derived(new Set([cfg.caramelo && 'rare-candy', cfg.repelente && 'repel'].filter(Boolean)));
  const mochila = $derived(cfg.mochila ?? []);
  const nomObj = $derived(new Map((ix.p.objetos ?? []).map(o => [o.id, o.nombre])));
  const elegibles = $derived((ix.p.objetos ?? []).filter(o => o.bolsillo && o.bolsillo !== 'clave' && !/^hm\d/.test(o.id) && !deMejora.has(o.id) && !mochila.some(x => x.objeto === o.id)));
  const topeN = id => (/^tm\d/.test(id) ? (esBW ? 1 : 99) : 999); // en Negro y Blanco las MT no se gastan
  const guardarMochila = l => poner({ mochila: l.length ? l : undefined });
  async function meter(v) {
    if (!v?.trim() || mochila.some(x => x.objeto === v || nomObj.get(x.objeto)?.toLowerCase() === v.trim().toLowerCase())) return;
    const o = elegibles.find(x => x.id === v) ?? elegibles.find(x => x.nombre.toLowerCase() === v.trim().toLowerCase());
    if (!o) { error = `«${v}» no se puede poner en la mochila.`; return; }
    if (mochila.length >= MAX_MOCHILA) { error = `Como mucho ${MAX_MOCHILA} objetos distintos.`; return; }
    await guardarMochila([...$state.snapshot(mochila), { objeto: o.id, n: 1 }]);
  }
  const cantidad = (id, v) => guardarMochila($state.snapshot(mochila).map(x => (x.objeto === id ? { ...x, n: Math.max(1, Math.min(topeN(id), Math.round(Number(v) || 1))) } : x)));
  // Repelente infinito: además, los del suelo pasan a Superrepelente y se quita de las tiendas (un paso de deshacer)
  async function repelente(activar) {
    const dr = datosRepelente3($state.snapshot(ix.p));
    if (!dr) { error = 'No se reconocen los objetos de este juego.'; return; }
    if (activar) {
      if (ed.receta().aleatorio?.suelo) dr.objetos_mapa = repelentesDelSuelo(hack.base.objetos_mapa, dr.sup); // v1.80
      if (await poner({ repelente: true }, { objetos_mapa: dr.objetos_mapa, tiendas: dr.tiendas })) {
        const partes = ['estará en el bolsillo de objetos clave al empezar partida nueva'];
        if (dr.objetos_mapa.length) partes.push(dr.objetos_mapa.length === 1 ? 'el Repelente del suelo pasa a Superrepelente' : `${dr.objetos_mapa.length} Repelentes del suelo pasan a Superrepelente`);
        if (dr.tiendas.length) partes.push(`se quita de ${dr.tiendas.length === 1 ? 'una tienda' : `${dr.tiendas.length} tiendas`}`);
        msg = `Repelente infinito: ${partes.join('; ')}.`;
      }
    } else {
      const volver = [];
      for (const o of ix.p.objetos_mapa ?? []) { const or = ed.original('objetos_mapa', o.id); if (or && o.objeto === dr.sup && or.objeto === dr.rep) volver.push(['objetos_mapa', o.id]); }
      for (const t of ix.p.tiendas ?? []) { const or = ed.original('tiendas', t.id); if (or?.objetos.includes(dr.rep) && JSON.stringify(or.objetos.filter(x => x !== dr.rep)) === JSON.stringify(t.objetos)) volver.push(['tiendas', t.id]); }
      if (await poner({ repelente: false }, {}, volver)) msg = volver.length ? 'Repelente infinito quitado; los objetos y tiendas vuelven a como estaban.' : 'Repelente infinito quitado.';
    }
  }
</script>

<p class="nota">Cambios en el propio juego. Las que ponen algo en la mochila y el Texto rápido necesitan una partida nueva; las demás valen también para una partida empezada.</p>
{#if error}<p class="error">{error}</p>{/if}
{#if msg}<p class="ok">{msg}</p>{/if}
{#if tiene('limite')}<label class="op"><input type="checkbox" checked={!!cfg.limite} disabled={!!enBase.limite} onchange={e => poner({ limite: e.currentTarget.checked, ...(e.currentTarget.checked ? {} : { topes: undefined, final: undefined }) })} />
  <span><b>Límite de nivel</b><small>{enBase.limite ? 'La ROM base ya lo lleva: solo se pueden cambiar los topes.' : `Tus Pokémon no pueden pasar del nivel del próximo combate importante (${esB2 ? 'rival, líder, Equipo Plasma, Alto Mando o la Campeona' : esBW ? 'N, Cheren, Bel, líder, Alto Mando o Ghechis' : esHG ? 'rival, líder, Team Rocket o Alto Mando' : esPt ? 'rival, líder, Equipo Galaxia o Alto Mando' : esRS ? `rival, líder, Blasco, Equipo ${/^AXP/.test(hack.base.manifiesto.codigo_juego ?? '') ? 'Aqua' : 'Magma'} o Alto Mando` : esE ? 'rival, líder, Blasco, Team Aqua, Team Magma o Alto Mando' : 'rival, líder, Giovanni o Alto Mando'}) hasta que lo ganes. Los topes se ven y se cambian abajo.`}</small></span></label>
{/if}{#if tiene('tickets')}<label class="op"><input type="checkbox" checked={!!cfg.tickets} disabled={!!enBase.tickets} onchange={e => poner({ tickets: e.currentTarget.checked })} />
  <span><b>{esPt || esHG || esBW ? 'Objetos de evento' : esRS ? 'Ticket Eón' : 'Tickets de evento'}</b><small>{enBase.tickets ? 'La ROM base ya los lleva.' : esBW ? 'Los cuatro Pokémon que pedían un evento o un reparto ya imposibles se consiguen jugando. Victini: el T. Libertad está en la mochila desde el principio; enséñaselo al marinero del muelle de Ciudad Porcelana. Zorua: habla con el niño de Ciudad Porcelana, sin necesidad del Celebi de evento. Zoroark: en el Bosque Perdidos, sin Raikou, Entei ni Suicune de evento. Landorus: en el Santuario Abundancia basta con llevar a Tornadus o a Thundurus, el que haya en tu versión, en vez de los dos. Todo menos el T. Libertad vale también para una partida empezada.' : esHG ? `El Misticristal, que solo se daba en eventos ya imposibles, está en la mochila desde el principio: llévalo al Museo de Ciudad Plateada y Máximo te llevará hasta ${/^IPG/.test(hack.base.manifiesto.codigo_juego ?? '') ? 'Latias' : 'Latios'}. Además, dejan de pedir intercambios y Pokémon repartidos: Rayquaza (en la Torre Oculta, basta con enseñar al profesor Oak el que captures allí, sin evolucionarlo) y las escenas de Celebi (santuario del Encinar), Arceus (Ruinas Alfa: Dialga, Palkia o Giratina), Pichu, Pikachu o Raichu variocolor (Pichu Picoreja, en el Encinar) y Shaymin (la Gracídea, en Ciudad Trigal). Esas valen con cualquiera que consigas en tu hack, llevándolo el primero del equipo.` : esDP ? 'El Carné Socio (Darkrai), la Carta Pr Oak (Shaymin) y la Flauta Azur (Arceus), que solo se daban en eventos ya imposibles, están en la mochila desde el principio. El resto de cada historia no cambia: piden, como en el original, haber ganado la Liga y tener la Pokédex Nacional. Para Darkrai hay que despertar antes al hijo del marinero de Ciudad Canal con la Pluma Lunar.' : esPt ? 'El Carné Socio (Darkrai), la Carta Pr Oak (Shaymin), la Flauta Azur (Arceus) y la Ll. Secreta (las formas de Rotom), que solo se daban en eventos ya imposibles, están en la mochila desde el principio. El resto de cada historia no cambia: los tres primeros piden, como en el original, haber ganado la Liga y tener la Pokédex Nacional. Para Darkrai hay que despertar antes al hijo del marinero de Ciudad Canal con la Pluma Lunar.' : esRS ? 'El Ticket Eón, que solo se daba en eventos ya imposibles, está en la mochila desde el principio. Enséñaselo al marinero del puerto de Ciudad Calagua para viajar a la Isla del Sur (Latias en Rubí, Latios en Zafiro). Como en el juego original, el barco solo zarpa después de ganar la Liga.' : esE ? 'El Ticket Eón, el Misti-ticket, el Ori-ticket y el Mapa Viejo, que solo se daban en eventos ya imposibles, están en la mochila desde el principio. Enséñaselos al marinero del puerto de Ciudad Calagua para viajar a Isla del Sur (Latios o Latias), Roca Ombligo (Lugia y Ho-Oh), Isla Origen (Deoxys) e Isla Suprema (Mew). Como en el juego original, el barco solo zarpa después de ganar la Liga.' : 'El Misti-ticket y el Ori-ticket, que solo se daban en eventos ya imposibles, están en la mochila desde el principio. Enséñaselos al marinero del puerto de Ciudad Carmín para viajar a Roca Ombligo (Lugia y Ho-Oh) e Isla Origen (Deoxys).'}</small></span></label>
{/if}{#if tiene('repelente')}<label class="op"><input type="checkbox" checked={!!cfg.repelente} disabled={!!enBase.repelente} onchange={e => repelente(e.currentTarget.checked)} />
  <span><b>Repelente infinito</b><small>{enBase.repelente ? 'La ROM base ya lo lleva.' : 'Un Repelente que no se gasta, en objetos clave desde el principio: úsalo para encenderlo y otra vez para apagarlo. Los Repelentes del suelo pasan a Superrepelente y deja de venderse.'}</small></span></label>
{/if}
{#each [
  ['botiquin', 'Botiquín', 'Un objeto clave nuevo, en la mochila desde el principio, que cura a todo el equipo cuando quieras, como un Centro Pokémon portátil.'],
  ['caramelo', 'Caramelo Raro infinito', 'Un Caramelo Raro en la mochila al empezar que no se gasta: úsalo las veces que quieras. Ojo: sin el límite de nivel puedes subir el equipo hasta el 100.'],
  ['recordador', 'Recordador de movimientos', 'Objeto clave nuevo que viene en la mochila: al usarlo eliges un Pokémon y le haces recordar un movimiento que haya olvidado, como con el tutor de movimientos del juego, en cualquier sitio y con el coste que elijas (gratis, dinero o un objeto).'],
  ['dobles', 'Combates dobles solo con 2 Pokémon', 'Si un entrenador de combate doble te reta cuando solo tienes un Pokémon que pueda luchar, el combate pasa a ser individual. Sin esto, el juego saca un segundo Pokémon tuyo que no existe. Útil si usas «Hacer dobles».'],
  ['sinTriples', 'Triples y rotatorios a individuales', 'Los entrenadores que en el juego te retan a combate triple o rotatorio pasan a luchar uno contra uno. Los dobles se quedan. En Entrenadores puedes dejar alguno como estaba. Vale también para una partida empezada.'],
  ['sinDobles', 'Dobles a individuales', 'Los entrenadores que van en pareja pasan a combate individual. También los otros dobles contra entrenadores: si dos te ven a la vez, luchan uno detrás de otro, y ' + (esB2 ? 'los combates con compañero (el rival, Cheren, Rizzo o Nanci…)' : 'los dos combates con Cheren de compañero') + ' los haces tú solo contra los dos rivales, seguidos y sin curar entre medias. Los salvajes que salen de dos en dos en la hierba oscura y el Metro Batalla no cambian. Vale también para una partida empezada.'],
  ['reto', 'Modo Reto desde el principio', 'La partida empieza en el modo difícil del propio juego, que en el original solo se consigue al ganar la Liga en Negro 2 o si alguien te pasa la clave. Los entrenadores suben de 1 a 5 niveles según la zona (los salvajes, no), y los líderes y el Alto Mando llevan un Pokémon más. Puedes volver al modo Normal cuando quieras en el menú principal: Nexo Teselia, Sistema Clave, Configurar clave. Si además usas «Dificultad», las dos subidas se suman.'],
  ['claves', 'Sistema Clave abierto', 'Todo lo del menú Sistema Clave se puede elegir sin intercambiar claves con la otra versión: modo Ayuda, Normal o Reto; Ciudad Negra o Bosque Blanco, y la sala secreta de Regice o la de Registeel. Vale también para una partida empezada.'],
  ['mo', 'MO sin enseñarlas', (esBW ? 'Corte, Surf, Fuerza, Cascada y Buceo' : esHG ? 'Corte, Surf, Fuerza, Torbellino, Golpe Roca, Cascada y Treparrocas' : esPt ? 'Corte, Surf, Fuerza, Golpe Roca, Cascada y Treparrocas' : esE ? 'Corte, Surf, Fuerza, Golpe Roca, Cascada y Buceo' : 'Corte, Surf, Fuerza, Golpe Roca y Cascada') + ' se pueden usar con solo tener la MO en la mochila' + (esBW ? '' : ' (y la medalla que pide el juego)') + '; las hace el primer Pokémon del equipo' + (esBW ? ', salvo que otro la sepa. ' : '. ') + (esBW ? 'Vuelo se usa desde el menú del equipo, así que sigue necesitando un Pokémon que lo sepa.' : (esPt ? 'Vuelo y Despejar' : 'Vuelo y Destello') + ' se usan desde el menú del equipo, así que siguen necesitando un Pokémon que los sepa.') + (esHG ? ' Golpe Cabeza no es una MO: también hay que enseñarlo.' : '')],
  ['correr', 'Correr en interiores', 'Con las Deportivas puedes correr también dentro de edificios, cuevas y Centros Pokémon.'],
  ['texto', 'Texto rápido', 'La velocidad del texto empieza en «Rápida» en vez de «Media». Se puede cambiar en Opciones.'],
  ['mt', 'MT reutilizables', 'Las MT no se gastan al enseñarlas, como en los juegos recientes. Ej.: con una MT Terremoto puedes enseñárselo a todo el equipo.'],
  ['obediencia', 'Obediencia total', 'Los Pokémon intercambiados te obedecen aunque no tengas las medallas. Útil si cambias los regalos o los intercambios por Pokémon de nivel alto.'],
  // v1.64: mejoras propias de cada juego
  ...(!esPt && !esE && !esHG ? [['evonac', 'Evolucionar sin la Pokédex Nacional', 'En el juego original, un Pokémon no puede evolucionar a otro posterior a Mew (de Johto o Hoenn) hasta que tienes la Pokédex Nacional, después de la Liga: empieza a evolucionar y se corta con «... ...?». Con esto evoluciona cuando le toca. Imprescindible si pones iniciales o salvajes de Johto o Hoenn. Vale también para una partida empezada.']] : []),
  ['vida', 'Barra de vida rápida', 'En combate, la barra de vida baja y sube en un segundo como mucho, aunque el Pokémon tenga mucha vida. En el original va de punto en punto. Vale también para una partida empezada.'],
  ['miel', 'Árboles de miel sin espera', 'El Pokémon llega nada más poner la miel, en vez de a las seis horas. Sigue habiendo una posibilidad entre diez de que no venga ninguno. Vale también para una partida empezada.'],
  ['ivev', esHG || esBW ? 'IV y EV a la vista' : 'Naturaleza, IV y EV a la vista', esBW ? 'En los datos del Pokémon, en la página «Características», el botón SELECT enseña sus IV (0 a 31); otra vez SELECT, sus EV (0 a 255), y otra vez para volver. Cada número lleva al lado «IV» o «EV». La naturaleza ya la pinta el juego original: en rojo, lo que sube, y en azul, lo que baja. Vale también para una partida empezada.' : esHG ? 'En los datos del Pokémon, en la página «Características», el botón X enseña sus IV (0 a 31); otra vez X, sus EV (0 a 255), y otra vez para volver. El título de la página lo recuerda. La naturaleza ya la pinta el juego original: en rojo, lo que sube, y en azul, lo que baja. Funciona con los del equipo y los de las cajas, y en una partida empezada.' : 'En los datos del Pokémon, en la página de las características: en rojo, la que sube por su naturaleza, y en azul, la que baja. Si no hay colores, la naturaleza es neutra. Con el botón A se ven sus IV (0 a 31), otra vez A y sus EV (0 a 255), y otra vez para volver. Funciona con los del equipo y los de las cajas, y en una partida empezada.'],
  ['feebas', 'Feebas en todo su lago', 'Feebas (o el Pokémon que hayas puesto en su lugar) pica en cualquier casilla de su lago del Monte Corona, la mitad de las veces. En el original solo pica en cuatro casillas, que cambian. Vale también para una partida empezada.'],
  ...(esE && !esRS ? [['tutores', 'Tutores reutilizables', 'Los 10 tutores que en Esmeralda enseñan una sola vez (Contoneo, Desenrollar, Corte Furia, Mimético, Metrónomo, Sonámbulo, Sustituto, Puño Dinámico, Doble Filo y Explosión) enseñan siempre que quieras, sin el aviso de «solo una vez». En una partida guardada con alguno ya usado, ese tutor vuelve a enseñar.']] : []),
].filter(([k]) => tiene(k)) as [k, t, d] (k)}
  <label class="op"><input type="checkbox" checked={!!cfg[k]} disabled={!!enBase[k]} onchange={e => poner({ [k]: e.currentTarget.checked ? (k === 'recordador' ? { tipo: 'gratis' } : true) : false })} />
    <span><b>{t}</b><small>{enBase[k] ? `La ROM base ya lo lleva.${k === 'recordador' ? ' Puedes cambiar lo que cuesta.' : ''}` : d}</small></span></label>
  {#if k === 'recordador' && cfg.recordador}
    <div class="rec-coste" role="radiogroup" aria-label="Coste del recordador">
      <label><input type="radio" name="rec-coste" checked={rec.tipo === 'gratis'} onchange={() => recordador({ tipo: 'gratis' })} /> Gratis</label>
      <label><input type="radio" name="rec-coste" checked={rec.tipo === 'dinero'} onchange={() => recordador({ tipo: 'dinero', cantidad: rec.cantidad ?? 500 })} /> Dinero</label>
      {#if rec.tipo === 'dinero'}<label class="num">Dinero por movimiento <input type="number" min="1" max={esBW ? 65535 : 99999} step="100" inputmode="numeric" value={rec.cantidad} onchange={e => recordador({ tipo: 'dinero', cantidad: e.currentTarget.value })} /></label>{/if}
      {#if pagos.length}<label><input type="radio" name="rec-coste" checked={rec.tipo === 'objeto'} onchange={() => recordador({ tipo: 'objeto', objeto: rec.objeto ?? pagos[0].id })} /> Un objeto</label>{/if}
      {#if rec.tipo === 'objeto'}<label class="num">Objeto <select value={rec.objeto} onchange={e => recordador({ tipo: 'objeto', objeto: e.currentTarget.value })}>{#each pagos as o (o.id)}<option value={o.id}>{o.nombre}</option>{/each}</select></label>{/if}
      <small>Solo se cobra si el Pokémon aprende el movimiento. Si no tienes con qué pagar, avisa y no abre el menú.</small>
    </div>
  {/if}
{/each}
<Variocolor valor={cfg.variocolor} juego={hack.base.manifiesto.juego_base} cambiar={v => poner({ variocolor: v ?? false })} />
{#if cfg.limite}
  <h3>Topes del límite de nivel</h3>
  <p class="nota">Tus Pokémon no pueden pasar del tope del siguiente combate importante: dejan de ganar experiencia, el Caramelo Raro no hace efecto y la Guardería no los sube.</p>
  <details class="mas-info"><summary>Más información</summary><p>Al ganar ese combate, el tope pasa al siguiente. Si te saltas uno y ganas otro posterior, cuenta el más avanzado. Las medallas cuentan por número (la 5.ª es la quinta que consigas, sea cual sea), con los líderes en orden de nivel.</p></details>
  <div class="modos" role="radiogroup" aria-label="Cómo se fijan los topes">
    <button role="radio" aria-checked={!personal} class:on={!personal} onclick={() => modo(false)}><b>Automático</b><small>Cada tope es el nivel más alto del equipo de ese combate. Se actualizan solos si cambias equipos o dificultad.</small></button>
    <button role="radio" aria-checked={personal} class:on={personal} onclick={() => modo(true)}><b>Personalizado</b><small>Escribes tú cada tope. Empiezan con los automáticos y ya no cambian solos.</small></button>
  </div>
  <ol class="hitos">
    {#each r.hitos as h, k (h.id)}
      <li>
        <span class="n">{k + 1}</span>
        <div class="t"><b>{h.nombre}</b><small>{h.quien}{personal && h.nivelEquipo ? ` · su equipo llega a nivel ${h.nivelEquipo}` : ''}</small>{#if personal && h.baja}<small class="baja">Más bajo que el tope anterior: al llegar aquí el límite bajaría.</small>{/if}</div>
        {#if personal}
          <label class="v"><input type="number" min="1" max="100" inputmode="numeric" value={h.tope} aria-label="Tope: {h.nombre}" onchange={e => tope(h.id, e.currentTarget.value, e.currentTarget)} /></label>
        {:else}
          <span class="fijo" aria-label="Tope: {h.nombre}">{h.tope}</span>
        {/if}
      </li>
    {/each}
    <li class="final">
      <span class="n">✓</span>
      <div class="t"><b>Después de todo</b><small>{esB2 ? 'Después de ganar a la Campeona' : esBW ? 'Después de ganar a Ghechis' : esHG ? 'Tras las 16 medallas, para el combate con Rojo' : esPt ? 'Después de ganar a la Campeona' : esE ? 'Después de ganar al Campeón' : 'Tras la revancha del Campeón'}</small></div>
      {#if personal}
        <label class="v"><input type="number" min="1" max="100" inputmode="numeric" value={r.final.tope} aria-label="Tope final" onchange={e => tFinal(e.currentTarget.value, e.currentTarget)} /></label>
      {:else}
        <span class="fijo" aria-label="Tope final">{r.final.tope}</span>
      {/if}
    </li>
  </ol>
  <p class="nota">Antes del primer combate, el tope es el del primero.{esPt && !esDP ? ' El rival de la Ruta 201 no cuenta: si pierdes, la historia sigue y no habría forma de subir el tope.' : ''}{esHG ? ' El rival de Ciudad Cerezo no cuenta: si pierdes, la historia sigue. Tampoco los combates que te puedes saltar, como Eusine o las revanchas.' : ''}{esB2 ? ` El primer combate con el rival no cuenta: si pierdes, la historia sigue.${cfg.reto ? ' Los topes automáticos son los del modo Reto; si vuelves al modo Normal, te quedarán algo altos.' : ' Son los del modo Normal: si eliges el modo Reto en el menú del juego, los rivales irán de 1 a 5 niveles por encima.'}` : esBW ? ' Los dos combates de tu habitación no cuentan: si pierdes, la historia sigue.' : ''}{esPt || esHG || esBW ? ' En una partida ya empezada, los combates ganados antes con otra ROM no constan (las medallas, sí).' : ''}</p>
{/if}
{#if esPt || esHG || esBW}
  <h3>Mochila al empezar</h3>
  <p class="nota">Objetos que quieres tener ya en la mochila en una partida nueva, además de los de las mejoras. Se ven cuando el juego te da la mochila. Sin objetos clave ni MO: tenerlos antes de tiempo puede romper la historia.</p>
  {#if mochila.length}<ul class="moch">
    {#each mochila as x (x.objeto)}<li><Objeto {ix} id={x.objeto} /><span>{nomObj.get(x.objeto) ?? x.objeto}</span><input type="number" min="1" max={topeN(x.objeto)} inputmode="numeric" value={x.n} aria-label="Cantidad de {nomObj.get(x.objeto) ?? x.objeto}" onchange={e => cantidad(x.objeto, e.currentTarget.value)} /><button aria-label="Quitar {nomObj.get(x.objeto) ?? x.objeto}" onclick={() => guardarMochila($state.snapshot(mochila).filter(y => y.objeto !== x.objeto))}>×</button></li>{/each}
  </ul>{/if}
  {#if mochila.length < MAX_MOCHILA}{#key mochila.length}<ElegirObjeto {ix} valor={null} cambia={meter} etiqueta="Añadir objeto a la mochila" vacio="Añadir objeto" lista={elegibles} />{/key}{/if}
  {#if esBW}<p class="nota">«MT reutilizables» y «Correr en interiores» no están porque estos juegos ya funcionan así.{esB2 ? ' Tampoco hay objetos de evento: Negro 2 y Blanco 2 no tienen ninguno.' : ''}</p>{:else}<p class="nota">«Correr en interiores» no está porque {esHG ? 'HeartGold y SoulSilver ya lo permiten' : esDP ? 'Diamante y Perla ya lo permiten' : 'Platino ya lo permite'}.</p>{/if}
{/if}
{#if !esHG && !esPt && !esBW}<details class="mas-info"><summary>Más información</summary><p>Tickets: hacen lo mismo que el evento original: el ticket en la mochila y el permiso del barco. Comprobado en el emulador que los tickets salen en Obj. clave al empezar; no se ha jugado hasta el puerto.{esE && !esRS ? '' : ' No se ha comprobado jugando en qué momento de la historia te deja embarcar el marinero.'}</p></details>{/if}

<style>
  .rec-coste { display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; margin: -4px 0 8px 34px; font-size: 0.92em; }
  .rec-coste label { display: inline-flex; gap: 6px; align-items: center; }
  .rec-coste input[type='number'] { width: 7em; }
  .rec-coste small { flex-basis: 100%; opacity: 0.75; }
  .moch { list-style: none; margin: 8px 0; padding: 0; display: grid; gap: 4px; }
  .moch li { display: flex; align-items: center; gap: 10px; background: var(--card); border: 1px solid var(--line); padding: 6px 10px; }
  .moch span { flex: 1; min-width: 0; }
  .moch input { width: 5.5em; }
  .moch button { min-width: 40px; min-height: 40px; border: 1px solid var(--line2); background: var(--card); color: var(--ink); font: inherit; cursor: pointer; }
  h3 { font: 700 16px var(--display); margin: 16px 0 4px; color: var(--ink); }
  .hitos { list-style: none; margin: 8px 0; padding: 0; display: grid; gap: 4px; }
  .hitos li { display: flex; align-items: center; gap: 10px; background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 6px 8px 6px 10px; }
  .n { width: 26px; height: 26px; flex: none; border-radius: 50%; display: grid; place-items: center; background: var(--hundido); color: var(--sub); font: 700 12.5px var(--texto); }
  .final .n { background: var(--red); color: var(--sobre-acento); }
  .t { flex: 1; min-width: 0; display: grid; }
  .t b { font-size: 14.5px; }
  .t small { color: var(--sub); font-size: 12.5px; }
  .t small.baja { color: var(--warn); font-weight: 600; }
  .v input { width: 70px; text-align: center; font-weight: 700; padding: 8px 6px; }
  .fijo { width: 70px; text-align: center; font: 700 16px var(--texto); color: var(--ink); }
  .modos { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 10px 0; }
  .modos button { display: grid; gap: 4px; text-align: left; padding: 12px; border-radius: 14px; background: var(--card); border: 1.5px solid var(--line); color: var(--ink); cursor: pointer; font: inherit; }
  .modos button small { color: var(--sub); font-size: 12.5px; line-height: 1.35; font-weight: 400; }
  .modos button.on { border-color: var(--red); background: var(--hundido); box-shadow: inset 0 0 0 1px var(--red); }
  .op { display: flex; gap: 12px; align-items: flex-start; padding: 12px; margin: 0 0 8px; background: var(--card); border: 1px solid var(--line); cursor: pointer; }
  .op span { display: grid; gap: 2px; }
  .op small { color: var(--sub); font-size: 13px; line-height: 1.4; }
</style>
