# atajo de pruebas para Diamante y Perla: el PC, la tele… de la habitación ejecutan un guion
import sys; sys.path.insert(0,'/home/claude/tools/ds'); import ndspy.rom,ndspy.narc,struct
from arranque import *
import g3; poke=g3.poke
h=lambda *v: b''.join(struct.pack('<H',x&0xffff) for x in v)
RS='fielddata/script/scr_seq_release.narc'
def con(rom,cod,dst):
    r=ndspy.rom.NintendoDSRom(rom); n=ndspy.narc.NARC(r.getFileByName(RS)); d=bytearray(n.files[982]); E_=[]; o=0
    while d[o:o+2]!=b'\x13\xfd': o+=4; E_.append(o)
    while len(d)%4: d+=b'\0'
    pc=len(d); d+=cod
    for k in(0,1,3,5): d[4*k:4*k+4]=struct.pack('<I',pc-4*k-4)
    n.files[982]=bytes(d); r.setFileByName(RS,n.save()); open(dst,'wb').write(r.save()); return dst
def salto(m,x,z,d=0): return h(188,6,1,0,0,189,190,m,0,x,z,d,188,6,1,1,0,189)
def inicio(s):
    ordenes(s,"w900 a*6 w60"+" a w150"*11+" down*2 w20 a w200")
    for i in range(59): ordenes(s,"a w150"+(" toca:128,97 w60" if i%4==3 else ''))
