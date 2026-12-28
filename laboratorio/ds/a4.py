from pt import *
import re
P='/home/claude/ref/pokeplatinum/'
sp=open(P+'generated/species.txt').read().split(); it=open(P+'generated/items.txt').read().split(); I={n:i for i,n in enumerate(it)}; Sx={n:i for i,n in enumerate(sp)}
S=narc('fielddata/script/scr_seq.narc')
for s,x in (('SHAYMIN',30),('GIRATINA',47)):
    print(s,[(i,hex(o),u16(f,o-2)) for i,f in enumerate(S) for o in todos(bytes(f),h(Sx['SPECIES_'+s],x)) if o>1])
def arr(path,name):
    s=open(P+path).read(); m=re.search(re.escape(name)+r'\[\] = \{(.*?)\};',s,flags=re.S); return [I[t] if t in I else 0xffff for t in re.findall(r'(ITEM_\w+|SHOP_ITEM_END)',m[1])]
for n in re.findall(r'const u16 (\w+)\[\]',open(P+'include/data/mart_items.h').read())[:23]:
    a=arr('include/data/mart_items.h',n); r=dondequiera(h(*a)) if a else None; print(n,len(a)-1,r)
s=open(P+'src/script_manager.c').read(); i=s.find('iddenItem'); print([l for l in s.split('\n') if 'HiddenItem' in l][:14])
import glob
for f in glob.glob(P+'include/data/*hidden*')+glob.glob(P+'res/items/*hidden*'): print(f,open(f).read()[:600])
print([f for f in glob.glob(P+'**/*tutor*',recursive=True)][:10])
