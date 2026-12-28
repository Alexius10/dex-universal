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
for name,b in blobs.items():
    if name.startswith('f') and 'a/0/0/4' in name: continue
    for al in (0,1):
        bb=b[al:]; bb=bb[:len(bb)//2*2]
        a=np.frombuffer(bb,dtype='<u2').astype(np.int64)
        if len(a)<200: continue
        d=(np.diff(a)==20).astype(np.int8)
        # run length
        run=0;best=(0,0)
        for i,v in enumerate(d):
            run=run+1 if v else 0
            if run>best[0]: best=(run,i)
        if best[0]>=30: print(name,al,best, a[best[1]-best[0]+1:best[1]-best[0]+8].tolist())
