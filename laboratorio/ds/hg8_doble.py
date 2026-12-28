import sys; sys.path.insert(0,'/tmp/hg4'); from men import *
B0=S(0x11B,0x6a)+mon(149,70)+mon(143,70)+mon(121,70)+mon(130,70)+h(293)
def el(s):
    s.t(300); s.foto(); s.k('b',0,1)
    for j,d in enumerate(((),('right',),('left','down'),('right',))):
        for x in d: s.k(x,1,30)
        (s.k('a',1,90) if j else None); s.k('a',1,110); s.foto()
    s.k('up',1,30); s.k('left',1,30); s.k('a',1,90); s.k('a',1,110); s.foto(); s.k('a',1,150); s.foto()
corre('/tmp/hg7/ss_f.nds',B0+salto(265,15,6,0),[('a',1,60)]*13+[('down',1,40),('a',1,150),('a',1,150),el]+[('a',1,200)]*34,'w3',500,10)
