# atajo general: inicial + objetos + salto a un mapa.  con_todo(rom, [órdenes extra], mapa,x,z)
from guion import *
import ndspy.rom, ndspy.narc
c=C
def guiones(rom): return [bytes(x) for x in ndspy.narc.NARC(ndspy.rom.NintendoDSRom(rom).getFileByName('fielddata/script/scr_seq.narc')).files]
def salto(m,x,z,d=0): return h(c['FADESCREEN'],6,1,0,0,c['WAITFADESCREEN'],c['WARP'],m,0,x,z,d,c['FADESCREEN'],6,1,1,0,c['WAITFADESCREEN'])
def con_todo(rom,extra,m=None,x=0,z=0):
    f=guiones(rom)[427]; o=f.find(h(c['STARTCHOOSESTARTERSCENE'],c['SAVECHOSENSTARTER'],c['RETURNTOFIELD'])); b=f.find(h(c['GIVEPOKEMON']),o)+10
    q=f.rfind(h(c['LOCKALL']),0,o); q2=f.find(h(c['WAITFADESCREEN']),q)+2
    return con_guion(rom,f[q:q2]+f[o:b]+extra+(salto(m,x,z) if m is not None else b'')+h(c['RELEASEALL'],c['END']))
def poke(e,ini=0x2200000,fin=0x2400000):
    """Pokémon en la RAM (equipo): [(especie, nivel, objeto, huevo)] a partir de su suma de control"""
    import struct
    m=bytes(e.m.unsigned[ini:fin]); r=[]
    O=[(0,1,2,3),(0,1,3,2),(0,2,1,3),(0,3,1,2),(0,2,3,1),(0,3,2,1),(1,0,2,3),(1,0,3,2),(2,0,1,3),(3,0,1,2),(2,0,3,1),(3,0,2,1),(1,2,0,3),(1,3,0,2),(2,1,0,3),(3,1,0,2),(2,3,0,1),(3,2,0,1),(1,2,3,0),(1,3,2,0),(2,1,3,0),(3,1,2,0),(2,3,1,0),(3,2,1,0)]
    for i in range(0,len(m)-236,4):
        pid,z,ck=struct.unpack('<IHH',m[i:i+8])
        if not pid or z not in(0,4) or not ck: continue
        s=ck; w_=struct.unpack('<64H',m[i+8:i+136]); D=[]
        for v in w_: s=(s*0x41c64e6d+0x6073)&0xffffffff; D.append(v^(s>>16))
        if sum(D)&0xffff!=ck: continue
        o=O[((pid&0x3e000)>>13)%24]; A=D[16*o[0]:16*o[0]+16]; B=D[16*o[1]:16*o[1]+16]
        s=pid; w2=struct.unpack('<2H',m[i+136:i+140]); n=[]
        for v in w2: s=(s*0x41c64e6d+0x6073)&0xffffffff; n.append(v^(s>>16))
        r.append((hex(ini+i),A[0],n[1] >>8 if 0 else None,'obj',A[1],'exp',A[4]|A[5]<<16,'huevo',(B[11]>>14)&1 if 1 else 0))
    return r
