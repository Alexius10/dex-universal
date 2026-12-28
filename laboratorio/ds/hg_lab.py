import sys; sys.path.insert(0,'/home/claude/tools/ds'); from arranque import *; import ndspy.rom,ndspy.narc,struct
h=lambda *v: b''.join(struct.pack('<H',x&0xffff) for x in v)
RES=0x800C
def con(rom,cod,dst):
    r=ndspy.rom.NintendoDSRom.fromFile(rom); n=ndspy.narc.NARC(r.getFileByName('a/0/1/2')); d=bytearray(n.files[846]); pc=len(d); d+=h(609,96)+cod
    d[0:4]=struct.pack('<I',pc-4); n.files[846]=bytes(d); r.setFileByName('a/0/1/2',n.save()); open(dst,'wb').write(r.save()); return dst
FIN=h(97,2)
def salto(m,x,z,d=0): return h(174,6,1,0,0,175,176,m,0,x,z,d,174,6,1,1,0,175)
def mon(e,n): return h(137,e,n,0,0,0,RES)
def hab(rom,vuelta=0):
    s=E(rom,'/tmp/hgv/i2.st')
    for i in range(40): s.k('a',1,70)
    s.t(120); s.k('up',2,30,16); s.t(30); s.foto(); s.k('a',1,60); s.foto(); return s
