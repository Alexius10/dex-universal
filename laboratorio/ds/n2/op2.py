import sys,difflib; sys.path.insert(0,'/tmp/n2'); from op import *
import op
src=open('/home/claude/dex-universal/app/src/lib/rom/guiones5.js').read(); TAM=''.join(re.findall(r"^\s+'([0-9a-z-]+)',$",src,re.M))
W={'negro':{0x2011330:2,0x201134c:4,0x2159ad0:2,0x2159aa8:2},'negro2':{0x20159e8:2,0x2015a04:4,0x21548d0:2,0x21548a8:2}}
PC={'negro':', #0x14','negro2':', #0x20'}
def est(G,a):
    s=fun(G,a) or {}; n=0; ps=sorted(s); 
    for j,p in enumerate(ps):
        i=s[p]
        if i.mnemonic in('bl','blx') and i.op_str.startswith('#'): n+=W[G].get(int(i.op_str[1:],16),0)
        if i.mnemonic=='str' and i.op_str.endswith(PC[G]+']') and 'sp' not in i.op_str and any(s[q].mnemonic=='ldrb' for q in ps[max(0,j-4):j+4]): n+=1
    return n
def firma(G,a):
    s=fun(G,a) or {}; return [i.mnemonic+(re.sub(r'#0x[0-9a-f]{6,}|\[pc.*','',i.op_str) if i.mnemonic not in('bl','blx') else '') for p,i in sorted(s.items())]
_est={}
def rec(G,a,h=0):
    if (G,a) in _est: return _est[G,a]
    _est[G,a]=0; s=fun(G,a)
    if s is None or 0x2004000<=a<0x2140000: return 0
    n=est(G,a); ps=sorted(s); lit={}
    for j,p in enumerate(ps):
        i=s[p]; t=None
        if i.mnemonic=='bl' and i.op_str.startswith('#'): t=int(i.op_str[1:],16)
        if i.mnemonic=='bx' and i.op_str!='lr' and j:
            for q in ps[max(0,j-4):j]:
                if s[q].mnemonic=='ldr' and 'pc' in s[q].op_str:
                    d,b,_n=next(c for c in op._c[G] if c[1]<=q<c[1]+len(c[0])); r=((q+4)&~3)+int(s[q].op_str.split('#')[1].rstrip(']'),0); v=int.from_bytes(d[r-b:r-b+4],'little')
                    if v&1: t=v&~1
        if t and t not in W[G] and h<4: n+=rec(G,t,h+1)
    _est[G,a]=n; return n
