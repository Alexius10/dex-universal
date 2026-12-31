# metro.py nombre estado teclas [guarda]: como paso.py, pero en el Metro Batalla de Negro/Blanco el primer rival es el Jefe Metro (cambia en memoria las condiciones de 0x21cbd84)
from emu import *; import sys
T=os.environ.get('T','/tmp/nb'); nom,est,tec=sys.argv[1:4]; s=E(f'{T}/L_{nom}.nds',f'{T}/{est}.st'); hecho=0
def mira():
    global hecho
    for o in (0,-8,0x217c110-0x21cbd84,0x217c130-0x21cbd84): # Negro, Blanco, Negro 2, Blanco 2
        if s.r16(0x21cbd84+o)!=0x2e06 or s.r16(0x21cbd8c+o)!=0x2802: continue
        for a,v in ((0x21cbd84,0x2e00),(0x21cbd8c,0x2800),(0x21cbd94,0x2800)): s.m.write_short(a+o,v)
        hecho+=1; print('puesto',flush=True)
N={'x':'x','a':'a','b':'b','y':'y','u':'up','d':'down','l':'left','r':'right'}; s.foto()
for q in tec.split(','):
    mira()
    if q[0]=='w':
        for _ in range(int(q[1:])//10): s.t(10); mira()
    elif q[0]=='t': s.toca(*map(int,q[1:].split(':')),60)
    else: s.k(N[q[0]],int(q[1:] or 1),50)
    s.foto()
if len(sys.argv)>4: s.e.savestate.save_file(f'{T}/{sys.argv[4]}.st')
s.lamina(f'{T}/x.png'); s.lamina(f'{T}/x_{nom}.png')
