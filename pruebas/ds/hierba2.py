# hierba2.py nombre indice|- encuentros [desvío]: Negro 2 (desvío 0) o Blanco 2: anda a izquierda y derecha en la hierba y anota los salvajes; con índice, la aparición masiva de esa ruta está activa
from emu import *; import sys
T=os.environ.get('T','/tmp/nb2'); nom,ix,n=sys.argv[1:4]; D=int(sys.argv[4],16) if len(sys.argv)>4 else 0; s=E(f'{T}/L_{nom}.nds',f'{T}/L_{nom}.st'); g=s.m.register_arm9; H=[0]
def si(a,z): g.r0=1; H[0]+=1; return 1
def cual(a,z): g.r0=int(ix); return 1
if ix!='-': s.m.register_exec(0x21a1164+D,si); s.m.register_exec(0x21a1176+D,cual)
import numpy as np
osc=lambda: np.asarray(s.e.screenshot().convert('L').crop((0,0,256,192))).mean()
s.t(60+int(os.environ.get('W',0))); s.foto()
for k in range(int(n)):
    for i in range(100):
        s.k('right' if i%2 else 'left',2,10,12)
        if i%4==3:
            v=osc()
            if v<8: break
    s.t(500); s.foto(); s.toca(128,175,60); s.t(400); s.k('b',3,40)
print(nom,'consultas',H[0]); s.lamina(f'{T}/h_{nom}.png')
