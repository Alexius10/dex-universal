# v2.03: 5.ª generación: llama a la función del juego que inventa el número de un Pokémon, a la del número al azar y (Negro y Blanco) a la del Huevo, con el código ya cambiado.
# uso: python3 vario5uni.py <prefijo de ex.mjs/all5.mjs: arm9.bin y overlays> N [campo.bin dirección]
import sys,struct,random,re; from unicorn import *; from unicorn.arm_const import *
pre,N=sys.argv[1],int(sys.argv[2]); B=0x2004000; a=open(pre+'_arm9.bin','rb').read(); R=random.Random(4); u32=lambda d,o:struct.unpack_from('<I',d,o)[0]
def bl(d,o,ram):
    x,y=struct.unpack_from('<HH',d,o); assert x>>11==0x1e and y>>11==0x1f; v=((x&0x7ff)<<12)|((y&0x7ff)<<1); v-=0x800000 if v&0x400000 else 0; return ram+o+4+v
def uno(d,p): r=[m.start() for m in re.finditer(p,d,re.S)]; assert len(r)==1,(p,r); return r[0]
# trozos que se copian a la ITCM
m=next(i for i in range(0,0x4000,4) if a[i:i+4]==bytes.fromhex('2106c0de') and a[i+4:i+8]==bytes.fromhex('dec00621'))-28; ini,fin,dat=(u32(a,m+k)-B for k in(0,4,8)); u=Uc(UC_ARCH_ARM,UC_MODE_THUMB); u.mem_map(0x2000000,0x400000); u.mem_write(B,a[:dat]); u.mem_map(0x1ff8000,0x8000); u.mem_map(0x27e0000-0x20000+0x1000000,0x10000); q=dat
for o in range(ini,fin,16):
    d_,t,_,_=struct.unpack_from('<4I',a,o)
    if 0x1ff8000<=d_<0x2000000: u.mem_write(d_,a[q:q+t])
    q+=t
E_=lambda s:re.escape(bytes.fromhex(s.replace(' ','')))
fG=uno(a,E_('f8b51d1c061c0c1c0092022d')); fin_=uno(a,E_('01200699 0004221c 0240 0904 8a42 00d0 4440'))+18; z=uno(a,E_('084308d10020')+b'....'+E_('0a9000200b90'))+6
rnd=None; azar=bl(a,fG+0x10,B) ; SP=0x2300000; FIN=0x2200000; pila=0x23f0000-0x1000
def hook(u,ad,sz,_):
    if ad==azar: n=u.reg_read(UC_ARM_REG_R0); u.reg_write(UC_ARM_REG_R0,R.getrandbits(32) if n==0 else R.randrange(n)); u.reg_write(UC_ARM_REG_PC,u.reg_read(UC_ARM_REG_LR))
u.hook_add(UC_HOOK_CODE,hook,begin=azar,end=azar+1)
def llama(f,regs,pilas=(),hasta=FIN):
    u.mem_write(pila,struct.pack('<%dI'%max(1,len(pilas)),*(pilas or (0,)))); u.reg_write(UC_ARM_REG_SP,pila)
    for r,v in zip((UC_ARM_REG_R0,UC_ARM_REG_R1,UC_ARM_REG_R2,UC_ARM_REG_R3),regs): u.reg_write(r,v)
    for k in range(8): u.reg_write(UC_ARM_REG_R4+k,0x100+k)
    u.reg_write(UC_ARM_REG_LR,hasta|1); u.emu_start(f|1,hasta); assert u.reg_read(UC_ARM_REG_SP)==pila and [u.reg_read(UC_ARM_REG_R4+k) for k in range(8)]==[0x100+k for k in range(8)]; return u.reg_read(UC_ARM_REG_R0)
S=lambda p,t:((p^p>>16^t^t>>16)&0xffff)<8; mal=0; V=12000
n=0
for k in range(V): # modo 2: al azar; sexo «cualquiera» (2) para no abrir archivos
    t=R.getrandbits(32); hab=k&1; p=llama(B+fG,(t,25,0,2),(hab,2)); n+=S(p,t); mal+=(p>>16&1)!=hab
sh0=sum(S(llama(B+fG,(t,25,0,2),(k&1,0)),t) for k in range(3000) for t in [R.getrandbits(32)]); sh1=sum(S(llama(B+fG,(t,25,0,2),(k&1,1)),t) for k in range(3000) for t in [R.getrandbits(32)])
print(pre,f'número inventado: {n} de {V} (esperados {V/N:.0f}); modo «nunca»: {sh0} de 3000; modo «siempre»: {sh1} de 3000')
g=bl(a,z,B); n2=0; n3=0
for k in range(V):
    t=R.getrandbits(32); u.mem_write(pila,b'\0'*64); 
    for hi in (0,0xffffffff):
        u.reg_write(UC_ARM_REG_SP,pila); u.reg_write(UC_ARM_REG_R0,0); u.reg_write(UC_ARM_REG_R4,hi); u.reg_write(UC_ARM_REG_R5,t); u.reg_write(UC_ARM_REG_LR,FIN|1); u.emu_start(g|1,FIN); p=u.reg_read(UC_ARM_REG_R0); assert u.reg_read(UC_ARM_REG_SP)==pila and u.reg_read(UC_ARM_REG_R4)==hi and u.reg_read(UC_ARM_REG_R5)==t
        if hi: n3+=S(p,t)
        else: n2+=S(p,t)
print(f'número al azar con dueño: {n2} de {V}; sin dueño conocido: {n3}')
ok=lambda x,T:abs(x-T/N)<=5*(T/N*(1-1/N))**.5+3; mal+=not ok(n,V)+(not ok(n2,V)); mal+=sh0>0 or sh1<3000 or n3>6
if len(sys.argv)>3:
    c=open(sys.argv[3],'rb').read(); ram=int(sys.argv[4],16); h=uno(c,E_('f8b5061c30680d1c0c2100220024')); i=[o for o in range(0,len(c)-4,2) if c[o:o+4] and c[o+1]>>3==0x1e and c[o+3]>>3==0x1f and 0x1ff8000<=bl(c,o,ram)<0x2000000]; e=[bl(c,o,ram) for o in i]; assert len(e)==1,e
    u.mem_write(ram&~0xfff,b'\0'*0); u.mem_write(ram+h,bytes.fromhex('7047')); n=0 # lo que hacía el juego (repetir si los padres son de otro idioma) se salta
    for k in range(V):
        t=R.getrandbits(32); p=R.getrandbits(32); u.mem_write(SP,b'\0'*0x80); u.mem_write(SP+0x30,struct.pack('<II',t,p)); llama(e[0],(0,SP,0,0)); q=u32(bytes(u.mem_read(SP,0x80)),0x34); n+=S(q,t); mal+=(q^p)&0x100ff!=0 and q!=p
    print(f'Huevo: {n} de {V}'); mal+=not ok(n,V)
print('FALLOS',mal); sys.exit(bool(mal))
