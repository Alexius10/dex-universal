import sys; from lab2 import *
q=sys.argv[1]; m=mon(447,60)+h(293)
def G(*f): return h(*[x for i in f for x in (31,i)])
SC=int(sys.argv[2],16) if len(sys.argv)>2 else 0
F=dict(zip(['clerk','steven','bill'],[int(x,16) for x in sys.argv[3:6]]))
C={'rival':(h(131,443)+mon(443,30)+h(41,SC,3)+G(0x19C)+salto(67,574,399,3),[('right',1,60)]+[('a',1,90)]*16),
'tienda':(m+h(110)+struct.pack('<I',500000)+G(F['clerk'])+salto(68,4,6,2),[('left',1,30),('a',1,100),('a',1,100),('a',1,160)]+[('down',1,40)]*9+[('b',1,60)]*7+[('up',2,40),('left',1,40),('a',1,100),('a',1,100),('a',1,160)]+[('down',1,40)]*5),
'casino':(m+h(125,444,1,RES)+h(784)+b'\x03\x00'+h(120,9999,784)+b'\x03\x01'+salto(536,12,5,2),[('left',1,30)]+[('a',1,90)]*16),
'fosil':(m+h(784)+b'\x02\x00'+h(432,0x407F,103,784)+b'\x02\x01'+salto(471,25,9,3),[('right',1,30)]+[('a',1,90)]*12),
'kanto':(m+h(41,0x4131,2)+salto(505,7,4,0),[('up',1,30)]+[('a',1,90)]*14),
'hoenn':(m+G(F['steven'])+salto(402,14,9,0),[('up',1,30)]+[('a',1,90)]*24),
'bill':(m+G(F['bill'])+salto(203,7,5,3),[('right',1,30)]+[('a',1,90)]*14),
'togepi':(m+G(0x197)+salto(157,6,9,0),[('up',1,30)]+[('a',1,90)]*12),
'suelo':(m+salto(33,654,387,0),[('up',1,30)]+[('a',1,90)]*5),
'oculto':(m+salto(33,572,391,0),[('up',1,30)]+[('a',1,90)]*5)}
C.update({'hoenn':(m+h(41,0x4130,2,41,0x40FD,1)+salto(402,14,9,0),[('up',1,30)]+[('a',1,90)]*30),
'oculto':(m+salto(123,14,10,0),[('up',1,30)]+[('a',1,90)]*5),
'clerk2':(m+h(110)+struct.pack('<I',500000)+G(F['clerk'])+salto(68,4,4,2),[('left',1,30),('a',1,100),('a',1,100),('a',1,160),('right',1,40),('down',1,40),('right',1,40),('down',1,40),('left',1,40),('right',1,40)]),
'tutor':(mon(131,40)+h(293,555,99)+salto(531,6,5,2),[('left',1,30)]+[('a',1,120)]*12),
'huevo':(m+h(784)+b'\x01\x00'+h(776)+salto(60,680,398,3),[])})

import numpy as np
r=sys.argv[6]; ROM='/tmp/hg2/hack.nds' if r=='hack' else '/home/claude/roms/ds/hgss.nds'; V=[]
def g(n,k=0):
    for i in range(n):
        s.t(1,k)
        if i%4==0: V.append(np.array(s.e.screenshot().convert('RGB')))
if q=='inicial':
    s=frio(con(ROM,salto(61,4,13)+FIN,f'/tmp/hg2/v_{r}_{q}.nds')); s.t(300); s.t(70,K['up'])
    for i in range(60): s.k('a',1,60)
    for i in range(70): s.k('b',1,50)
    s.k('right',4,20,16); s.k('up',3,30,16); g(30)
    for i in range(11): g(6,K['a']); g(100)
else:
    P={'casino':9,'fosil':8,'kanto':8}
    cod,pasos=C[q]; s=frio(con(ROM,cod+FIN,f'/tmp/hg2/v_{r}_{q}.nds')); s.t(420); g(20)
    if q=='tienda': pasos=[('left',1,30),('a',1,100),('a',1,100),('a',1,160)]+[('down',1,40)]*4
    else: pasos=pasos[:P[q]+1]
    for t,n,e in pasos: g(6,K[t]); g(e)
np.save(f'/tmp/hg2/v_{r}_{q}.npy',np.array(V)); print(q,r,len(V))
