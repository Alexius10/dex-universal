# prueba: ampliar la ITCM con código propio, engancharlo y arrancar
from pt import *
import sys
ORIG=open('/home/claude/roms/pt/PKPLT(ES).nds','rb').read()
def crc16(d):
    c=0xffff
    for x in d:
        c^=x
        for _ in range(8): c=(c>>1)^(0xa001 if c&1 else 0)
    return c
def ampliar(a9,codigo,base=0x1ff8680):
    """devuelve arm9 nuevo con el código en ITCM a partir de base (tras lo que ya usa el juego)"""
    a=bytearray(a9); M=0xba0; ini=u32(a,M+0)-0x2000000; dat=u32(a,M+8)-0x2000000
    t=[u32(a,ini+4*k) for k in range(6)]; itcm=bytes(a[dat:dat+t[1]]); dtcm=bytes(a[dat+t[1]:dat+t[1]+t[4]])
    nue=itcm+bytes(base-t[0]-t[1])+codigo; nue+=bytes(-len(nue)%32)
    out=a[:dat]+nue+dtcm; nt=len(out); out+=w(t[0],len(nue),t[2],*t[3:])
    out[M:M+8]=w(0x2000000+nt,0x2000000+nt+24); return bytes(out)
def montar(a9,ovs={},archivos={}):
    d=bytearray(ORIG); libre=(u32(d,0x80)+0x1ff)&~0x1ff
    def pon(b):
        nonlocal libre
        o=libre; d[o:o+len(b)]=b; libre=(o+len(b)+0x1ff)&~0x1ff; return o
    if len(a9)<=0x106800-0x4000-12: o=0x4000; post=d[0x1065f8:0x106604]; d[0x4000:0x4000+len(a9)]=a9; d[0x4000+len(a9):0x4000+len(a9)+12]=post
    else: o=pon(a9+bytes(d[0x1065f8:0x106604]))
    d[0x20:0x24]=w(o); d[0x2c:0x30]=w(len(a9)); fat=u32(d,0x48)
    for i,b in {**{OV[k].fileID:v for k,v in ovs.items()},**archivos}.items():
        a,z=u32(d,fat+8*i),u32(d,fat+8*i+4); q=a if len(b)<=z-a else pon(b); d[q:q+len(b)]=b; d[fat+8*i:fat+8*i+8]=w(q,q+len(b))
    d[0x80:0x84]=w(max(u32(d,0x80),libre)); d[0x15e:0x160]=h(crc16(d[:0x15e])); return bytes(d)
