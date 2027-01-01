# v2.05: seguir.py rom estado teclas salida: sigue desde un estado; deja lámina y estado nuevo (mX8 = mantener 8 pasos, tX:Y = táctil, w = esperar)
import sys; sys.path.insert(0,'/home/claude/dex-universal/pruebas/ds'); from emu import *
rom,est,teclas,sal=sys.argv[1:5]; s=E(rom,est); s.t(10); M={'d':'down','u':'up','a':'a','b':'b','l':'left','r':'right','x':'x','s':'select'}
for q in teclas.split(','):
    if q[0]=='w': s.t(int(q[1:]))
    elif q[0]=='t': s.toca(*map(int,q[1:].split(':')),120)
    elif q[0]=='m': s.t(int(q[2:])*16,K[M[q[1]]]); s.t(10)   # mantiene: mu8 = 8 pasos
    else: s.k(M[q[0]],int(q[1:] or 1),50)
    s.foto()
s.e.savestate.save_file(sal+'.st'); s.lamina(sal+'.png',8)
