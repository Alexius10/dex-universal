# Compara lo que carga el juego (PyBoy) con lo esperado para todos los entrenadores
import sys, json
sys.path.insert(0,'/home/claude/tools')
from trtest import correr
rom, esp = sys.argv[1], json.load(open(sys.argv[2]))
pares=[[t['c'],t['n']] for t in esp]
# Rolán (clase 12) n.º 2 usa los datos del regalo misterioso: se salta
pares=[p for p in pares if not (p[0]==12 and p[1]==2)]
res=correr(rom, pares)
mal=0
E={(t['c'],t['n']):t for t in esp}
for (c,n),r in zip(pares,res):
    t=E[(c,n)]
    if 'mons' not in r: print('ERROR', c, n, r); mal+=1; continue
    ok = r['n']==len(t['mons'])
    for m,g in zip(t['mons'], r['mons']):
        ok = ok and g[0]==m['sp'] and g[6]==m['lv']
        if m['mv'] is not None: ok = ok and g[2:6]==m['mv']
        if m.get('auto') is not None and '--auto' in sys.argv: ok = ok and g[2:6]==m['auto']
        if m['it'] is not None: ok = ok and g[1]==m['it']
    if not ok:
        mal+=1
        if mal<=5: print('DISTINTO', c, n, t['mons'], r)
print('comprobados', len(pares), 'distintos', mal)
