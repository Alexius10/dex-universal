import json,struct,sys
G=sys.argv[1]; D=f'/tmp/n2/{G}'; ov=json.load(open(D+'/ov.json')); base={'arm9':0x2004000}; 
def rd(n): return open(D+('/arm9.bin' if n=='arm9' else f'/ov/{n}.bin'),'rb').read()
for n in ['arm9']+[o[0] for o in ov]:
    d=rd(n); b=0x2004000 if n=='arm9' else int(next(o[1] for o in ov if o[0]==n),16); i=0; run=0; st=0
    for i in range(0,len(d)-3,4):
        v=struct.unpack_from('<I',d,i)[0]
        if 0x2000000<v<0x2400000 and v&1 or (v==0 and run): run+=1; st=st if run>1 else i
        else:
            if run>=70: print(n,hex(b),'tabla en',hex(st),hex(b+st),'n',run)
            run=0
