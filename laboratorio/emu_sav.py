import sys
from desmume.emulator import DeSmuME
from desmume.controls import Keys, keymask
rom, sav, out = sys.argv[1], sys.argv[2], sys.argv[3]
e = DeSmuME(); e.open(rom); e.volume_set(0)
for _ in range(60): e.cycle(with_joystick=False)
e.backup.import_file(sav)
e.reset()
def pulsar(k, n=6):
    e.input.keypad_add_key(keymask(k))
    for _ in range(n): e.cycle(with_joystick=False)
    e.input.keypad_rm_key(keymask(k))
    for _ in range(20): e.cycle(with_joystick=False)
for f in range(1500): e.cycle(with_joystick=False)
for i in range(40):
    pulsar(Keys.KEY_A if i % 2 else Keys.KEY_START)
    for _ in range(40): e.cycle(with_joystick=False)
for f in range(600): e.cycle(with_joystick=False)
e.screenshot().save(out); print('ok')
