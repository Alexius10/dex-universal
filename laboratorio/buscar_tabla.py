import sys, struct, ndspy.rom, ndspy.code
sys.path.insert(0,'/home/claude/tools')
path=sys.argv[1]
r=ndspy.rom.NintendoDSRom.fromFile(path)
bins=[('arm9',None)]
def descomp(b):
    try: return ndspy.code.MainCodeFile(b,0x02000000).save(compress=False) if False else None
    except Exception: return None
import blz
blobs={}
a9=r.arm9
try: blobs['arm9']=bytes(blz.descomprimir(a9)) 
except Exception as e: blobs['arm9']=a9
ot=r.arm9OverlayTable
for e in range(len(ot)//32):
    oid,_,_,_,_,_,fid,fl=struct.unpack_from('<8I',ot,e*32)
    d=r.files[fid]
    if fl>>24 & 1:
        try: d=bytes(blz.descomprimir(d))
        except Exception as ex: print('ov',oid,'fallo',ex); continue
    blobs[f'ov{oid}']=d
pat=[(201,685),(351,712),(386,715)]
for name,b in blobs.items():
    for elem in (2,4):
        rd=(lambda o: struct.unpack_from('<H',b,o)[0]) if elem==2 else (lambda o: struct.unpack_from('<I',b,o)[0])
        for base in range(0,len(b)-elem*400):
            # buscar alineando por unown
            pass
    # rapido: buscar u16 685 y comprobar
    i=b.find(struct.pack('<H',685))
    while i!=-1:
        for elem in (2,4,6,8):
            base=i-201*elem
            if base<0: continue
            try:
                ok=all(struct.unpack_from('<H',b,base+s*elem)[0]==v for s,v in pat)
            except struct.error: ok=False
            if ok: print(name,'base',hex(base),'elem',elem)
        i=b.find(struct.pack('<H',685),i+1)
