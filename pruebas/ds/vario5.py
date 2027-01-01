# v2.03: 5.ª generación en DeSmuME: equipo regalado y salvajes. uso: vario5.py nombre encuentros (tras arma.py o arma2.py)
from emu import *; import sys,struct; import numpy as np
T=os.environ.get('T','/tmp/nb2'); nom,n=sys.argv[1:3]; s=E(f'{T}/L_{nom}.nds',f'{T}/L_{nom}.st')
O=[(0,1,2,3),(0,1,3,2),(0,2,1,3),(0,3,1,2),(0,2,3,1),(0,3,2,1),(1,0,2,3),(1,0,3,2),(2,0,1,3),(3,0,1,2),(2,0,3,1),(3,0,2,1),(1,2,0,3),(1,3,0,2),(2,1,0,3),(3,1,0,2),(2,3,0,1),(3,2,0,1),(1,2,3,0),(1,3,2,0),(2,1,3,0),(3,1,2,0),(2,3,1,0),(3,2,1,0)]
def lista():
    m=bytes(s.m.unsigned[0x2200000:0x2400000]); r={}
    for i in range(0,len(m)-236,4):
        pid,z,ck=struct.unpack_from('<IHH',m,i)
        if not pid or z not in(0,4) or not ck: continue
        x=ck; D=[]
        for v in struct.unpack_from('<64H',m,i+8): x=(x*0x41c64e6d+0x6073)&0xffffffff; D.append(v^(x>>16))
        if sum(D)&0xffff!=ck: continue
        A=D[16*O[((pid&0x3e000)>>13)%24][0]:]; t=A[2]|A[3]<<16
        if 0<A[0]<650: r[pid]=(A[0],t,((pid^pid>>16^t^t>>16)&0xffff)<8)
    return r
s.t(60); s.foto(); L=lista(); print('equipo',[(hex(p),*v) for p,v in L.items()]); osc=lambda: np.asarray(s.e.screenshot().convert('L').crop((0,0,256,192))).mean(); tot=var=0
s.e.savestate.save_file(f'{T}/_v.st')
for k in range(int(n)):
    s.e.savestate.load_file(f'{T}/_v.st'); s.t(5+17*k); ok=False
    for i in range(120):
        s.k('right' if i%2 else 'left',1,6,26)
        if i%3==2 and len(lista())!=len(L): ok=True; break
    if not ok: print('sin encuentro'); s.foto(); continue
    s.t(560); 
    if k<7: s.foto()
    N=[(hex(p),*v) for p,v in lista().items() if p not in L]; tot+=len(N); var+=sum(x[3] for x in N); print(k,N)
print('salvajes',tot,'variocolor',var); s.lamina(f'{T}/v_{nom}.png')
