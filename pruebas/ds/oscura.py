# oscura.py nombre pasos: hierba normal que el juego toma por oscura (r0=1 en 21a941e) y con la suerte de que salgan dos (r0=0 en 21a9430). Negro
from emu import *; import sys
T='/tmp/nb'; nom=sys.argv[1]; s=E(f'{T}/L_{nom}.nds',f'{T}/L_{nom}.st'); g=s.m.register_arm9; V=[]
def osc(a,z): g.r0=1; return 1
def sue(a,z): g.r0=0; V.append('suerte'); return 1
def fin(a,z): V.append(('salvajes',g.r0)); return 1
s.m.register_exec(0x21a941e,osc); s.m.register_exec(0x21a9430,sue); s.m.register_exec(0x21a946a,fin)
for i in range(int(sys.argv[2])):
    s.k('right' if i%2 else 'left',1,16,12)
    if i%40==39: s.foto()
s.foto(); 
for i in range(7): s.t(120); s.foto()
s.k('a',3,60); s.foto(); s.lamina(f'{T}/o_{nom}.png'); print(nom,V[:6],V[-1:])
