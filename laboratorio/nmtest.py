# Prueba del límite de nivel con el código real de Cristal (PyBoy)
import sys
from pyboy import PyBoy
rom=sys.argv[1]
pb=PyBoy(rom, window='null', sound_emulated=False)
for i in range(900): pb.tick()
T=0xc200
def run(code, regs={}, mem={}):
    for k,b in enumerate(code+[0x18,0xfe]): pb.memory[T+k]=b
    for a,v in mem.items(): pb.memory[a]=v
    rf=pb.register_file; rf.PC=T
    for k,v in regs.items(): setattr(rf,k,v)
    for f in range(60):
        pb.tick()
        if pb.register_file.PC==T+len(code): return True
    return False
FLAG=0xda72+1213//8; BIT=1<<(1213%8)
def estado(falkner, johto, kanto):
    pb.memory[FLAG]=(pb.memory[FLAG]&~BIT)|(BIT if falkner else 0); pb.memory[0xd857]=johto; pb.memory[0xd858]=kanto
casos=[(0,0,0,9),(1,0,0,16),(1,1,0,16),(1,3,0,30),(1,3,1,77),(0,0,1,77),(0,3,0,30)]
print('-- tope (getcap por farcall) y Caramelo Raro (banco 0)')
for f,j,k,esperado in casos:
    estado(f,j,k)
    ok=run([0x21,0x04,0x7c,0x3e,0x7c,0xcf])
    cap=pb.register_file.E
    res=[]
    for lv in (esperado-1, esperado):
        pb.memory[0xc300]=lv
        run([0x21,0x00,0xc3,0xcd,0xc0,0x3f])
        res.append('sube' if pb.register_file.F & 0x10 else 'no')
        res.append(pb.register_file.A)
    print((f,j,k), 'tope', cap, 'esperado', esperado, ok, '| caramelo nv', esperado-1, res[0], 'a=',res[1], '| nv', esperado, res[2])
print('-- niveltope (CalcLevel limitado): Pidgey con 1.000.000 de exp')
for f,j,k,esperado in casos[:3]:
    estado(f,j,k)
    for lvguardado in (5, 40):
        mem={0xd10e:16, 0xd116:0x0f, 0xd117:0x42, 0xd118:0x40, 0xd12d:lvguardado}
        run([0x21,0x8e,0x7c,0x3e,0x7c,0xcf], mem=mem)
        print((f,j,k), 'nivel guardado', lvguardado, '-> d =', pb.register_file.D)
print('-- expequipo: exp del tope frente a CalcExpAtLevel directo')
estado(0,0,0)
st=0xc400
for a in range(0x30): pb.memory[st+a]=0
pb.memory[st]=16; pb.memory[st+0x1f]=7
pb.memory[0xcf60]=16  # wCurSpecies para GetBaseData
run([0xfa,0x60,0xcf,0xcd,0x40,0x38])  # call GetBaseData (species en a? se usa wCurSpecies)
run([0x01,st&255,st>>8,0x21,0x68,0x7c,0x3e,0x7c,0xcf])
e1=[pb.memory[0xffb3+i] for i in range(4)]
run([0x16,9,0x21,0x50,0x4e,0x3e,0x14,0xcf])
e2=[pb.memory[0xffb3+i] for i in range(4)]
print('expequipo nv7 tope9:', e1, '| CalcExpAtLevel(9):', e2)
pb.memory[st+0x1f]=12
run([0x01,st&255,st>>8,0x21,0x68,0x7c,0x3e,0x7c,0xcf]); e3=[pb.memory[0xffb3+i] for i in range(4)]
run([0x16,12,0x21,0x50,0x4e,0x3e,0x14,0xcf]); e4=[pb.memory[0xffb3+i] for i in range(4)]
print('expequipo nv12 (ya por encima):', e3, '| CalcExpAtLevel(12):', e4)
pb.stop(save=False)
