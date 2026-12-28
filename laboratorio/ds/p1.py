from parche import *
# código ARM en 0x1ff8680: ldr r0,=cont; ldr r1,[r0]; add r1,#1; str r1,[r0]; ldr pc,=0x20c3e3c ; cont y relleno de 24 KB con un patrón
base=0x1ff8680
cod=w(0xe59f000c,0xe5901000,0xe2811001,0xe5801000,0xe59ff000,0,base+0x1c,0) 
# offsets: +0 ldr r0,[pc,#12]→ base+0x14; +0x10 ldr pc,[pc,#0]→ base+0x18
cod=w(0xe59f0010,0xe5901000,0xe2811001,0xe5801000,0xe3a00000,0xea000001,base+0x1c,0)
fin=w(0xee070f90,0xe12fff1e)
rell=fin+bytes((i*7+3)&255 for i in range(0x6000)); a=bytearray(ampliar(A9,cod+rell,base))
o=0xc435c; a[o:o+4]=w(0xea000000|(((base-0x20c435c-8)>>2)&0xffffff))
# iniciales cambiados: Eevee, Riolu, Gible (overlay 78)
v=bytearray(OV[78].data); v[0x1bc0:0x1bcc]=w(133,447,443)
open('/tmp/pt_prueba.nds','wb').write(montar(bytes(a),{78:bytes(v)})); print(hex(len(a)))
