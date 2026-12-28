# arm.py fichero.s -> imprime hex del código Thumb (keystone), base 0
import sys, keystone
ks = keystone.Ks(keystone.KS_ARCH_ARM, keystone.KS_MODE_THUMB)
src = '\n'.join(l.split('@')[0] for l in open(sys.argv[1]).read().splitlines())
enc, n = ks.asm(src, 0)
print(bytes(enc).hex())
