# anda.py nombre estado pasos [teclas antes]: va y viene; cuenta los salvajes que salen
import sys,os; from emu import *; import numpy as np
T='/tmp/nb2'; n,e,m=sys.argv[1:4]; s=E(f'{T}/L_{n}.nds',f'{T}/{e}.st'); c=0
for q in (sys.argv[4].split(',') if len(sys.argv)>4 else []):
    if q[0]=='w': s.t(int(q[1:]))
    elif q[0]=='t': s.toca(*map(int,q[1:].split(':')),60)
    else: s.k({'d':'down','u':'up','a':'a','b':'b','l':'left','r':'right','x':'x'}[q[0]],int(q[1:] or 1),50)
    s.foto()
ab=lambda: np.asarray(s.e.screenshot().convert('L').crop((0,192,256,384))).astype(int)
A0=ab(); fuera=lambda: abs(ab()-A0).mean()>12
i=0
s.m.register_exec(0x20185d0,lambda a,z:(print('RETO sube niveles',flush=True),1)[1])
while i<int(m):
    s.k('right' if i%4<2 else 'left',1,6,14); i+=1
    if i%4==0 and fuera():
        s.t(900); s.foto(); c+=1; print('SALVAJE en paso',i,flush=True); s.toca(128,175,60); s.t(400); s.k('b',4,40); s.t(200)
        if c>=4: break
print('TOTAL',c,'en',i,flush=True); s.foto(); s.lamina(f'{T}/an_{e}{"r" if len(sys.argv)>4 else ""}.png')
if os.environ.get('GUARDA'): s.e.savestate.save_file(f"{T}/{os.environ['GUARDA']}.st")
