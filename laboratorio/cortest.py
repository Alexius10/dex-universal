import sys
from pyboy import PyBoy
pb=PyBoy(sys.argv[1], window='null', sound_emulated=False)
for i in range(900): pb.tick()
M=pb.memory; T=0xc200; vis=[]
pb.hook_register(0x20, 0x425f, lambda c: c.append(pb.register_file.A), vis)
stub=int(sys.argv[2],16)
for inp in (0x00, 0x02, 0x40|0x02, 0x40, 0x01):
    code=[0xfa,0x3e,0xd0, 0xea,0x3e,0xd0]  # placeholder
    M[0xd03e]=inp
    code=[0x21,stub&255,stub>>8,0x3e,0x20,0xcf,0x18,0xfe]
    for k,b in enumerate(code): M[T+k]=b
    vis.clear(); pb.register_file.PC=T
    for f in range(3):
        pb.tick()
        if vis: break
    print('entrada', hex(inp), '-> paso', vis[:1])
pb.stop(save=False)
