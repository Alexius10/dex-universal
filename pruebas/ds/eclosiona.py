# ec4.py rom estado salida n dirA dirB [preparacion]: anda de un lado a otro hasta que nazcan n Huevos (en negro = escena)
import sys; sys.path.insert(0,'/home/claude/dex-universal/pruebas/ds'); from emu import *; import numpy as np
rom,est,sal,n,A,B=sys.argv[1:7]; s=E(rom,est); s.t(10)
for q in (sys.argv[7].split(',') if len(sys.argv)>7 else []):
    if q[0]=='w': s.t(int(q[1:]))
    elif q[0]=='m': s.t(int(q[2:])*16,K[{'d':'down','u':'up','l':'left','r':'right'}[q[1]]]); s.t(20)
    else: s.k({'d':'down','u':'up','a':'a','b':'b','l':'left','r':'right','x':'x'}[q[0]],int(q[1:] or 1),60)
s.foto()
for v in range(int(n)):
    p=0; ref=None
    while p<1100:
        for d in (A,B):
            for q in range(3): s.t(16,K[d]); p+=1
        s.t(8); im=np.asarray(s.e.screenshot().convert('RGB')).astype(int)
        caja=im[150:186,16:240].sum(2); 
        if (caja>660).mean()>.6 or im[:192].std()<8: break
    print('HUEVO',v+1,'pasos',p); s.foto()
    for i in range(34): s.k('b',1,60); i%6 or s.foto()
s.e.savestate.save_file(sal+'.st'); s.lamina(sal+'.png',8)
