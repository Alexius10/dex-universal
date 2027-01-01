# v2.03: llama a la función del juego que crea un Pokémon (CreateBoxMon) dentro de un volcado de memoria real y cuenta variocolores.
# uso: python3 vario3uni.py rom.gba estado.st N [veces]
import sys,struct,subprocess,re,random
from unicorn import *; from unicorn.arm_const import *
G='/home/claude/dex-universal/laboratorio/gba/gbarun'; rom,st,N=sys.argv[1],sys.argv[2],int(sys.argv[3]); veces=int(sys.argv[4]) if len(sys.argv)>4 else 3000
d=open(rom,'rb').read(); m=re.search(re.escape(bytes.fromhex('504601 2802d1 1398 0690'.replace(' ',''))),d); f=d.rfind(bytes.fromhex('f0b557464e464546e0b488b0'),0,m.start()); assert f>0
subprocess.run([G,rom,'load',st,'dump','2000000','262144','/tmp/_ew','dump','3000000','32768','/tmp/_iw'],capture_output=True)
u=Uc(UC_ARCH_ARM,UC_MODE_THUMB); u.mem_map(0x8000000,0x2000000); u.mem_write(0x8000000,d); u.mem_map(0x2000000,0x40000); u.mem_write(0x2000000,open('/tmp/_ew','rb').read()); u.mem_map(0x3000000,0x8000); u.mem_write(0x3000000,open('/tmp/_iw','rb').read()); u.mem_map(0,0x1000); u.mem_map(0x4000000,0x1000)
def swi(u,n,_):
    raise Exception('swi')
u.hook_add(UC_HOOK_INTR,swi); random.seed(5)
def crea(especie,fijo,pid,tipo,otid):
    sp=0x3007000; u.mem_write(sp,struct.pack('<4I',fijo,pid,tipo,otid)); u.reg_write(UC_ARM_REG_SP,sp)
    for r,v in zip((UC_ARM_REG_R0,UC_ARM_REG_R1,UC_ARM_REG_R2,UC_ARM_REG_R3),(0x203F000,especie,20,32)): u.reg_write(r,v)
    u.reg_write(UC_ARM_REG_LR,0x8000001|0xfe0); guard=[0x11*k for k in range(1,9)]
    for r,v in zip(range(UC_ARM_REG_R4,UC_ARM_REG_R4+8),guard): u.reg_write(r,v)
    u.emu_start((0x8000000+f)|1,0x8000fe0); assert [u.reg_read(r) for r in range(UC_ARM_REG_R4,UC_ARM_REG_R4+8)]==guard and u.reg_read(UC_ARM_REG_SP)==sp
    b=bytes(u.mem_read(0x203F000,80)); p,t=struct.unpack('<II',b[:8]); w=b''.join(struct.pack('<I',x^p^t) for x in struct.unpack('<12I',b[32:80])); assert sum(struct.unpack('<24H',w))&0xffff==struct.unpack('<H',b[28:30])[0],'suma'
    ORD='GAEM GAME GEAM GEMA GMAE GMEA AGEM AGME AEGM AEMG AMGE AMEG EGAM EGMA EAGM EAMG EMGA EMAG MGAE MGEA MAGE MAEG MEGA MEAG'.split()[p%24]; assert struct.unpack_from('<H',w,12*ORD.index('G'))[0]==especie,'especie'
    return p,t
S=lambda p,t:((p^p>>16^t^t>>16)&0xffff)<8; let=lambda p:((p>>24&3)<<6|(p>>16&3)<<4|(p>>8&3)<<2|p&3)%28
jug=crea(25,0,0,0,0)[1]; azar=lambda:random.getrandbits(32); mal=0
T=0 if not N else 65536 if N==1 else 8 if N==4096 else 65536//N-8
def esperado(p): h=((p^p>>15)*0x9e3779b1&0xffffffff)>>16; return h<T
a=[crea(25,0,0,0,0) for _ in range(veces)]; n1=sum(S(*x) for x in a)
cam=0
for k in range(veces):
    p=azar(); q,t=crea(25,1,p,0,0); e=esperado(p) and not S(p,t); cam+=e
    if t!=jug or (q!=p)!=e or (e and not(S(q,t) and q%25==p%25 and (q^p)&255==0)) or crea(25,1,q,0,0)[0]!=q: mal+=1
for k in range(veces//5):
    p=azar(); q,t=crea(201,1,p,0,0); mal+=q%25!=p%25 or let(p)!=let(q) or (esperado(p) and not S(q,t))
    o=azar(); q=crea(25,1,p,1,o); mal+=q!=(p,o); q=crea(25,1,p,2,0); mal+=q[0]!=p or S(*q)
print(rom,'N',N,'al azar: %d de %d'%(n1,veces),'| con número fijo, cambiados',cam,'| fallos',mal); sys.exit(bool(mal))
