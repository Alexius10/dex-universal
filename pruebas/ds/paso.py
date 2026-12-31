# paso.py nombre estado|- teclas direcciones|- [guarda]. teclas: x a b y u d l r s con número de veces, wN espera, tX:Y toca la pantalla de abajo; deja T/x.png
from emu import *; import sys,os
T=os.environ.get('T','/tmp/nb'); nom,est,tec,gan=sys.argv[1:5]; s=E(f'{T}/L_{nom}.nds',f'{T}/{est if est!="-" else "L_"+nom}.st'); g=s.m.register_arm9; V={}
for q in filter(None,os.environ.get('PARCHE','').split(',')): s.m.write_short(*(int(x,16) for x in q.split(':'))) # PARCHE=dir:valor,… (16 bits, en hexadecimal): cambia la memoria al cargar
def cb(a,z):
    k=(a,g.lr); V[k]=V.get(k,0)+1
    if V[k]<3: print('GAN',hex(a),'lr',hex(g.lr&0xffffffff),[hex(getattr(g,'r%d'%i)&0xffffffff) for i in range(4)],flush=True)
    return 1
if gan!='-':
    for q in gan.split(','): s.m.register_exec(int(q,16),cb)
N={'x':'x','a':'a','b':'b','y':'y','u':'up','d':'down','l':'left','r':'right','s':'start','S':'select','L':'l','R':'r'}; s.foto()
for q in tec.split(','):
    if q[0]=='w': s.t(int(q[1:]))
    elif q[0]=='t': s.toca(*map(int,q[1:].split(':')),60)
    else: s.k(N[q[0]],int(q[1:] or 1),50)
    s.foto()
if len(sys.argv)>5: s.e.savestate.save_file(f'{T}/{sys.argv[5]}.st')
s.lamina(f'{T}/x.png'); s.lamina(f'{T}/x_{nom}.png')
