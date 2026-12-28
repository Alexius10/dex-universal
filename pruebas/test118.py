# v1.63: Guardería con límite de nivel en 3.ª gen: ejecuta el código del juego (unicorn) con un Pokémon de nivel 4 y 5000 pasos
import subprocess,struct,sys
from unicorn import *
from unicorn.arm_const import *
mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
R='/home/claude/roms/'; J={'fr':'fr/pkrofu.gba','vh':'vh.gba','e':'em/ind-pes.gba','rubi':'rs/rubi.gba','zafiro':'rs/zafiro.gba'}
js="""import fs from 'node:fs'; import {leer,escribir} from '/home/claude/pruebas/base.mjs';
for(const [g,f] of Object.entries(%s)){const r0=new Uint8Array(fs.readFileSync('%s'+f)),b=await leer(r0),e=structuredClone(b);e.reglas.parches_gba={limite:true,topes:{}};const w=escribir(r0,b,e);fs.writeFileSync('/tmp/t118_'+g+'.gba',new Uint8Array(w.rom));console.log(g,Object.keys(b.indices_juego.especies).length,b.reglas.x??'',w.noAplicados.length)}"""%(repr(J),R)
open('/tmp/t118.mjs','w').write(js); print(subprocess.run(['node','/tmp/t118.mjs'],capture_output=True,text=True).stdout)
def bl(d,o):
    h,h2=struct.unpack('<HH',d[o:o+4])
    if h>>11!=0x1e or h2>>11!=0x1f: return None
    v=((h&0x7ff)<<12)|((h2&0x7ff)<<1); v-=(v&0x400000)<<1; return o+4+v
def busca(d,p): 
    r=[o for o in range(0x8000,0x200000,2) if d[o:o+6]==p and bl(d,o+6) is not None and d[o+10:o+12]==b'\x68\x46' and bl(d,o+12) is not None]; assert len(r)==1,(p,r); return r[0]
def maq(d):
    u=Uc(UC_ARCH_ARM,UC_MODE_THUMB)
    for a,n in((0,0x4000),(0x2000000,0x40000),(0x3000000,0x8000),(0x4000000,0x1000),(0x8000000,0x2000000)): u.mem_map(a,n)
    u.mem_write(0x8000000,d); return u
def caja(esp,exp):
    g=struct.pack('<HHIBBH',esp,0,exp,0,0,0)+bytes(36); ck=sum(struct.unpack('<24H',g))&0xffff
    return bytes(18)+b'\x05\x02'+bytes(8)+struct.pack('<HH',ck,0)+g
for g,f in J.items():
    d0=open(R+f,'rb').read(); d1=open(f'/tmp/t118_{g}.gba','rb').read()
    a=busca(d0,bytes.fromhex('19aa68461921')); b=busca(d0,bytes.fromhex('14aa68461921')); ini=b
    while d0[ini:ini+2]!=b'\x30\xb5': ini-=2
    SP=0x3007000; r={}
    for q,d in((0,d0),(1,d1)):
        for nv,exp,pasos in((4,64,5000),(4,64,20),(9,729,300)):   # Rattata: crecimiento medio (nivel³)
            u=maq(d); u.mem_write(0x2001000,caja(19,exp)); u.reg_write(UC_ARM_REG_SP,SP); u.reg_write(UC_ARM_REG_R0,0x2001000); u.reg_write(UC_ARM_REG_R1,pasos); u.reg_write(UC_ARM_REG_LR,0x9ffff01)
            for x,v in((UC_ARM_REG_R4,44),(UC_ARM_REG_R5,55),(UC_ARM_REG_R6,66),(UC_ARM_REG_R7,77)): u.reg_write(x,v)
            u.emu_start(0x8000000+ini|1,0x9ffff00,count=400000); lv=u.reg_read(UC_ARM_REG_R0)
            ok([u.reg_read(x) for x in(UC_ARM_REG_R4,UC_ARM_REG_R5,UC_ARM_REG_R6,UC_ARM_REG_R7,UC_ARM_REG_SP)]==[44,55,66,77,SP],f'{g} registros intactos') if q else None
            # al recogerlo: la suma, justo antes de poner los movimientos nuevos
            u=maq(d); u.mem_write(SP,caja(19,exp)+bytes(4)+bytes([nv])+bytes(15)); u.mem_write(SP+0x64,struct.pack('<I',exp+pasos)); u.reg_write(UC_ARM_REG_SP,SP); u.reg_write(UC_ARM_REG_R7,77); u.reg_write(UC_ARM_REG_R4,44); u.reg_write(UC_ARM_REG_R5,55)
            u.emu_start(0x8000000+a|1,0x8000000+a+10,count=400000); e2=struct.unpack('<I',u.mem_read(SP+36,4))[0]; ok(u.reg_read(UC_ARM_REG_PC)==0x8000000+a+10 and u.reg_read(UC_ARM_REG_SP)==SP and u.reg_read(UC_ARM_REG_R7)==77 and u.reg_read(UC_ARM_REG_R5)==55,f'{g} {q} vuelve a su sitio')
            r[q,nv,pasos]=(lv,e2)
    print(g,r)
    ok(r[0,4,5000]==(17,5064),f'{g} original: nivel 17'); ok(r[1,4,5000]==(5,125),f'{g} con límite 5: nivel 5 y experiencia 125'); ok(r[1,4,20]==r[0,4,20]==(4,84),f'{g} pocos pasos: igual'); ok(r[1,9,300]==(9,729),f'{g} ya por encima: no baja ni sube')
print('FALLOS',mal); sys.exit(1 if mal else 0)
