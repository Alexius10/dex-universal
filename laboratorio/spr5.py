import sys, struct, zlib
def lz11(d):
    n=d[1]|d[2]<<8|d[3]<<16; i=4
    if n==0: n=struct.unpack_from('<I',d,4)[0]; i=8
    o=bytearray()
    while len(o)<n:
        f=d[i]; i+=1
        for b in range(8):
            if len(o)>=n: break
            if not f&(0x80>>b): o.append(d[i]); i+=1; continue
            t=d[i]>>4
            if t==0: L=((d[i]&15)<<4|d[i+1]>>4)+0x11; disp=((d[i+1]&15)<<8|d[i+2])+1; i+=3
            elif t==1: L=((d[i]&15)<<12|d[i+1]<<4|d[i+2]>>4)+0x111; disp=((d[i+2]&15)<<8|d[i+3])+1; i+=4
            else: L=t+1; disp=((d[i]&15)<<8|d[i+1])+1; i+=2
            for _ in range(L): o.append(o[-disp])
    return bytes(o)
def png(w,h,rows,path):
    raw=b''.join(b'\0'+bytes(r) for r in rows)
    ch=lambda t,x: struct.pack('>I',len(x))+t+x+struct.pack('>I',zlib.crc32(t+x))
    open(path,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+ch(b'IDAT',zlib.compress(raw))+ch(b'IEND',b''))
# Sprite frontal 96x96 de Gen 5: 4 bloques OAM en mapeo 1D (64x64, 32x64, 64x32, 32x32)
BLOQUES=[(0,0,8,8),(64,0,4,8),(0,64,8,4),(64,64,4,4)]
def mapa_tiles():
    pos=[]
    for bx,by,tw,th in BLOQUES:
        for ty in range(th):
            for tx in range(tw): pos.append((bx+tx*8,by+ty*8))
    return pos
def sprite(n, k, pal_off=18):
    import struct
    from PIL import Image
    f=n.files[k*20]
    try: g=lz11(f)
    except Exception: return None
    p=n.files[k*20+pal_off]
    data=g[g.find(b'RAHC')+0x20:]
    pc=p.find(b'TTLP'); pal=[struct.unpack_from('<H',p,pc+0x18+2*q)[0] for q in range(16)]
    im=Image.new('RGBA',(96,96))
    for t,(x0,y0) in enumerate(mapa_tiles()):
        for i in range(64):
            b=data[t*32+i//2]; v=(b>>4) if i&1 else b&15
            if v: c=pal[v]; im.putpixel((x0+i%8,y0+i//8),((c&31)*255//31,(c>>5&31)*255//31,(c>>10&31)*255//31,255))
    return im
def hoja(n, ks, path, cols=16):
    from PIL import Image, ImageDraw
    out=Image.new('RGBA',(96*cols, 108*((len(ks)+cols-1)//cols)),(215,215,215,255)); d=ImageDraw.Draw(out)
    for j,k in enumerate(ks):
        im=sprite(n,k); x,y=96*(j%cols),108*(j//cols)
        if im: out.paste(im,(x,y),im)
        d.text((x+2,y+96),str(k),fill=(0,0,0,255))
    out.save(path)
