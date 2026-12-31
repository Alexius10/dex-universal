# obe.py nombre estado: cambia el n.º de ID del jugador (el Pokémon pasa a ser «de otro») y lucha
import sys; from emu import *
T='/tmp/nb2'; n,e,v=sys.argv[1:4]; s=E(f'{T}/L_{n}.nds',f'{T}/{e}.st')
m=bytes(s.m.unsigned[0x2000000:0x2400000]); nom='AAAAAAA'.encode('utf-16le')
k=-1; C=[]
while (k:=m.find(nom,k+1))>=0: C.append(k)
print(len(C),[hex(0x2000000+c) for c in C],[m[c:c+28].hex() for c in C][:8])
if v!='mira':
    for c in C:
        if m[c+0x10:c+0x14]!=b'\0'*4 and m[c+14:c+16]==b'\xff\xff': s.m.write_long(0x2000000+c+16,0x12345678); print('cambiado',hex(0x2000000+c))
for i in range(int(sys.argv[4]) if len(sys.argv)>4 else 0):
    s.k('b',1,30); s.k('a',1,45); s.k('a',1,150); s.foto(); s.t(150); s.foto(); s.k('b',2,40)
s.lamina(f'{T}/x_{n}.png')
