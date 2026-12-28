# ensambla Thumb y saca la plantilla para parches4.js: los «bl @nombre» quedan como {nombre} y «.word @nombre» como <nombre>
import re,sys
from keystone import *
ks=Ks(KS_ARCH_ARM,KS_MODE_THUMB)
def tpl(src):
    refs={}; out=[]
    def f(m): refs.setdefault(len(refs),m[1]); return 'bl #0x100000'
    s=re.sub(r'bl @(\w+)',lambda m:'bl #%d'%(0x100000),src); names=re.findall(r'bl @(\w+)',src)
    words=re.findall(r'\.word @(\w+)',s); s=re.sub(r'\.word @\w+','.word 0xABCDEF01',s)
    b=bytes(ks.asm(s,0)[0]); i=0; r=''; k=0; w=0
    while i<len(b):
        h=int.from_bytes(b[i:i+2],'little'); h2=int.from_bytes(b[i+2:i+4],'little') if i+4<=len(b) else 0
        if i+4<=len(b) and int.from_bytes(b[i:i+4],'little')==0xABCDEF01: r+=' <%s>'%words[w]; w+=1; i+=4; continue
        if h>>11==0x1e and h2>>11==0x1f:
            v=((h&0x7ff)<<12)|((h2&0x7ff)<<1)
            v-=(v&0x400000)<<1
            if i+4+v==0x100000: r+=' {%s}'%names[k]; k+=1; i+=4; continue
        r+=' '+b[i:i+2].hex(); i+=2
    assert k==len(names) and w==len(words); return r.strip()
