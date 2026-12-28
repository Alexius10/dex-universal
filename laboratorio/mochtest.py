import sys
from pyboy import PyBoy
pb=PyBoy(sys.argv[1], window='null', sound_emulated=False)
for i in range(900): pb.tick()
M=pb.memory; T=0xc200
for k in range(8): M[0xd8bc+k]=0x55
code=[0x21,0x00,0x5c,0x3e,1,0xcf,0x18,0xfe]
for k,bb in enumerate(code): M[T+k]=bb
pb.register_file.PC=T
for f in range(60): pb.tick()
print('clave:', [hex(M[0xd8bc+k]) for k in range(5)], '| objetos:', [hex(M[0xd892+k]) for k in range(3)], '| PC (Poción):', [hex(M[0xd8f1+k]) for k in range(4)], 'PC=', hex(pb.register_file.PC))
pb.stop(save=False)
