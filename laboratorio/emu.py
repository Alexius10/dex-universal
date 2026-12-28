import sys, os
from desmume.emulator import DeSmuME, SCREEN_WIDTH, SCREEN_HEIGHT
rom=sys.argv[1]; frames=int(sys.argv[2]); out=sys.argv[3]
e=DeSmuME()
e.open(rom)
e.volume_set(0)
for i in range(frames):
    e.cycle(with_joystick=False)
img=e.screenshot(); img.save(out); print('ok', img.size)
