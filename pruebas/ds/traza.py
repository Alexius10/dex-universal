# traza.py nombre teclas n dir,dir..: como camina.py, y apunta cada paso por esas direcciones con r0-r4 y las órdenes de guion que se leen (0x2011290…)
from emu import *; import sys
T='/tmp/nb'; nom,tec,n,D=sys.argv[1],sys.argv[2],int(sys.argv[3]),sys.argv[4]; s=E(f'{T}/L_{nom}.nds',f'{T}/L_{nom}.st'); g=s.m.register_arm9; N={'l':'left','a':'a'}; L=[]
def cb(a,z): L.append((hex(a),hex(g.lr&0xffffffff),[hex(getattr(g,'r%d'%i)&0xffffffff) for i in range(4)])); return 1
for q in D.split(','): s.m.register_exec(int(q,16),cb)
for q in tec.split(','):
    if q[0]=='w': s.t(int(q[1:]))
    else: s.k(N[q[0]],int(q[1:] or 1),16)
for i in range(n): s.k('a',1,50)
for x in L[-60:]: print(*x)
