import re
from pt import *
P='/home/claude/ref/pokeplatinum/'
I={l.strip():i for i,l in enumerate(open(P+'generated/items.txt'))}; F={l.strip():i for i,l in enumerate(open(P+'generated/vars_flags.txt'))}
s=open(P+'include/data/field/hidden_items.h').read(); r=re.findall(r'^    HIDDEN_ITEM_ENTRY\((ITEM_\w+),\s*(\d+),\s*(\d+),\s*(\w+)\)',s,flags=re.M); print('ocultos en la referencia',len(r))
b=b''.join(h(I[a])+bytes([int(q),int(g)]) for a,q,g,f in r[:1]); 
o=[i for i in range(0,len(A9)-16,2) if A9[i:i+4]==b and A9[i+8:i+12]==h(I[r[1][0]])+bytes([1,0])]; print([hex(0x2000000+x) for x in o])
for x in o:
    k=0; dif=[]
    while k<len(r):
        e=A9[x+8*k:x+8*k+8]
        if e[:4]!=h(I[r[k][0]])+bytes([int(r[k][1]),int(r[k][2])]): dif.append(k)
        k+=1
    print('coinciden',len(r)-len(dif),'de',len(r),dif[:5], 'guiones',[u16(A9,x+8*q+6) for q in range(5)])
