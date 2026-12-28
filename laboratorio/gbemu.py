import sys
from pyboy import PyBoy
rom, out, frames = sys.argv[1], sys.argv[2], int(sys.argv[3])
pb = PyBoy(rom, window='null', sound_emulated=False) if True else None
for i in range(frames):
    pb.tick()
pb.screen.image.save(out)
pb.stop(save=False)
print('ok')
