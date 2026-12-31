import sys,struct;sys.path.insert(0,'/tmp/n2')
from des import *
def pr(G,ov,a,n=40,stop=True):
    print('---',G,ov,hex(a))
    for q in des(G,ov,a,n,stop): print(hex(q[0]),q[1],q[2],hex(q[3]) if q[3] else '')
def u32(G,ov,a): d,b=abre(G,ov); return struct.unpack_from('<I',d,a-b)[0]
def orden(c): return u32('negro2','12',0x216b4ac+4*(c+15))-1
def prorden(c,n=60):
    h=orden(c); ov='36' if h>=0x217f000 else '12'
    pr('negro2',ov,h,n)
