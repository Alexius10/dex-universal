# camina.py nombre teclas n cada: teclas primero (como paso.py) y luego A n veces con una captura cada «cada»
from emu import *; import sys
T=os.environ.get('T','/tmp/nb'); nom,tec,n,c=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); s=E(f'{T}/L_{nom}.nds',f'{T}/L_{nom}.st'); N={'x':'x','a':'a','b':'b','y':'y','u':'up','d':'down','l':'left','r':'right','s':'start'}; g=s.m.register_arm9
def cb(a,z): print(nom,'COMBATE tipo',g.r2,'compañero',g.r3,'rivales',s.r32(g.sp),s.r32(g.sp+4),flush=True); return 1
if os.environ.get('GAN'): s.m.register_exec(int(os.environ['GAN'],16),cb) # rutina que monta el combate: Negro 216e7c8
s.foto()
for q in tec.split(','):
    if q[0]=='w': s.t(int(q[1:]))
    elif q[0]=='t': s.toca(*map(int,q[1:].split(':')),60)
    else: s.k(N[q[0]],int(q[1:] or 1),16)
s.foto()
for i in range(n):
    s.k('a',1,50)
    if i%c==c-1: s.foto()
s.lamina(f'{T}/c_{nom}.png',10); s.e.savestate.save_file(f'{T}/c_{nom}.st')
