import sys, json
sys.path.insert(0,'/home/claude/tools')
from trtest import correr
esp=json.load(open(sys.argv[3]))
pares=[[t['c'],t['n']] for t in esp if not (t['c']==12 and t['n']==2)]
a=correr(sys.argv[1], pares); b=correr(sys.argv[2], pares)
# El nombre son los bytes hasta el 0x50
nom=lambda r: r['nombre'][:r['nombre'].index(80)+1] if 80 in r['nombre'] else r['nombre']
mal=[(p,nom(x),nom(y)) for p,x,y in zip(pares,a,b) if nom(x)!=nom(y)]
print('nombres comparados', len(pares), 'distintos', len(mal), mal[:3])
