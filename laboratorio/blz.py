import struct
def descomprimir(d, estricto=False):
    n=len(d); extra=struct.unpack_from('<I',d,n-4)[0]
    if extra==0: return d
    cab=d[n-5]; comp=struct.unpack_from('<I',d,n-8)[0]&0xFFFFFF
    if cab<8 or cab>0x20 or comp>n: raise ValueError('cabecera')
    pase=n-comp; src=d[pase:pase+comp-cab]; L=n+extra-pase; out=bytearray(L)
    w=r=0; F=len(src); flag=0; mask=1
    while w<L:
        if mask==1: flag=src[F-1-r]; r+=1; mask=0x80
        else: mask>>=1
        if flag&mask:
            b1=src[F-1-r]; b2=src[F-2-r]; r+=2
            ln=(b1>>4)+3; disp=(((b1&0xF)<<8)|b2)+3
            if disp>w: disp=2
            idx=w-disp
            for _ in range(ln):
                if w>=L: break
                out[L-1-w]=out[L-1-idx]; idx+=1; w+=1
        else:
            out[L-1-w]=src[F-1-r]; r+=1; w+=1
    return bytes(d[:pase])+bytes(out)
