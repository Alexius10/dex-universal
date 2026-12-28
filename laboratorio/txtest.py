import sys
from pyboy import PyBoy
pb=PyBoy(sys.argv[1], window='null', sound_emulated=False)
for i in range(1500): pb.tick()
for k in range(6):
    pb.button('start'); 
    for i in range(120): pb.tick()
print(sys.argv[1].split('/')[-1], 'wOptions', hex(pb.memory[0xcfcc]))
pb.stop(save=False)
