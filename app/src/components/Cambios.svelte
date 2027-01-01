<script>
  import { textoVario } from '../lib/rom/variocolor.js';
  import { GRUPOS_LEG } from '../lib/dificultad.js';
  import { NOM_PWT5 } from '../lib/rom/pwt5.js'; // v2.00
  import { esGen2 } from '../lib/rom/familia2.js';
  import { confirmar as preguntar, avisar } from '../lib/dialogo.svelte.js';
  // Pantalla de Cambios (v0.43): todo lo que el hack cambia respecto al juego base, por secciones,
  // con un resumen «antes → ahora» y la opción de devolver cada cosa (o una sección entera) al original.
  import { nombreFrente, monsFrente } from '../lib/rom/frente4.js';
  import Icono from './Icono.svelte';
  import { STAT_NOMBRE } from '../lib/ui.js';
  import { VERSION } from '../lib/version.js';
  let { hack, ix, ed, irA = null } = $props();
  const juegoBase = hack?.base?.manifiesto?.juego_base;

  const SECC = [
    ['especies', 'Pokémon', 'pokemon'], ['movimientos', 'Movimientos', 'movimientos'], ['entrenadores', 'Entrenadores', 'entrenadores'],
    ['zonas', 'Pokémon salvajes', 'salvajes'], ['objetos_mapa', 'Objetos del suelo', 'objetos'], ['tiendas', 'Tiendas', 'tienda'],
    ['regalos', 'Iniciales y regalos', 'regalos'], ['encuentros', 'Combates fijos y premios', 'encuentros'], ['habilidades', 'Habilidades', 'efectos'], ['objetos', 'Objetos', 'objetos'],
    ['tipos', 'Tipos', 'tipos'], ['naturalezas', 'Naturalezas', 'efectos'], ['maquinas', 'MT', 'efectos'], ['tutores', 'Tutores', 'efectos'], ['frente', nombreFrente(juegoBase), 'entrenadores'],
  ];
  const nEsp = id => ix.especies.get(id)?.nombre ?? id;
  const nMov = id => ix.movimientos.get(id)?.nombre ?? id;
  const nTipo = id => ix.tipos.get(id)?.nombre ?? id;
  const nObj = $derived(new Map((ix.p.objetos ?? []).map(o => [o.id, o.nombre])));
  const obj = id => (id ? nObj.get(id) ?? id : 'nada');
  const equipoTxt = eq => (eq ?? []).map(m => `${nEsp(m.especie)} ${m.nivel}`).join(' · ');
  const flecha = (a, b) => `${a ?? '—'} → ${b ?? '—'}`;
  const CAT = { fisico: 'Físico', especial: 'Especial', estado: 'Estado' };
  const CAMPOS_MOV = { potencia: 'Potencia', precision: 'Precisión', pp: 'PP', prioridad: 'Prioridad' };

  // Líneas de resumen de lo que cambia en una entidad (b = juego base, c = ahora, d = diferencia guardada)
  function resumen(s, b, c, d) {
    if (!b) return ['Nuevo, no existe en el juego base'];
    const out = [], k = new Set(Object.keys(d).filter(x => x !== 'id'));
    const usar = x => k.delete(x);
    if (usar('nombre')) out.push(`Nombre: ${flecha(b.nombre, c.nombre)}`);
    if (s === 'especies') {
      if (usar('tipos')) out.push(`Tipo: ${flecha(b.tipos.map(nTipo).join('/'), c.tipos.map(nTipo).join('/'))}`);
      if (usar('stats')) out.push(Object.keys(d.stats).map(x => `${STAT_NOMBRE[x] ?? x} ${flecha(b.stats[x], c.stats[x])}`).join(', '));
      if (usar('evoluciones')) out.push('Evoluciones');
      if (usar('aprendizaje')) out.push('Movimientos que aprende');
      if (usar('habilidades')) out.push('Habilidades');
      if (usar('ratio_captura')) out.push(`Captura: ${flecha(b.ratio_captura, c.ratio_captura)}`);
      if (usar('objetos_salvaje')) out.push(`Lleva en estado salvaje: ${obj(c.objetos_salvaje?.comun)} (50 %), ${obj(c.objetos_salvaje?.raro)} (5 %)`);
      if (usar('ciclos_huevo')) out.push(`Huevo: ${flecha(b.ciclos_huevo, c.ciclos_huevo)} ciclos`);
    } else if (s === 'movimientos') {
      if (usar('tipo')) out.push(`Tipo: ${flecha(nTipo(b.tipo), nTipo(c.tipo))}`);
      const n = Object.keys(CAMPOS_MOV).filter(x => usar(x)).map(x => `${CAMPOS_MOV[x]} ${flecha(b[x], c[x])}`);
      if (n.length) out.push(n.join(', '));
      if (usar('efecto')) out.push(`Probabilidad del efecto: ${flecha(b.efecto?.probabilidad, c.efecto?.probabilidad)} %`);
      if (usar('categoria')) out.push(`Categoría: ${CAT[b.categoria] ?? 'según el tipo'} → ${CAT[c.categoria] ?? 'según el tipo'}`);
      usar('descripcion_de'); usar('descripcion_cambio');
      if (usar('descripcion')) out.push('Descripción');
    } else if (s === 'entrenadores') {
      if (k.has('equipo') || k.has('con_objetos') || k.has('con_movimientos') || k.has('n_pokemon')) {
        ['equipo', 'con_objetos', 'con_movimientos', 'n_pokemon'].forEach(usar);
        const a = equipoTxt(b.equipo), z = equipoTxt(c.equipo);
        out.push(a === z ? 'Objetos o movimientos del equipo' : `${a} → ${z}`);
      }
      if (usar('combate')) out.push(`Combate: ${flecha(b.combate, c.combate)}`);
      if (usar('curas')) out.push(`Objetos en combate: ${(c.curas ?? []).length ? (c.curas ?? []).map(x => nObj.get(x) ?? x).join(', ') : 'ninguno'}`);
      if (usar('ia')) out.push(((c.ia ?? 0) & 7) === 7 ? 'Piensa como un líder' : 'IA normal');
    } else if (s === 'zonas') {
      usar('metodos');
      const cam = [];
      const nv = r => (r.nivel_min === r.nivel_max ? `nv. ${r.nivel_min}` : `nv. ${r.nivel_min}-${r.nivel_max}`);
      (c.metodos ?? []).forEach((m, i) => m.ranuras.forEach((r, j) => { const o = b.metodos?.[i]?.ranuras?.[j]; if (o && (o.especie !== r.especie || o.nivel_min !== r.nivel_min || o.nivel_max !== r.nivel_max)) cam.push(`${m.nombre}: ${nEsp(o.especie)} ${nv(o)} → ${nEsp(r.especie)} ${nv(r)}`); }));
      if (cam.length <= 3) out.push(...cam); else out.push(`${cam.length} ranuras cambiadas (${cam.slice(0, 2).join('; ')}…)`);
    } else if (s === 'objetos_mapa') {
      if (usar('objeto')) out.push(flecha(obj(b.objeto), obj(c.objeto)));
      if (usar('precio')) out.push(`Precio: ${flecha(b.precio, c.precio)}`);
    } else if (s === 'tiendas') {
      if (usar('objetos')) {
        const mas = c.objetos.filter(o => !b.objetos.includes(o)).map(obj), menos = b.objetos.filter(o => !c.objetos.includes(o)).map(obj);
        const t = [mas.length ? `añade ${mas.join(', ')}` : '', menos.length ? `quita ${menos.join(', ')}` : ''].filter(Boolean).join('; ');
        out.push(t ? t[0].toUpperCase() + t.slice(1) : 'Orden de los objetos');
      }
    } else if (s === 'regalos') {
      ['especie', 'nivel', 'objeto'].forEach(usar);
      out.push(`${nEsp(b.especie)} nv. ${b.nivel} → ${nEsp(c.especie)} nv. ${c.nivel}${b.objeto !== c.objeto ? ` (objeto: ${flecha(obj(b.objeto), obj(c.objeto))})` : ''}`);
    } else if (s === 'encuentros') {
      ['especie', 'nivel', 'pide'].forEach(usar);
      out.push(c.tipo === 'intercambio' && !c.pide ? `Dan ${nEsp(b.especie)} → dan ${nEsp(c.especie)}` : c.tipo === 'intercambio' ? `Piden ${nEsp(b.pide)} y dan ${nEsp(b.especie)} → piden ${nEsp(c.pide)} y dan ${nEsp(c.especie)}` : `${nEsp(b.especie)} nv. ${b.nivel} → ${nEsp(c.especie)} nv. ${c.nivel}`);
    } else if (s === 'frente') {
      ['especie', 'movimientos', 'objeto', 'naturaleza', 'evs'].forEach(usar);
      const mv = x => x.movimientos.filter(Boolean).map(nMov).join(', ');
      out.push(`${nEsp(b.especie)} (${mv(b)}) → ${nEsp(c.especie)} (${mv(c)})${b.objeto !== c.objeto ? `; objeto: ${flecha(obj(b.objeto), obj(c.objeto))}` : ''}`);
    } else if (s === 'maquinas' || s === 'tutores') {
      if (usar('movimiento')) out.push(`Enseña ${flecha(nMov(b.movimiento), nMov(c.movimiento))}`);
      const pr = x => ['roja', 'azul', 'amarilla', 'verde'].filter(k => x.coste?.[k]).map(k => `${x.coste[k]} ${k}${x.coste[k] > 1 ? 's' : ''}`).join(', '); // v1.55
      if (usar('coste')) out.push(`Precio en partes: ${flecha(pr(b), pr(c))}`);
    }
    usar('crudo');
    if (k.size) out.push(`Otros datos (${[...k].join(', ')})`);
    return out.length ? out : ['Datos internos'];
  }
  function nombre(s, c, b) {
    const x = c ?? b;
    if (!x) return '';
    if (s === 'objetos_mapa') return `${x.lugar}${x.oculto ? ' (oculto)' : ''}`;
    if (s === 'entrenadores') return `${x.nombre}${x.indice != null ? ` n.º ${x.indice}` : ''}`;
    if (s === 'encuentros') return x.lugar ? x.lugar[0].toUpperCase() + x.lugar.slice(1) : x.id;
    if (s === 'frente') return x.tipo === 'pwt' ? `PWT: ${x.lugar} (${NOM_PWT5.get(x.grupo)})` : x.tipo === 'prestado' || x.tipo === 'rasca' ? `${x.lugar}, n.º ${x.id.slice(3)}` : x.tipo === 'as' ? x.lugar : x.tipo === 'sala' ? `Sala Batalla, n.º ${x.id.slice(3)}` : ['dp', 'bw', 'b2w2'].includes(hack.base.manifiesto.juego_base) ? `Rivales y acompañantes, n.º ${x.id.slice(3)}` : ['pt', 'hgss'].includes(hack.base.manifiesto.juego_base) ? `Rivales y alquiler, n.º ${x.id.slice(3)}` : x.tipo === 'torre' ? `Nivel ${x.id.slice(2).split('-')[0]}, n.º ${Number(x.id.split('-')[1]) + 1}` : `Rivales y alquiler, n.º ${Number(x.id.slice(3)) + 1}`;
    return x.nombre ?? x.id;
  }

  const grupos = $derived(SECC.map(([s, t, ico]) => {
    const lista = (hack.hijo[s] ?? []).map(d => {
      // v0.83: «antes» es lo que deja la receta (sin receta, el juego original)
      const b = ed.capa(s, d.id) ?? (hack.base[s] ?? []).find(e => e.id === d.id), c = (ix.p[s] ?? []).find(e => e.id === d.id);
      return { id: d.id, nombre: nombre(s, c, b), lineas: resumen(s, b, c ?? b, d) };
    });
    return { s, t, ico, lista };
  }).filter(g => g.lista.length));
  const celdas = $derived(Object.entries(hack.hijo.tabla_tipos ?? {}).flatMap(([a, f]) => Object.entries(f).map(([d, v]) => ({ a, d, v, b: hack.base.tabla_tipos?.[a]?.[d] ?? 1 }))));
  const eliminados = $derived(Object.values(hack.hijo.eliminar ?? {}).reduce((n, l) => n + l.length, 0));

  // v0.83: lo que hace cada capa de la receta
  const capas = $derived.by(() => {
    const r = hack.hijo.receta ?? {}, c = (hack.hijo, ed.resumenReceta());
    const pl = (n, a, b) => (n == null ? '' : `${n} ${n === 1 ? a : b}`);
    const j = a => a.filter(Boolean).join(' · ');
    return [
      r.regulacion && { k: 'regulacion', ir: 'actualizar', t: 'Regulación actual', d: j([pl(c.regulacion?.movimientos, 'movimiento', 'movimientos'), pl(c.regulacion?.especies, 'Pokémon', 'Pokémon')]) || 'Activa' },
      r.aleatorio && { k: 'aleatorio', ir: 'aleatorio', t: 'Aleatorio', extra: `Semilla ${r.aleatorio.semilla}`, d: j([r.aleatorio.salv && `${pl(c.aleatorio?.zonas, 'zona', 'zonas')}${(r.aleatorio.modoSalv === 'global' ? ' (igual en todo el juego)' : r.aleatorio.modoSalv === 'hueco' ? ' (todo al azar)' : '')}${r.aleatorio.variedad ? ', con más variedad entre rutas' : ''}${c.aleatorio?.cubiertos ? `, ${c.aleatorio.cubiertos} añadidos para conseguirlos todos` : ''}`, r.aleatorio.ent && `${pl(c.aleatorio?.entrenadores, 'entrenador', 'entrenadores')}${r.aleatorio.libre ? ' (todo al azar)' : ''}`, r.aleatorio.reg && `iniciales y regalos${(r.aleatorio.modoIni === 'tres_fases' ? ' (que evolucionen dos veces)' : r.aleatorio.modoIni === 'trio' ? ' (Planta, Fuego y Agua)' : r.aleatorio.modoIni === 'libre' ? ' (todo al azar)' : '')}`, r.aleatorio.enc && 'combates fijos, Casino e intercambios', r.aleatorio.mts && `qué enseña cada MT${r.aleatorio.mts === 'libre' ? ' (cualquier movimiento)' : ''}`, r.aleatorio.tut && 'qué enseña cada tutor', r.aleatorio.suelo && `${pl(c.aleatorio?.suelo, 'objeto del suelo', 'objetos del suelo') || 'objetos del suelo'}${r.aleatorio.suelo === 'libre' ? ' (cualquiera)' : ''}`, r.aleatorio.tiendas && `${pl(c.aleatorio?.tiendas, 'tienda', 'tiendas') || 'tiendas'}${r.aleatorio.tiendas === 'libre' ? ' (cualquiera)' : ''}`, r.aleatorio.hab && `habilidades${r.aleatorio.habCada ? ' que cambian al evolucionar' : ''}${r.aleatorio.habFijas ? ', Superguarda y Pereza respetadas' : ''}${c.aleatorio?.habilidades ? ` (${c.aleatorio.habilidades} Pokémon)` : ''}`, r.aleatorio.objs && 'objetos de los salvajes', r.aleatorio.fre && `${nombreFrente(juegoBase)}${r.aleatorio.fre === 'libre' ? ' (todo al azar)' : ''}`, r.aleatorio.movs && 'movimientos que aprenden', r.aleatorio.leg?.length && `con ${r.aleatorio.leg.map(k => GRUPOS_LEG[k]?.nombre.toLowerCase()).join(', ')}`, r.aleatorio.enc && r.aleatorio.legFijos === 'normal' && 'sin legendarios en los combates fijos', ...(c.aleatorio?.mo ?? []).map(x => `${nEsp(x.especie)} en ${x.zona} para ${x.mo}`), c.aleatorio?.moSinArreglo?.length && `sin Pokémon para ${c.aleatorio.moSinArreglo.join(', ')}`, `semilla ${r.aleatorio.semilla}`]) },
      r.evo && { k: 'evo', ir: 'evoluciones', t: 'Evoluciones', d: pl(c.evo?.especies, 'Pokémon', 'Pokémon') || 'Activa' },
      r.dificultad && { k: 'dificultad', ir: 'dificultad', t: 'Dificultad', extra: r.dificultad.nombre ?? PERF[r.dificultad.perfil] ?? 'Personalizado', d: j([pl(c.dificultad?.entrenadores, 'entrenador cambiado', 'entrenadores cambiados'), r.dificultad.porcentaje ? `niveles +${r.dificultad.porcentaje} %` : '', ix.reglas.jefes_cristal?.ia && 'IA más lista', ix.reglas.jefes_cristal?.curas && 'más curas', r.dificultad.nombre ?? PERF[r.dificultad.perfil] ?? 'Personalizado']) },
      c.ajuste && { k: 'ajuste', ir: 'categorias', t: 'Ataques según Físico/Especial', d: j([pl(c.ajuste.entrenadores, 'entrenador', 'entrenadores'), c.ajuste.frente && pl(c.ajuste.frente, monsFrente(juegoBase), monsFrente(juegoBase))]) },
    ].filter(Boolean);
  });
  let abiertos = $state({}), ocupado = $state(false);
  const LIM = 25;
  async function todoSeccion(s, titulo) {
    const r = capas.length > 0;
    if (!await preguntar({ titulo: r ? `¿Quitar los cambios a mano de ${titulo}?` : `¿Volver todo al original en ${titulo}?`, texto: r ? 'Se quitan los cambios a mano de esta sección; queda como la deja la receta. Podrás deshacerlo justo después.' : 'Se quitan los cambios de esta sección. Podrás deshacerlo justo después.', si: r ? 'Quitarlos' : 'Volver al original' })) return;
    ocupado = true;
    try { await ed.restaurarSeccion(s); avisar(`${titulo}: vuelta al original`, { deshacer: () => ed.deshacer() }); } finally { ocupado = false; }
  }
  // ---- Deshacer, empezar de nuevo, copias y duplicar (v0.48)
  let copias = $state.raw([]), msg = $state(''), nombreDup = $state('');
  $effect(() => { hack.hijo; let vivo = true; ed.copias().then(c => { if (vivo) copias = c; }); return () => { vivo = false; }; });
  const nReglas = $derived(Object.keys(hack.hijo.reglas ?? {}).length);
  const total = $derived(grupos.reduce((n, g) => n + g.lista.length, 0) + celdas.length + eliminados + nReglas + capas.length);
  async function empezar() {
    if (!await preguntar({ titulo: '¿Empezar de nuevo?', texto: 'Se quitan todos los cambios del hack. Antes se guarda una copia de seguridad para que puedas recuperarlo.', si: 'Empezar de nuevo', peligro: true })) return;
    ocupado = true;
    try { await ed.empezarDeNuevo(); msg = 'Hack vacío otra vez. Lo que tenías está en Copias de seguridad.'; } finally { ocupado = false; }
  }
  async function restaurar(c) {
    if (!await preguntar({ titulo: '¿Restaurar esta copia?', texto: `Se vuelve al estado del ${fecha(c.fecha)}. Lo que hay ahora se guarda antes como copia.`, si: 'Restaurar' })) return;
    ocupado = true;
    try { await ed.restaurarCopia(c); msg = `Restaurada la copia del ${fecha(c.fecha)}. Lo que había antes también se ha guardado como copia.`; } finally { ocupado = false; }
  }
  // Resumen para compartir (v0.62): texto legible con todo lo que cambia el hack
  let verResumen = $state(false), copiado = $state(false);
  const PERF = { normal: 'Normal', dificil: 'Difícil', muy_dificil: 'Muy difícil', personal: 'Personalizado' };
  const TR = esGen2(hack.base.manifiesto.juego_base) ? ['hasta la 3.ª medalla', 'de la 4.ª a la 8.ª', 'Alto Mando, Kanto y Rojo'] : ['hasta la 3.ª medalla', 'de la 4.ª a la 8.ª', 'Alto Mando y Campeón'];
  const OBJS = { original: 'los originales', ninguno: 'ninguno', bayas: 'bayas', competitivos: 'competitivos' };
  const textoResumen = $derived.by(() => {
    if (!verResumen) return '';
    const L = [`# ${hack.hijo.manifiesto.nombre}`, '', `Hecho con Fragua ${VERSION} sobre ${hack.base.manifiesto.nombre.replace(/ \(ROM.*$/, '')}. Se aplica como parche a la ROM original.`, ''];
    const pc = ix.reglas.parches_cristal, jc = ix.reglas.jefes_cristal, dc = hack.hijo.receta?.dificultad ?? hack.hijo.fragua?.difCfg;
    const pg = ix.reglas.parches_gba;
    const topes = x => `Límite de nivel (topes ${Object.keys(x.topes ?? {}).length ? 'personalizados' : 'automáticos: el nivel más alto del equipo de cada combate importante'})`;
    // v1.29: Cristal y Rojo Fuego / Verde Hoja; los objetos de las mejoras van en la mochila al empezar (desde v0.82)
    const mej = pc ? [pc.variocolor && `Variocolor: ${textoVario(pc.variocolor)}`, pc.limite && topes(pc), pc.caramelo && 'Caramelo Raro infinito (en la mochila)', pc.repelente && 'Repelente infinito (objeto clave en la mochila; se activa y desactiva)', pc.correr && 'Correr con B', pc.mt && 'MT reutilizables', pc.texto && 'Texto rápido por defecto', pc.obediencia && 'Obediencia total', pc.botiquin && 'Centro Pokémon portátil (Botiquín en la mochila)', pc.mo && 'MO sin enseñarlas (salvo Vuelo y Destello)', pc.recordador && `Recordador de movimientos (${pc.recordador.tipo === 'dinero' ? `${pc.recordador.cantidad} ¥` : pc.recordador.tipo === 'objeto' ? 'cuesta un objeto' : 'gratis'})`, pc.gsball && 'GS Ball en la mochila (Celebi)'].filter(Boolean)
      : pg ? [pg.variocolor && `Variocolor: ${textoVario(pg.variocolor)}`, pg.limite && topes(pg), pg.reto && 'Modo Reto desde el principio', pg.claves && 'Sistema Clave abierto', pg.sinTriples && 'Triples y rotatorios a individuales', pg.sinDobles && 'Dobles a individuales', pg.salvo?.length && `Entrenadores que se quedan como en el original: ${pg.salvo.length}`, pg.tickets && (hack.base.manifiesto.juego_base === 'rs' ? 'Ticket Eón en la mochila (Isla del Sur)' : hack.base.manifiesto.juego_base === 'e' ? 'Ticket Eón, Misti-ticket, Ori-ticket y Mapa Viejo en la mochila (Latios o Latias, Lugia, Ho-Oh, Deoxys y Mew)' : hack.base.manifiesto.juego_base === 'hgss' ? 'Misticristal en la mochila (Latios en HeartGold, Latias en SoulSilver) y escenas de Rayquaza, Celebi, Arceus, Pichu Picoreja y Shaymin sin intercambios ni repartos' : hack.base.manifiesto.juego_base === 'dp' ? 'Carné Socio, Carta Pr Oak y Flauta Azur en la mochila (Darkrai, Shaymin y Arceus)' : hack.base.manifiesto.juego_base === 'pt' ? 'Carné Socio, Carta Pr Oak, Flauta Azur y Ll. Secreta en la mochila (Darkrai, Shaymin, Arceus y las formas de Rotom)' : 'Misti-ticket y Ori-ticket en la mochila (Lugia, Ho-Oh y Deoxys)'), pg.caramelo && 'Caramelo Raro infinito (en la mochila)', pg.repelente && 'Repelente infinito (objeto clave en la mochila; se activa y desactiva)', pg.botiquin && 'Botiquín en la mochila (cura al equipo fuera de combate)', pg.recordador && `Recordador de movimientos en la mochila (${pg.recordador.tipo === 'dinero' ? `${pg.recordador.cantidad} por movimiento` : pg.recordador.tipo === 'objeto' ? `cuesta ${(ix.p.objetos ?? []).find(o => o.id === pg.recordador.objeto)?.nombre ?? 'un objeto'}` : 'gratis'})`, pg.mo && 'MO sin enseñarlas, con tenerlas en la mochila (salvo Vuelo y Destello)', pg.tutores && 'Tutores de movimientos reutilizables', pg.correr && 'Correr en interiores', pg.mt && 'MT reutilizables', pg.texto && 'Texto rápido por defecto', pg.obediencia && 'Obediencia total', pg.dobles && 'Combates dobles solo con 2 Pokémon', pg.evonac && 'Evolucionar sin la Pokédex Nacional', pg.vida && 'Barra de vida rápida', pg.miel && 'Árboles de miel sin espera', pg.feebas && 'Feebas en todo su lago', pg.ivev && 'Naturaleza, IV y EV a la vista', (pg.mochila?.length && `Mochila al empezar: ${pg.mochila.map(x => `${(ix.p.objetos ?? []).find(o => o.id === x.objeto)?.nombre ?? x.objeto}${x.n > 1 ? ` ×${x.n}` : ''}`).join(', ')}`)].filter(Boolean) : [];
    if (ix.reglas.categoria_dano === 'por_movimiento' && ['cristal', 'oro-plata', 'frlg', 'e', 'rs'].includes(hack.base.manifiesto.juego_base)) mej.push('División física/especial por movimiento');
    if (mej.length) L.push('## Mejoras del juego', ...mej.map(x => `- ${x}`), '');
    if (dc || jc) {
      L.push('## Dificultad');
      if (dc) {
        L.push(`- Perfil: ${PERF[dc.perfil] ?? ((dc.perfil?.startsWith('propio:') && dc.nombre) || 'Personalizado')}; niveles +${dc.porcentaje} %${dc.evolucionar ? ', evolucionados según el nivel' : ''}`);
        if (dc.jefes?.tramos) dc.jefes.tramos.forEach((t, k) => L.push(`- Jefes ${TR[k]}: ${t.pokemon ? `al menos ${t.pokemon} Pokémon` : 'Pokémon originales'}, objetos ${OBJS[t.objetos] ?? t.objetos}${t.potMin ? `, ataques de ${t.potMin} de potencia o más` : ''}${t.potMax ? `, ataques de ${t.potMax} de potencia como mucho` : ''}`));
      }
      if (jc) L.push(`- Jefes: ${[jc.ia && 'jefes que piensan mejor', jc.curas && 'más curas en combate'].filter(Boolean).join(' y ')}`);
      L.push('');
    }
    if (capas.length) { L.push('## Receta (desde el juego original, en este orden)', ...capas.map(c => `- ${c.t}: ${c.d}`), ''); }
    for (const g of grupos) {
      L.push(`## ${capas.length ? 'A mano: ' : ''}${g.t} (${g.lista.length})`);
      for (const x of g.lista) {
        L.push(`- ${x.nombre}: ${x.lineas.join('; ')}`);
        // en el resumen, la lista nueva de movimientos por nivel
        if (g.s === 'especies' && x.lineas.includes('Movimientos que aprende')) {
          const e = ix.p.especies.find(y => y.id === x.id);
          if (e?.aprendizaje?.nivel?.length) L.push(`  Por nivel: ${e.aprendizaje.nivel.map(([l, m]) => `${l} ${nMov(m)}`).join(', ')}`);
        }
      }
      L.push('');
    }
    if (celdas.length) { L.push('## Tabla de tipos'); for (const c of celdas) L.push(`- ${nTipo(c.a)} contra ${nTipo(c.d)}: ${mult(c.b)} → ${mult(c.v)}`); L.push(''); }
    if (hack.hijo.fragua?.codigoRapido) L.push('## Código del Hack rápido', hack.hijo.fragua.codigoRapido, '(Crea el mismo punto de partida en Fragua; no incluye los cambios hechos a mano después.)', '');
    return L.join('\n');
  });
  async function copiarResumen() { try { await navigator.clipboard.writeText(textoResumen); copiado = true; setTimeout(() => (copiado = false), 2000); } catch { copiado = false; } }
  function descargarResumen() {
    const url = URL.createObjectURL(new Blob([textoResumen], { type: 'text/plain;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `${hack.hijo.manifiesto.nombre.replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'hack'} - cambios.txt` });
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function copiaAhora() { ocupado = true; try { const c = await ed.copia('Copia hecha a mano'); msg = c ? 'Copia guardada.' : 'No se pudo guardar la copia en este navegador; usa Exportar.'; copias = await ed.copias(); } finally { ocupado = false; } }
  async function duplicar() { const n = nombreDup.trim(); if (!n) return; ocupado = true; try { await ed.duplicarHack(n); } finally { ocupado = false; } }
  const fecha = t => new Date(t).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const mult = v => (v === 0 ? '×0' : v === 0.5 ? '×½' : v === 0.25 ? '×¼' : `×${v}`);
</script>

<div class="barra-c">
  <button class="con-ico" disabled={!ed.nDeshacer || ocupado} onclick={() => ed.deshacer()}><Icono n="deshacer" tam={18} />Deshacer</button>
  <button class="con-ico" disabled={!ed.nRehacer || ocupado} onclick={() => ed.rehacer()}><Icono n="rehacer" tam={18} />Rehacer</button>
  {#if total || nReglas}<button class="con-ico" onclick={() => (verResumen = !verResumen)} aria-expanded={verResumen}><Icono n="copia" tam={18} />Resumen para compartir</button>{/if}
  {#if total}<button class="con-ico peligro-b" disabled={ocupado} onclick={empezar}><Icono n="original" tam={18} />Empezar de nuevo</button>{/if}
</div>
{#if msg}<p class="ok-msg">{msg}</p>{/if}
{#if verResumen}
  <section class="resumen-c">
    <p class="nota">Texto con todos los cambios, para acompañar al parche si compartes el hack.</p>
    <textarea readonly rows="12" aria-label="Resumen de los cambios">{textoResumen}</textarea>
    <div class="acciones"><button class="prim" onclick={copiarResumen}>{copiado ? 'Copiado' : 'Copiar'}</button><button onclick={descargarResumen}>Descargar .txt</button></div>
  </section>
{/if}
{#if !grupos.length && !celdas.length && !eliminados && !nReglas && !capas.length}
  <div class="vacio">
    <Icono n="cambios" tam={32} />
    <p><b>Todavía no has cambiado nada.</b><br />Elige una sección para empezar; cada cambio aparecerá aquí.</p>
  </div>
{/if}

{#if capas.length}
  <section class="grupo receta-c">
    <header><span class="g-ico"><Icono n="receta" tam={20} /></span><h3>Por la receta</h3><span class="n">{capas.length}</span>{#if irA}<button class="todo" onclick={() => irA('receta')}>Ver la receta</button>{/if}</header>
    <ul>
      {#each capas as c (c.k)}
        <li><div class="txt"><b>{c.t}</b><small>{c.d}</small></div>{#if irA}<button class="todo" onclick={() => irA(c.ir)}>Cambiar</button>{/if}</li>
      {/each}
    </ul>
  </section>
  {#if grupos.length}<h3 class="a-mano">A mano ({grupos.reduce((n, g) => n + g.lista.length, 0)})<small>Van encima de la receta y mandan siempre. Quitar uno lo deja como lo deja la receta.</small></h3>{/if}
{/if}
{#each grupos as g (g.s)}
  {@const ver = abiertos[g.s] ? g.lista : g.lista.slice(0, LIM)}
  <section class="grupo">
    <header>
      <span class="g-ico"><Icono n={g.ico} tam={20} /></span>
      <h3>{g.t}</h3>
      <span class="n">{g.lista.length}</span>
      <button class="todo" disabled={ocupado} onclick={() => todoSeccion(g.s, g.t ?? g.s)}>{capas.length ? 'Quitar todos' : 'Volver todo al original'}</button>
    </header>
    <ul>
      {#each ver as x (x.id)}
        <li>
          <div class="txt"><b>{x.nombre}</b>{#each x.lineas as l}<small>{l}</small>{/each}</div>
          <button class="volver-o" disabled={ocupado} onclick={() => ed.restaurar(g.s, x.id)} aria-label="{capas.length ? 'Quitar el cambio a mano' : 'Volver al original'}: {x.nombre}" title={capas.length ? 'Quitar el cambio a mano' : 'Volver al original'}><Icono n="original" tam={18} /></button>
        </li>
      {/each}
    </ul>
    {#if g.lista.length > LIM && !abiertos[g.s]}<button class="mas" onclick={() => (abiertos[g.s] = true)}>Ver los {g.lista.length}</button>{/if}
  </section>
{/each}

{#if celdas.length}
  <section class="grupo">
    <header><span class="g-ico"><Icono n="tipos" tam={20} /></span><h3>Tabla de tipos</h3><span class="n">{celdas.length}</span></header>
    <ul>
      {#each celdas as c (c.a + c.d)}
        <li>
          <div class="txt"><b>{nTipo(c.a)} contra {nTipo(c.d)}</b><small>{mult(c.b)} → {mult(c.v)}</small></div>
          <button class="volver-o" disabled={ocupado} onclick={() => ed.celda(c.a, c.d, c.b)} aria-label="Volver al original: {nTipo(c.a)} contra {nTipo(c.d)}" title="Volver al original"><Icono n="original" tam={18} /></button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
{#if nReglas}
  {@const pc = hack.hijo.reglas?.parches_cristal}
  <section class="grupo">
    <header><span class="g-ico"><Icono n="categorias" tam={20} /></span><h3>Reglas</h3><span class="n">{nReglas}</span></header>
    <ul>
      {#if hack.hijo.reglas?.categoria_dano}<li>
        <div class="txt"><b>División física/especial</b><small>Cada movimiento usa su propia categoría en vez de la de su tipo</small></div>
        <button class="volver-o" disabled={ocupado} onclick={() => ed.division(false)} aria-label="Volver al original: división física/especial" title="Volver al original (quita también las categorías cambiadas)"><Icono n="original" tam={18} /></button>
      </li>{/if}
      {#if pc}<li>
        <div class="txt"><b>Mejoras del juego</b><small>{[pc.variocolor && `Variocolor: ${textoVario(pc.variocolor)}`, pc.limite && 'Límite de nivel activado', pc.caramelo && 'Caramelo Raro infinito', pc.repelente && 'Repelente infinito', pc.correr && 'Correr con B', pc.mt && 'MT reutilizables', pc.texto && 'Texto rápido por defecto', pc.obediencia && 'Obediencia total', pc.botiquin && 'Centro Pokémon portátil', pc.mo && 'MO sin enseñarlas', pc.recordador && 'Recordador de movimientos', (Object.keys(pc.topes ?? {}).length || pc.final != null) && 'topes personalizados'].filter(Boolean).join(' · ') || 'Sin activar'}</small></div>
        <button class="volver-o" disabled={ocupado} onclick={() => ed.fijarRegla('parches_cristal', null)} aria-label="Volver al original: mejoras del juego" title="Volver al original (los objetos y tiendas cambiados se restauran en su grupo)"><Icono n="original" tam={18} /></button>
      </li>{/if}
      {#if hack.hijo.reglas?.parches_gba}{@const pg = hack.hijo.reglas.parches_gba}<li>
        <div class="txt"><b>Mejoras del juego</b><small>{[pg.variocolor && `Variocolor: ${textoVario(pg.variocolor)}`, pg.limite && `Límite de nivel (topes ${Object.keys(pg.topes ?? {}).length ? 'personalizados' : 'automáticos'})`, pg.tickets && (['pt', 'dp', 'hgss', 'bw'].includes(hack.base.manifiesto.juego_base) ? 'Objetos de evento en la mochila' : 'Tickets de evento en la mochila'), pg.reto && 'Modo Reto desde el principio', pg.claves && 'Sistema Clave abierto', pg.sinTriples && 'Triples y rotatorios a individuales', pg.sinDobles && 'Dobles a individuales', pg.repelente && 'Repelente infinito', pg.botiquin && 'Botiquín', pg.caramelo && 'Caramelo Raro infinito', pg.recordador && 'Recordador de movimientos', pg.dobles && 'Combates dobles solo con 2 Pokémon', pg.evonac && 'Evolucionar sin la Pokédex Nacional', pg.vida && 'Barra de vida rápida', pg.miel && 'Árboles de miel sin espera', pg.feebas && 'Feebas en todo su lago', pg.ivev && 'Naturaleza, IV y EV a la vista', (pg.mochila?.length && `Mochila al empezar: ${pg.mochila.map(x => `${(ix.p.objetos ?? []).find(o => o.id === x.objeto)?.nombre ?? x.objeto}${x.n > 1 ? ` ×${x.n}` : ''}`).join(', ')}`), pg.mo && 'MO sin enseñarlas', pg.tutores && 'Tutores reutilizables', pg.correr && 'Correr en interiores', pg.texto && 'Texto rápido', pg.mt && 'MT reutilizables', pg.obediencia && 'Obediencia total'].filter(Boolean).join(' · ') || 'Sin mejoras'}</small></div>
        <button class="volver-o" disabled={ocupado} onclick={() => ed.fijarRegla('parches_gba', null)} aria-label="Volver al original: mejoras del juego" title="Volver al original"><Icono n="original" tam={18} /></button>
      </li>{/if}
      {#if hack.hijo.reglas?.jefes_cristal}{@const jc = hack.hijo.reglas.jefes_cristal}<li>
        <div class="txt"><b>Jefes</b><small>{[jc.ia && 'jefes que piensan mejor', jc.curas && 'más curas en combate'].filter(Boolean).join(' · ')}</small></div>
        <button class="volver-o" disabled={ocupado} onclick={() => ed.fijarRegla('jefes_cristal', null)} aria-label="Volver al original: IA y curas de los jefes" title="Volver al original"><Icono n="original" tam={18} /></button>
      </li>{/if}
    </ul>
  </section>
{/if}
{#if eliminados}<p class="nota" style="margin-bottom:12px">{eliminados === 1 ? 'Hay 1 elemento eliminado' : `Hay ${eliminados} elementos eliminados`}; se recuperan desde Juegos.</p>{/if}

<section class="grupo copias">
  <header><span class="g-ico"><Icono n="copia" tam={20} /></span><h3>Copias de seguridad</h3></header>
  <p class="nota">Se guardan solas antes de generar la ROM, del aleatorio, de la dificultad y de volver al original o empezar de nuevo (las 15 últimas, en este dispositivo).</p>
  <ul>
    {#each copias as c (c.clave)}
      <li>
        <div class="txt"><b>{fecha(c.fecha)}</b><small>{c.motivo} · {c.cambios === 1 ? '1 cambio' : `${c.cambios} cambios`}</small></div>
        <button class="todo" disabled={ocupado} onclick={() => restaurar(c)}>Restaurar</button>
      </li>
    {:else}<li class="vacio-l">Todavía no hay copias.</li>{/each}
  </ul>
  <div class="acc-c">
    <button class="con-ico" disabled={ocupado} onclick={copiaAhora}><Icono n="copia" tam={18} />Hacer copia ahora</button>
    <button class="con-ico" onclick={() => ed.exportar()}><Icono n="descargar" tam={18} />Exportar el hack (.json)</button>
  </div>
  <p class="nota">El archivo exportado se puede importar en Juegos, en este u otro dispositivo.</p>
</section>
<section class="grupo">
  <header><span class="g-ico"><Icono n="duplicar" tam={20} /></span><h3>Duplicar este hack</h3></header>
  <p class="nota">Crea otro hack con los mismos cambios, por ejemplo para tener una versión Nuzlocke y otra normal.</p>
  <form class="dup" onsubmit={e => { e.preventDefault(); duplicar(); }}>
    <input bind:value={nombreDup} placeholder="Nombre del nuevo hack" aria-label="Nombre del nuevo hack" />
    <button class="prim" disabled={ocupado || !nombreDup.trim()}>Duplicar</button>
  </form>
</section>

<style>
  .a-mano { margin: 18px 0 8px; font-size: 16px; display: grid; gap: 2px; }
  .a-mano small { font-weight: 400; color: var(--sub); font-size: 13px; }
  .resumen-c { display: grid; gap: 8px; margin: 8px 0 14px; }
  .resumen-c textarea { width: 100%; box-sizing: border-box; font: 13px/1.45 var(--texto); padding: 10px; border: 1px solid var(--line2); border-radius: 12px; background: var(--card); color: var(--ink); resize: vertical; }
  .resumen-c .acciones { display: flex; gap: 8px; flex-wrap: wrap; }
  .barra-c { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 12px; }
  .barra-c button, .acc-c button { min-height: 40px; }
  .con-ico { display: inline-flex; align-items: center; gap: 6px; }
  .peligro-b { margin-left: auto; }
  .ok-msg { color: var(--good); font-weight: 600; font-size: 14px; margin: -4px 0 12px; }
  .acc-c { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .vacio-l { color: var(--sub); font-size: 14px; }
  .dup { display: flex; gap: 8px; flex-wrap: wrap; margin: 4px 0 6px; }
  .dup input { flex: 1 1 200px; }
  .copias .nota, .grupo .nota { margin: 0 0 6px; }
  .vacio { display: flex; gap: 14px; align-items: center; padding: 18px; border: 1.5px dashed var(--line2); border-radius: var(--r); color: var(--sub); }
  .vacio p { margin: 0; line-height: 1.45; }
  .vacio b { color: var(--ink); }
  .grupo { background: var(--card); border: 1px solid var(--line); border-radius: var(--r); padding: 6px 12px 10px; margin: 0 0 12px; box-shadow: var(--sombra); }
  header { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 6px 0; }
  .g-ico { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: var(--red-suave); color: var(--red2); }
  .grupo h3 { margin: 0; font: 700 16px var(--display); color: var(--ink); }
  .n { min-width: 24px; height: 24px; padding: 0 7px; border-radius: 99px; display: grid; place-items: center; background: var(--warn-suave); color: var(--warn); font: 700 12.5px var(--texto); }
  .todo { margin-left: auto; border: 1px solid var(--line2); background: none; color: var(--sub); border-radius: 10px; min-height: 36px; padding: 0 10px; font: 600 13px var(--texto); cursor: pointer; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; align-items: center; gap: 10px; padding: 9px 0; border-top: 1px solid var(--line); }
  .txt { flex: 1; min-width: 0; display: grid; gap: 2px; }
  .txt b { font-size: 14.5px; }
  .txt small { color: var(--sub); font-size: 13px; overflow-wrap: anywhere; }
  .volver-o { width: 40px; height: 40px; flex: none; display: grid; place-items: center; border: 1px solid var(--line2); border-radius: 10px; background: none; color: var(--sub); cursor: pointer; }
  .volver-o:hover { color: var(--red2); border-color: var(--red); }
  .mas { width: 100%; min-height: 40px; border: 0; background: none; color: var(--red2); font-weight: 600; cursor: pointer; }
</style>
