import sys,json; sys.path.insert(0,'/tmp/n2'); import op; from op2 import *; from op2 import rec,_est
G=sys.argv[1] if len(sys.argv)>1 else 'negro2'; d,b=abre(G,12); A=0x216c15c if G=='negro2' else None
O=[(a,int(r,16),l) for a,r,l in json.load(open(f'/tmp/n2/{G}/ov.json'))]; out=[]
for i in range(17):
    t,z,n,o1,o2=struct.unpack_from('<5I',d,A-b+20*i)
    if not i: continue
    zs=list(struct.unpack_from(f'<{n}H',d,z-b)) if b<=z<b+len(d) else None
    ds=[abre(G,x)+(x,) for x in(o1,o2) if x<400]; fun(G,0); op._c[G]=op._c[G][:3]+ds; _est.clear()
    # overlay encima: que gane el propio
    c=next((c for c in ds if c[1]<=t<c[1]+len(c[0])),None) or next(c for c in op._c[G] if c[1]<=t<c[1]+len(c[0]))
    r='';k=0
    while True:
        v=struct.unpack_from('<I',c[0],t-c[1]+4*k)[0]
        if v==0xffffffff or not v&1 and v: break
        r+='-' if not v else '0123456789abcdefghijklmnopqrstuvwxyz-----------------------'[rec(G,v&~1)]; k+=1
        if k>200: break
    out.append(dict(i=i,ovs=[o1,o2],zonas=zs,tam=r)); print(i,o1,o2,zs,r)
json.dump(out,open('/tmp/n2/ext2.json','w'))
