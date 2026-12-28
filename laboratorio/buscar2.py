import sys, struct, ndspy.rom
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
# también archivos sueltos pequeños del FS
for i,f in enumerate(r.files):
    if len(f)<200000: blobs[f'f{i}']=bytes(f)
for name,b in blobs.items():
    for v in [685,684,0x2AD]:
        for a in [struct.pack('<HH',201,v),struct.pack('<HH',386,715),struct.pack('<H',712)+struct.pack('<H',715)]:
            i=b.find(a)
            if i>=0: print(name,hex(i),a.hex())
