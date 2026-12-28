from pt import *
import re,json
P='/home/claude/ref/pokeplatinum/'
N=[m[1] for m in re.finditer(r'ScriptCommand\((SCRCMD_\w+)',open(P+'include/data/scripts/scrcmd.h').read())]; C={n[7:]:i for i,n in enumerate(N)}
sp={};
for i,l in enumerate(open(P+'generated/species.txt').read().split()): sp[l]=i
S=narc('fielddata/script/scr_seq.narc'); print('guiones',len(S),'comandos',len(N),{k:C[k] for k in('GIVEPOKEMON','GIVEEGG','STARTWILDBATTLE','STARTLEGENDARYBATTLE','INITNPCTRADE','ADDITEM')})
inv={v:k for k,v in sp.items()}
def busca(cmd,sps,extra=None):
    for s,x in sps:
        b=h(C[cmd],sp['SPECIES_'+s]) + (h(x) if x is not None else b''); r=[(i,hex(o)) for i,f in enumerate(S) for o in todos(bytes(f),b)]; print('  ',cmd,s,r)
busca('GIVEPOKEMON',[('EEVEE',20),('PORYGON',25)]); busca('GIVEEGG',[('TOGEPI',None),('RIOLU',None)])
busca('STARTWILDBATTLE',[('ROTOM',20),('SPIRITOMB',25)])
busca('STARTLEGENDARYBATTLE',[(a,b) for a,b in (('UXIE',50),('AZELF',50),('DIALGA',70),('PALKIA',70),('GIRATINA',47),('HEATRAN',50),('REGIGIGAS',1),('REGIROCK',30),('REGICE',30),('REGISTEEL',30),('DARKRAI',50),('ARCEUS',80),('DRIFLOON',15))])
busca('STARTFATEFULENCOUNTER',[('SHAYMIN',30)]); busca('STARTGIRATINAORIGINBATTLE',[('GIRATINA',47)])
print('  intercambios',[(i,hex(o),f[o+2]) for i,f in enumerate(S) for o in todos(bytes(f),h(C['INITNPCTRADE'])) if o+3<len(f) and f[o+2]<4][:12])
# objetos visibles
vis=open(P+'res/field/scripts/visible_items.s').read(); n=len(re.findall(r'^\s+ScriptEntry VisibleItems_',vis,flags=re.M)); print('visibles en el fuente',n)
print(vis[vis.index('VisibleItems_Route202_Potion:'):][:260])
SV=h(C['SETVARFROMVALUE'],0x8008)
r=[(i,len(todos(bytes(f),SV))) for i,f in enumerate(S)]; r.sort(key=lambda x:-x[1]); print('candidatos',r[:4])
tr=[p for p in R.filenames.folders if 1][:0]
def rutas(f,p=''):
    for n in f.files: yield p+n
    for n,s in f.folders: yield from rutas(s,p+n+'/')
F=list(rutas(R.filenames)); json.dump(F,open('rutas.json','w')); print(len(F),[x for x in F if re.search('trade|tutor|pl_growtbl|trname|hidden|tower|btdpm|pl_item_data|waza_oshie',x)])
