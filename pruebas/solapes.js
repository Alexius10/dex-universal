(() => {
  // Busca textos pisados, tapados, fuera de su caja o de la pantalla, cortados, y ayudas que no caben. Devuelve [fallo, sitio, texto, detalle]
  const out = [], W = innerWidth, cl = e => { let s = ''; for (let n = 0, x = e; x && n < 3 && x !== document.body; x = x.parentElement, n++) s = x.tagName.toLowerCase() + [...x.classList].filter(c => !/^s-|svelte/.test(c)).map(c => '.' + c).join('') + (s ? '>' + s : ''); return s; };
  const falla = (k, e, t, n = '') => out.push([k, cl(e), String(t).trim().slice(0, 60), String(n).slice(0, 80)]);
  const T = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const e = n.parentElement; if (!n.data.trim() || !e || e.closest('script,style,option,svg,noscript') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const r = document.createRange(); r.selectNodeContents(n); const cs = getComputedStyle(e);
    let caja = [-1e9, -1e9, 1e9, 1e9], fijo = false, desl = false, recorta = null;
    for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x), b = x.getBoundingClientRect(); if (/fixed|sticky/.test(c.position) || c.position === 'absolute' && c.zIndex > 0 && c.backgroundColor !== 'rgba(0, 0, 0, 0)' && x.matches('ul,[role=listbox]')) fijo = true;
      if (c.clip !== 'auto' && c.position === 'absolute' && b.width <= 2) { recorta = 'oculto'; break; }
      if (c.overflowX !== 'visible' || c.overflowY !== 'visible') { if (/auto|scroll/.test(c.overflowX + c.overflowY) && x !== document.body) desl = true; else if (!recorta && c.overflowX !== 'visible' && x !== document.body) recorta = x; caja = [Math.max(caja[0], b.left), Math.max(caja[1], b.top), Math.min(caja[2], b.right), Math.min(caja[3], b.bottom)]; } }
    if (recorta === 'oculto') continue;
    for (const q of r.getClientRects()) {
      if (q.width < 2 || q.height < 4) continue;
      const v = [Math.max(q.left, caja[0]), Math.max(q.top, caja[1]), Math.min(q.right, caja[2]), Math.min(q.bottom, caja[3])];
      if (!desl && (q.right > W + 1 || q.left < -1)) falla('pantalla', e, n.data, Math.round(q.right - W));
      if (recorta && !desl) { const b = recorta.getBoundingClientRect(), pts = [e, recorta].some(x => getComputedStyle(x).textOverflow === 'ellipsis' || getComputedStyle(x).webkitLineClamp !== 'none'); if (b.width > 2 && b.height > 2 && q.right > b.right + 1.5 && q.top < b.bottom) falla(pts ? 'puntos' : 'cortado', e, n.data, Math.round(q.right - b.right)); }
      if (v[2] - v[0] < 2 || v[3] - v[1] < 4) continue;
      T.push({ e, t: n.data, l: v[0], a: v[1] + q.height * .2, r: v[2], b: v[3] - q.height * .2, fijo });
    }
    if (cs.display !== 'inline') { const b = e.getBoundingClientRect(), h = [...r.getClientRects()]; if (cs.overflowX === 'visible' && b.width > 4 && (cs.borderTopWidth !== '0px' || cs.backgroundColor !== 'rgba(0, 0, 0, 0)') && h.some(q => q.right > b.right + 1.5 || q.bottom > b.bottom + 3 || q.left < b.left - 1.5)) falla('fuera', e, n.data); }
  }
  // un texto encima de otro
  T.sort((x, y) => x.a - y.a);
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length && T[j].a < T[i].b; j++) {
    const x = T[i], y = T[j]; if (x.e === y.e || x.fijo !== y.fijo || x.fijo) continue;
    if (Math.min(x.r, y.r) - Math.max(x.l, y.l) > 2 && Math.min(x.b, y.b) - Math.max(x.a, y.a) > 2) falla('pisa', x.e, x.t, y.t);
  }
  // algo que no es suyo tapa el centro (solo lo que se ve ahora)
  for (const x of T) { const cx = (x.l + x.r) / 2, cy = (x.a + x.b) / 2; if (x.fijo || cy < 0 || cy >= innerHeight || cx < 0 || cx >= W) continue; const s = document.elementsFromPoint(cx, cy)[0]; if (!s || s.contains(x.e) || x.e.contains(s)) continue;
    let f = false; for (let z = s; z; z = z.parentElement) { const c = getComputedStyle(z); if (/fixed|sticky/.test(c.position) || c.position === 'absolute' && c.zIndex > 0 && z.matches('ul,[role=listbox]')) f = true; } if (f || s.closest('label,button') && s.closest('label,button') === x.e.closest('label,button')) continue; if (getComputedStyle(s).opacity === '0') continue; falla('tapa', x.e, x.t, cl(s)); }
  const cv = document.createElement('canvas').getContext('2d');
  for (const i of document.querySelectorAll('input[placeholder]')) if (!i.value && i.checkVisibility()) { const c = getComputedStyle(i); cv.font = c.font; if (cv.measureText(i.placeholder).width > i.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) + 1) falla('casilla', i, i.placeholder); }
  return out;
})()
