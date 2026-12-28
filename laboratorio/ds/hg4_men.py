import sys,os; sys.path.insert(0,'/tmp/hg3'); from lab2 import *
from PIL import Image,ImageChops
S=lambda *f:h(*[x for i in f for x in (30,i)]); V=lambda v,x:h(41,v,x); INS=h(*[x for i in range(8) for x in (295,i)])
def corre(rom,cod,pasos,sal,espera=420,col=8):
    f=con(rom,cod+FIN,f'/tmp/hg4/t_{sal}.nds'); s=frio(f); s.S.clear(); s.t(espera); s.foto()
    for p in pasos:
        if callable(p): p(s)
        elif len(p)==3 and isinstance(p[0],int): s.toca(*p); s.foto()
        else:
            s.k(*p); s.foto()
    L=[s.S[0]]
    for x in s.S[1:]:
        if ImageChops.difference(x,L[-1]).getbbox(): L.append(x)
    s.S=[x.resize((192,288)) for x in L]; W=Image.new('RGB',(192*col,288*((len(L)+col-1)//col)))
    for i,x in enumerate(s.S): W.paste(x,(192*(i%col),288*(i//col)))
    W.save(f'/tmp/hg4/{sal}.png'); os.remove(f); return s
