import sys
from pyboy import PyBoy
pb=PyBoy(sys.argv[1], window='null', sound_emulated=False)
for i in range(900): pb.tick()
M=pb.memory; T=0xc200
M[0xdcd7]=2; M[0xdcd8]=0x19; M[0xdcd9]=0x9e; M[0xdcda]=0xff
for k,(hp,mx) in enumerate([(5,50),(0,80)]):
    b=0xdcdf+k*0x30
    M[b]=[0x19,0x9e][k]; M[b+0x22]=0; M[b+0x23]=hp; M[b+0x24]=0; M[b+0x25]=mx; M[b+0x20]=0x08  # estado: veneno
print('antes', [(M[0xdcdf+k*0x30+0x23], M[0xdcdf+k*0x30+0x20]) for k in range(2)])
a=int(sys.argv[2],16)
code=[0x21,a&255,a>>8,0x3e,3,0xcf,0x18,0xfe]
for k,bb in enumerate(code): M[T+k]=bb
pb.register_file.PC=T
for f in range(40): pb.tick()
print('después', [(M[0xdcdf+k*0x30+0x23], M[0xdcdf+k*0x30+0x20]) for k in range(2)])
pb.stop(save=False)
