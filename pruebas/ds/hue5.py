# v2.05: lista en crudo los Pokémon del equipo que hay en la memoria. uso: hue5.py nombre [estado]
from emu import *; import sys,struct; sys.path.insert(0,'/home/claude/dex-universal/pruebas/ds')
T=os.environ.get('T','/tmp/nb2')
O=[(0,1,2,3),(0,1,3,2),(0,2,1,3),(0,3,1,2),(0,2,3,1),(0,3,2,1),(1,0,2,3),(1,0,3,2),(2,0,1,3),(3,0,1,2),(2,0,3,1),(3,0,2,1),(1,2,0,3),(1,3,0,2),(2,1,0,3),(3,1,0,2),(2,3,0,1),(3,2,0,1),(1,2,3,0),(1,3,2,0),(2,1,3,0),(3,1,2,0),(2,3,1,0),(3,2,1,0)]
def planos(m):
    r={}
    for i in range(0,len(m)-220,4):
        pid,z,ck=struct.unpack_from('<IHH',m,i)
        if not pid or z or not ck: continue
        x=ck; D=[]
        for v in struct.unpack_from('<64H',m,i+8): x=(x*0x41c64e6d+0x6073)&0xffffffff; D.append(v^(x>>16))
        if sum(D)&0xffff!=ck: continue
        o=O[((pid&0x3e000)>>13)%24]; x=pid; P=[]
        for v in struct.unpack_from('<42H',m,i+136): x=(x*0x41c64e6d+0x6073)&0xffffffff; P.append(v^(x>>16))
        b=m[i:i+8]+b''.join(struct.pack('<16H',*D[16*k:16*k+16]) for k in o)+struct.pack('<42H',*P)
        if 0<struct.unpack_from('<H',b,8)[0]<650: r[pid]=b
    return r
if __name__=='__main__':
    n=sys.argv[1]; s=E(f'{T}/L_{n}.nds',f'{T}/{sys.argv[2] if len(sys.argv)>2 else "L_"+n}.st'); s.t(30)
    for p,b in planos(bytes(s.m.unsigned[0x2200000:0x2400000])).items():
        print('---',hex(p),'especie',struct.unpack_from('<H',b,8)[0])
        for o in range(0,220,16): print('%02x'%o,b[o:o+16].hex(' '))
