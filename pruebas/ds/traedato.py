# traedato.py nombre estado teclas dir par[,par]: quién pide al Pokémon esos datos (GetMonData en dir) mientras se pulsan las teclas; estado de partida tras las teclas previas
from emu import *; import sys
T=os.environ.get('T','/tmp/nb'); nom,est,tec,dr,par=sys.argv[1:6]; par={int(x,16) for x in par.split(',')}; s=E(f'{T}/L_{nom}.nds',f'{T}/{est}.st'); g=s.m.register_arm9; V={}
def cb(a,z):
    if g.r1 in par: k=(hex(g.r1),hex(g.lr&0xffffffff)); V[k]=V.get(k,0)+1
    return 1
s.m.register_exec(int(dr,16),cb)
N={'x':'x','a':'a','b':'b','y':'y','u':'up','d':'down','l':'left','r':'right','s':'start','S':'select','L':'l','R':'r'}
for q in tec.split(','):
    if q[0]=='w': s.t(int(q[1:]))
    elif q[0]=='t': s.toca(*map(int,q[1:].split(':')),60)
    else: s.k(N[q[0]],int(q[1:] or 1),50)
for k,v in sorted(V.items()): print(k,v)
