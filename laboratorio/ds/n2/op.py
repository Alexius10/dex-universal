import sys,re; sys.path.insert(0,'/tmp/n2'); from des import *; from collections import Counter
cfg={'negro':(10,0x1b480,624,21),'negro2':(12,0x1b12c,770,36),'blanco2':(12,0x1b12c,770,36)}
def tabla(G):
    o,s,n,_=cfg[G]; d,b=abre(G,o); return [struct.unpack_from('<I',d,s+4*i)[0]&~1 for i in range(15,n)]
_c={}
def fun(G,a):
    c=_c.setdefault(G,[(abre(G,'9')+(9,)),abre(G,cfg[G][0])+(cfg[G][0],),abre(G,cfg[G][3])+(cfg[G][3],)])
    for d,b,n in c:
        if b<=a<b+len(d): break
    else: return None
    # recorrido por bloques
    seen={}; pend=[a]
    while pend:
        p=pend.pop()
        while p not in seen and b<=p<b+len(d) and len(seen)<900:
            L=list(M.disasm(d[p-b:p-b+4],p,1))
            if not L: break
            i=L[0]; seen[p]=i
            if i.mnemonic=='pop' and 'pc' in i.op_str or i.mnemonic=='bx': break
            if i.mnemonic=='b': p=int(i.op_str[1:],16); continue
            if re.match(r'b(eq|ne|cs|cc|mi|pl|vs|vc|hi|ls|ge|lt|gt|le|hs|lo)$',i.mnemonic): pend.append(int(i.op_str[1:],16))
            if i.mnemonic in('cbz','cbnz'): pend.append(int(i.op_str.split('#')[1],16))
            p+=i.size
    return seen
def llam(G,a):
    s=fun(G,a) or {}
    return [int(i.op_str[1:],16) for p,i in sorted(s.items()) if i.mnemonic in('bl','blx') and i.op_str.startswith('#')]
