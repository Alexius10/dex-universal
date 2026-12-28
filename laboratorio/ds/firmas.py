# comprueba la tabla de resúmenes (HMAC-SHA1 por sector) que llevan los juegos de DS mejorados para DSi
import struct,sys,hmac,hashlib,collections
KEY=bytes.fromhex('2106C0DEBA98CE3FA692E39D46F2ED0176E3CC08562363FACAD4ECDF9A6278348F6D633CFE22CA9220889723D2CFAEC232678DFECA836498ACFD3E3787465824')
d=open(sys.argv[1],'rb').read(); I=lambda o: struct.unpack_from('<I',d,o)[0]
no,nl,to,tl,so,sl,bo,bl,ss,bc=[I(0x1e0+4*i) for i in range(10)]; ss=ss or 0x400; bc=bc or 32; print('sector',ss,'por bloque',bc,hex(I(0x208)))
H=lambda b: hmac.new(KEY,b,hashlib.sha1).digest(); base=hmac.new(KEY,b'',hashlib.sha1)
bad=[];n=0
for reg,(o,l) in (('DS',(no,nl)),('DSi',(to,tl))):
    for a in range(o,o+l,ss):
        h=base.copy();h.update(d[a:a+ss])
        if h.digest()!=d[so+20*n:so+20*n+20]: bad.append(a)
        n+=1
print('sectores',n,'mal',len(bad),[hex(x) for x in bad[:12]], 'última',hex(bad[-1]) if bad else '')
bb=0;m=0
for a in range(so,so+sl,20*bc):
    if H(d[a:a+20*bc])!=d[bo+20*m:bo+20*m+20]: bb+=1
    m+=1
print('bloques',m,'mal',bb)
if any(d[0x328:0x33c]): print('maestro', H(d[bo:bo+bl])==d[0x328:0x33c])
