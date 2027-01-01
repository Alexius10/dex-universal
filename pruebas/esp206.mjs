// v2.06: las especies de los datos oficiales frente a las de la ROM. uso: esp206.mjs <rom>
import { leer, rom, L } from './base.mjs'; import { cargar } from './base.mjs'; const r = rom(process.argv[2]), b = await leer(r), OF = { bw: 'negro-blanco', b2w2: 'negro2-blanco2', pt: 'platino', dp: 'diamante-perla', hgss: 'heartgold-soulsilver', frlg: 'rojofuego-verdehoja', e: 'esmeralda', rs: 'rubi-zafiro' }, jb = b.manifiesto.juego_base, o = cargar(OF[jb] ?? jb);
const por = new Map(o.especies.map(e => [e.id, e])), d = {}, J = JSON.stringify; let n = 0; const mas = (k, t) => (d[k] ??= []).push(t);
for (const e of b.especies) { const q = por.get(e.id); if (!q) { mas('falta', e.id); continue; } if (e.forma_de) continue; n++;
  for (const k of ['stats', 'tipos', 'crecimiento', 'ratio_hembra', 'ratio_captura']) { const a = k === 'stats' ? J(Object.entries(e[k]).sort()) : J(e[k] ?? null), c = k === 'stats' ? J(Object.entries(q[k]).sort()) : J(q[k] ?? null); if (a !== c) mas(k, `${e.id} ${a} / ${c}`); }
  const h = x => J((x.habilidades ?? []).map(y => y.id + (y.oculta ? '*' : ''))); if (h(e) !== h(q)) mas('habilidades', `${e.id} rom ${h(e)} oficial ${h(q)}`);
  const nv = x => J([...(x.aprendizaje?.nivel ?? [])].map(y => y.join(' ')).sort()); if (nv(e) !== nv(q)) mas('nivel', e.id); const ev = x => J((x.evoluciones ?? []).map(y => y.a).sort()); if (ev(e) !== ev(q)) mas('evoluciones', `${e.id} ${ev(e)} / ${ev(q)}`); }
console.log(jb, 'comparadas', n); for (const k in d) console.log(k, d[k].length, d[k].slice(0, 12).join(' ; '));
const graves = ['falta', 'stats', 'tipos', 'crecimiento', 'ratio_hembra', 'ratio_captura'].filter(k => d[k] && !(k === 'falta' && d[k].join() === 'deoxys-normal')); process.exit(graves.length ? 1 : 0);
