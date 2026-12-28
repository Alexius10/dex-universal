import sys, struct, ndspy.rom, numpy as np
sys.path.insert(0,'/home/claude/tools'); import blz
r=ndspy.rom.NintendoDSRom.fromFile(sys.argv[1])
blobs={'arm9':bytes(blz.descomprimir(r.arm9))}
ot=r.arm9OverlayTable
for e in range(len(ot)//32):
    oid,_,_,_,_,_,fid,fl=struct.unpack_from('<8I',ot,e*32); d=r.files[fid]
    if fl>>24&1:
        try: d=bytes(blz.descomprimir(d))
        except Exception: continue
    blobs[f'ov{oid}']=d
for i,f in enumerate(r.files):
    if 1000<len(f)<3000000: blobs[f'f{i}:{r.filenames.filenameOf(i)}']=bytes(f)
pat={1:0,2:0,3:2,4:0,5:0,6:3,7:0,8:0,9:2,10:0,11:0,12:1,13:0,14:0,15:1,16:0,17:0,18:1,19:1,20:1,21:0}
for name,b in blobs.items():
    a=np.frombuffer(b,dtype=np.uint8).astype(np.int64)
    for el in (1,):
        ok=np.ones(len(a)-30,bool)
        for k,v in pat.items(): ok&=a[k:len(a)-30+k]==v
        for i in np.nonzero(ok)[0][:3]: print(name,hex(i),a[i:i+40].tolist())
    # tambien nf (cuenta total = formas+1)
    ok=np.ones(len(a)-30,bool)
    for k,v in pat.items(): ok&=a[k:len(a)-30+k]==(v+1 if v else v)|((a[k:len(a)-30+k]==1)&(v==0))
    for i in np.nonzero(ok)[0][:3]: print('nf',name,hex(i),a[i:i+40].tolist())
