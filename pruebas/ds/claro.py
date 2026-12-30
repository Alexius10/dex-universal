# claro.py nombre n tipo grupo sexo teclas [salida.png]: pone en el Claro n (0-19) lo que se diga (tipo 0-2 Pokémon, 3-6 objeto a la vista, 7-10 oculto) y sigue con las teclas
from emu import *; import sys
T=os.environ.get('T','/tmp/nb2'); nom,n,ti,gr,sx,tec=sys.argv[1:7]; n,ti,gr,sx=map(int,(n,ti,gr,sx)); s=E(f'{T}/L_{nom}.nds',f'{T}/L_{nom}.st'); g=s.m.register_arm9
def cb(a,z):
    if g.r1==n: s.m.write_short((g.r0&0xffffffff)+0xcc+2*n,1|ti<<1|gr<<5|sx<<8)
    return 1
for a in (0x200f810,0x200f88c,0x200f8a0,0x200f8b4): s.m.register_exec(a,cb)
N={'x':'x','a':'a','b':'b','y':'y','u':'up','d':'down','l':'left','r':'right','s':'start','S':'select'}; s.foto()
for q in tec.split(','):
    if q[0]=='w': s.t(int(q[1:]))
    elif q[0]=='t': s.toca(*map(int,q[1:].split(':')),60)
    else: s.k(N[q[0]],int(q[1:] or 1),50)
    s.foto()
s.lamina(sys.argv[7] if len(sys.argv)>7 else f'{T}/x.png'); s.e.savestate.save_file(f'{T}/claro.st')
