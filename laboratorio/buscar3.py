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
cond=[(3,6,2),(6,9,3),(9,12,2),(12,15,1),(15,18,1),(18,19,1),(19,20,1),(20,25,1)]
for name,b in blobs.items():
    for al in (0,1):
        for el in (2,4):
            bb=b[al:]; bb=bb[:len(bb)//el*el]
            a=np.frombuffer(bb,dtype='<u2' if el==2 else '<u4').astype(np.int64)
            if len(a)<30: continue
            ok=np.ones(len(a)-26,bool)
            for x,y,dd in cond: ok&=(a[y:len(a)-26+y]-a[x:len(a)-26+x])==dd
            for i in np.nonzero(ok)[0][:3]: print(name,al,el,hex(al+i*el),a[i:i+30].tolist())
