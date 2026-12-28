from lab2 import *
f=con('/tmp/ssh/hack.nds',mon(447,60)+salto(33,660,398,2)+FIN,'/tmp/ssh/c_sal.nds'); s=frio(f); s.S.clear(); s.t(420); s.foto()
for i in range(30):
    for k in ('left','right','up','down'): s.t(40,K[k])
    if i%4==0: s.foto()
s.hoja('/tmp/ssh/c_sal.png',8)
