import sys
d=open(sys.argv[1],'rb').read()
ck=sum(d[0x2009:0x2B83])&0xFFFF; print('checksum ok' if ck==d[0x2D0D]|d[0x2D0E]<<8 else f'checksum {ck:04x} vs {d[0x2D0E]:02x}{d[0x2D0D]:02x}')
ck2=sum(d[0x1209:0x1D83])&0xFFFF; print('copia ok' if ck2==d[0x1F0D]|d[0x1F0E]<<8 else 'copia distinta')
def txt(b):
    s=''
    for c in b:
        if c==0x50: break
        s+=chr(c-0x80+ord('A')) if 0x80<=c<=0x99 else chr(c-0xA0+ord('a')) if 0xA0<=c<=0xB9 else chr(c-0xF6+ord('0')) if 0xF6<=c<=0xFF else '?'
    return s
print('nombre', txt(d[0x200B:0x2016]), 'rival', txt(d[0x2021:0x202c]))
print('tiempo', d[0x2054]|d[0x2053]<<8, 'h', d[0x2055],'min')
print('dinero', int.from_bytes(d[0x23DC:0x23DF],'big'), 'medallas johto', bin(d[0x23E5]), 'kanto', bin(d[0x23E6]))
for nom,o in [('objetos',0x2420),('clave',0x244A),('balls',0x2465)]:
    n=d[o]
    if nom=='clave': print(nom, [hex(x) for x in d[o+1:o+1+n]])
    else: print(nom, [(hex(d[o+1+2*i]),d[o+2+2*i]) for i in range(n)])
o=0x2865; n=d[o]; print('equipo', n, [hex(x) for x in d[o+1:o+1+n]])
for i in range(n):
    p=o+8+48*i
    print(' ', hex(d[p]), 'nv', d[p+31], 'objeto', hex(d[p+1]), 'movs', [hex(x) for x in d[p+2:p+6]], 'mote', txt(d[o+8+48*6+11*6+11*i:o+8+48*6+11*6+11*i+11]))
print('mapa', d[0x2869-6], 'grupo/num en', hex(d[0x2868-0x2865+0x2865]))
