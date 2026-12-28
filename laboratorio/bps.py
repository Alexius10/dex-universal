import sys, zlib
def num(p,i):
    d=0; s=1
    while True:
        x=p[i]; i+=1; d+=(x&0x7f)*s
        if x&0x80: return d,i
        s<<=7; d+=s
def aplicar(src,p):
    assert p[:4]==b'BPS1'; i=4
    ss,i=num(p,i); ts,i=num(p,i); ms,i=num(p,i); i+=ms
    out=bytearray(ts); o=0; sr=0; tr=0
    end=len(p)-12
    while i<end:
        d,i=num(p,i); a=d&3; L=(d>>2)+1
        if a==0: out[o:o+L]=src[o:o+L]; o+=L
        elif a==1: out[o:o+L]=p[i:i+L]; i+=L; o+=L
        elif a==2:
            d,i=num(p,i); sr+=(-1 if d&1 else 1)*(d>>1)
            out[o:o+L]=src[sr:sr+L]; sr+=L; o+=L
        else:
            d,i=num(p,i); tr+=(-1 if d&1 else 1)*(d>>1)
            for k in range(L): out[o]=out[tr]; o+=1; tr+=1
    cs=int.from_bytes(p[-12:-8],'little'); ct=int.from_bytes(p[-8:-4],'little'); cp=int.from_bytes(p[-4:],'little')
    assert zlib.crc32(src)==cs,'crc origen'; assert zlib.crc32(bytes(out))==ct,'crc destino'; assert zlib.crc32(p[:-4])==cp,'crc parche'
    return bytes(out)
if __name__=='__main__':
    src=open(sys.argv[1],'rb').read(); p=open(sys.argv[2],'rb').read()
    out=aplicar(src,p); print('igual al esperado:', out==open(sys.argv[3],'rb').read())
