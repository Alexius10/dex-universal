# sigue.py nombre estado teclas [guarda]: reinicia la consola con la partida guardada, elige CONTINUAR y sigue; deja T/x_nombre.png
import sys,os; from emu import *
T=os.environ.get('T','/tmp/nb2'); s=E(f'{T}/L_{sys.argv[1]}.nds',f'{T}/{sys.argv[2]}.st'); s.e.reset(); s.t(2900); s.k('start',1,300); s.k('a',1,300); s.foto(); s.k('a',1,600); s.foto()
for q in sys.argv[3].split(','):
    if q[0]=='w': s.t(int(q[1:]))
    elif q[0]=='t': s.toca(*map(int,q[1:].split(':')),60)
    else: s.k({'d':'down','u':'up','a':'a','b':'b','l':'left','r':'right','x':'x'}[q[0]],int(q[1:] or 1),50)
    s.foto()
if len(sys.argv)>4: s.e.savestate.save_file(f'{T}/{sys.argv[4]}.st')
s.lamina(f'{T}/x_{sys.argv[1]}.png')
