import sys; from lab import *
q=sys.argv[1]; ini=mon(150,60)+h(293)
from subprocess import run
EXT={'hierba':ini+salto(33,600,398),'arbol':ini+h(int(open('/tmp/hgv/op').read()),0,0,29)+salto(33,606,406,2),'safari':ini+h(447)+b'\x00\x01'+salto(357,79,100),'bichos':ini+h(30,0x993,30,0x24E,784)+b'\x01\x00'+h(785)+b'\x00'+h(0x8004,784)+b'\x01\x01'+h(30,0x996,41,0x4118,1,41,0x40f7,1)+salto(487,43,51),'lider':ini+h(213,20,0)+b'\0\0'}
B=sys.argv[2] if len(sys.argv)>2 else '/tmp/hgv/hack.nds'
f=con(B,EXT[q]+FIN,f'/tmp/hgv/{q}.nds'); s=hab(f)
s.t(400); s.foto()
if q=='arbol': s.k('left',1,40); s.k('a',10,70)
elif q=='lider': pass
else:
    for _ in range(14):
        s.k('left',1,30,30); s.k('right',1,30,30)
        if q=="safari": s.t(60,K['up'])
        if _%2: s.foto()
for i in range(10): s.t(120); s.foto(); s.k('a',1,10)
s.e.savestate.save_file(f'/tmp/hgv/{q}.st'); s.hoja(f'/tmp/hgv/{q}.png',6)
