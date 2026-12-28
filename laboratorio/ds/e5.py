# busca el equipo en memoria: PID/OT de un Pokémon recién dado (compara la RAM antes y después)
import sys; from emu import *
s=E(sys.argv[1],'/tmp/pt_hab.st'); rd=lambda:bytes(s.m.unsigned[0x2270000:0x2400000])
s.t(60); a=rd(); s.k('up',1,20,8); s.k('a',1,200); b=rd()
import struct
base=s.r32(0x2101f20) if 0 else 0
r=[i for i in range(0,len(a),4) if a[i:i+4]!=b[i:i+4]]; print(len(r),[hex(0x2270000+i) for i in r[:3]])
# grupo: 6 (máx) , n
for i in range(0,len(b)-8,4):
    if b[i:i+4]==b'\x06\0\0\0' and b[i+4:i+8] in(b'\1\0\0\0',b'\2\0\0\0') and a[i+4:i+8]==b'\0\0\0\0' and a[i:i+4]==b'\x06\0\0\0': print('equipo',hex(0x2270000+i),b[i+4])
