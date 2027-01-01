# v2.05: partida.py rom save teclas salida : arranque en frío con una partida
import sys,os; sys.path.insert(0,'/home/claude/dex-universal/pruebas/ds'); from emu import *; import glob,shutil
rom,sav,teclas,sal=sys.argv[1:5]; n=os.path.basename(rom)[:-4]; d=f'/root/.config/desmume/{n}.dsv'
pie=open('/root/.config/desmume/t129_diamante.dsv','rb').read()[-122:]; open(d,'wb').write(open(sav,'rb').read()+pie)
s=E(rom); s.t(2900); s.k('start',1,300); s.k('a',1,300); s.foto(); s.k('a',1,900); s.foto()
for q in teclas.split(','):
    if not q: continue
    if q[0]=='w': s.t(int(q[1:]))
    elif q[0]=='t': s.toca(*map(int,q[1:].split(':')),60)
    else: s.k({'d':'down','u':'up','a':'a','b':'b','l':'left','r':'right','x':'x'}[q[0]],int(q[1:] or 1),50)
    s.foto()
s.e.savestate.save_file(sal+'.st'); s.lamina(sal+'.png')
