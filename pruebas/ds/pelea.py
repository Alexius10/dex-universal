# pelea.py nombre estado vueltas guarda [teclas al final]
import sys,os; from emu import *
T='/tmp/nb2'; n,e,v,g=sys.argv[1:5]; s=E(f'{T}/L_{n}.nds',f'{T}/{e}.st')
for q in filter(None,os.environ.get('PARCHE','').split(',')): s.m.write_short(*(int(x,16) for x in q.split(':'))) # PARCHE=dir:valor,… (16 bits, en hexadecimal): cambia la memoria al cargar
for i in range(int(v)):
    s.k('a',1,45); s.foto(); s.k('a',1,170); s.foto(); s.t(150); s.foto(); s.k('b',1,60); s.foto(); s.k('b',2,40)
for q in (sys.argv[5].split(',') if len(sys.argv)>5 else []):
    if q[0]=='w': s.t(int(q[1:]))
    elif q[0]=='t': s.toca(*map(int,q[1:].split(':')),60)
    else: s.k({'d':'down','u':'up','a':'a','b':'b','l':'left','r':'right','x':'x','S':'select'}[q[0]],int(q[1:] or 1),50)
    s.foto()
s.lamina(f'{T}/x_{n}.png'); s.e.savestate.save_file(f'{T}/{g}.st')
