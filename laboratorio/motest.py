import sys
from pyboy import PyBoy
pb=PyBoy(sys.argv[1], window='null', sound_emulated=False)
for i in range(900): pb.tick()
M=pb.memory; T=0xc200
def prueba(especies, movs, mov):
    M[0xdcd7]=len(especies)
    for k,s in enumerate(especies): M[0xdcd8+k]=s
    M[0xdcd8+len(especies)]=0xff
    for k in range(6):
        for j in range(4): M[0xdce1+k*0x30+j]=0
    for k,ms in enumerate(movs):
        for j,m in enumerate(ms): M[0xdce1+k*0x30+j]=m
    M[0xd108]=0x55; M[0xd109]=0x77
    code=[0x16,mov,0x21,0x10,0x47,0x3e,3,0xcf,0x18,0xfe]
    for k,bb in enumerate(code): M[T+k]=bb
    pb.register_file.PC=T
    for f in range(30):
        pb.tick()
        if pb.register_file.PC==T+8: break
    return ('no' if pb.register_file.F & 0x10 else f'sí, Pokémon {M[0xd109]}'), hex(M[0xd108])
print('Pikachu, Surf:', prueba([0x19],[[0x54]],0x39))
print('Pikachu+Lapras, Surf:', prueba([0x19,0x83],[[0x54],[0x2d]],0x39))
print('Pikachu (sabe Corte?) +Bulbasaur, Corte:', prueba([0x19,0x01],[[0x0f],[0x21]],0x0f))
print('Geodude, Fuerza:', prueba([0x4a],[[0x21]],0x46))
print('Magikarp, Golpe Cabeza:', prueba([0x81],[[0x96]],0x1d))
pb.stop(save=False)
