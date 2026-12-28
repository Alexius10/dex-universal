import struct,subprocess,json
ROM='/tmp/fr_az.gba'; d=open(ROM,'rb').read(); M=6145424; A=6374316; FN=0x08162ced
u16=lambda o:struct.unpack_from('<H',d,o)[0]; u32=lambda o:struct.unpack_from('<I',d,o)[0]
def lista(p):
    p-=0x08000000
    if not 0x500000<=p<0x700000: return None
    l=[]
    while u16(p)!=0xffff and len(l)<900:
        if u16(p)>=882: return None
        l.append(u16(p)); p+=2
    return l if len(l)>=3 else None
T=next(i for i in range(0x500000,0x700000,4) if d[i]<0x50 and lista(u32(i+48)) and lista(u32(i+100)) and all(lista(u32(i+48+52*k)) for k in range(300)))
print('entrenadores',hex(T))
S=0x0203fe00
h=lambda *x:b''.join(struct.pack('<H',v) for v in x)
# push{r4,lr}; ldr r0,[pc..]CB; ldr r1,GM; str r0,[r1]; movs r0,#3; ldr r4,FN; ldr r1,RET; mov lr,r1; bx r4; RET: ldr r0,FL; movs r1,#0x77; str r1,[r0]; pop{r4}; pop{r0}; bx r0; nop...
code=h(0xb510,0x4807,0x4908,0x6008,0x2003,0x4c07,0x4908,0x468e,0x4720,0x4807,0x2177,0x6001,0xbc10,0xbc01,0x4700,0x46c0)
lits=[0x08085e19,0x030022c0,FN,(S+18)|1,S+0x80]
# posiciones: literales desde S+32; ldr en off o: (o+4&~3)+imm*4
def ldr(o,k): return ((32+4*k)-((o+4)&~3))//4
b=bytearray(code)
for o,k in ((2,0),(4,1),(10,2),(12,3),(18,4)): b[o]=ldr(o,k)
b+=b''.join(struct.pack('<I',x) for x in lits)
def run(t,lvl,w,extra=[]):
    c=['load','/tmp/elab_campo.st','w%d'%(5+w)]
    for i,x in enumerate(b): c+=['poke','%x'%(S+i),'%x'%x]
    c+=['poke','%x'%(S+0x80),'0','poke16','02038bca','%x'%t,'poke','%x'%(0x02024a70+0xca9),'%x'%lvl]+extra
    c+=['poke','030022c0','1','poke','030022c1','%x'%((S>>8)&255),'poke','030022c2','%x'%((S>>16)&255),'poke','030022c3','2','w240','peek','%x'%(S+0x80),'1','peek','02024744','300']
    o=subprocess.run(['./gbarun',ROM]+c,capture_output=True,text=True,timeout=60).stdout
    P={}
    for l in o.splitlines():
        if l[:8]=='%08x'%(S+0x80): P['f']=l.split(':')[1].strip()
        if l[:9]=='02024744:': P['e']=bytes(int(x,16) for x in l.split(':')[1].split())
    return P
ORD="GAEM GAME GEAM GEMA GMAE GMEA AGEM AGME AEGM AEMG AMGE AMEG EGAM EGMA EAGM EAMG EMGA EMAG MGAE MGEA MAGE MAEG MEGA MEAG".split()
def mons(raw):
    r=[]
    for m in range(3):
        mon=raw[100*m:100*m+100]; pid,ot=struct.unpack_from('<II',mon,0); k=pid^ot; q=bytes(mon[32+i]^((k>>(8*(i%4)))&255) for i in range(48)); o=ORD[pid%24]
        sp,it=struct.unpack_from('<HH',q,12*o.index('G')); mv=struct.unpack_from('<4H',q,12*o.index('A')); ev=tuple(q[12*o.index('E'):12*o.index('E')+6]); r.append((sp,it,mv,pid%25,ev,mon[84]))
    return r
OBJ=6101636; bien=True; n=0
for t in list(range(0,300,11)):
  for lvl in (0,1):
    R=run(t,lvl,t%7); g=mons(R['e']); L=lista(u32(T+48+52*t))
    def casa(x):
        sp,it,mv,nat,ev,nv=x
        for k in L:
            o=M+16*k
            if u16(o)==sp and u16(OBJ+2*d[o+10])==it and tuple(u16(o+2+2*j) for j in range(4))==mv and d[o+12]==nat: return True
        return False
    ok=R.get('f')=='77' and all(casa(x) for x in g) and len({x[0] for x in g})==3 and len({x[1] for x in g if x[1]})==len([1 for x in g if x[1]])
    bien&=ok; n+=1
    if t<50 or not ok: print(t,lvl,'nv',[x[5] for x in g],'esp',[x[0] for x in g],'OK' if ok else ('MAL',R.get('f'),g))
print('rivales probados',n,'BIEN' if bien else 'MAL')
# Ases: VAR_FRONTIER_FACILITY = SaveBlock1.vars (0x139c) + 0xcf*2
V=0x02025a1c+0x139c+0xcf*2; bien=True
for fac in (0,2,3,4,5,6):
    R=run(1022,0,fac,['poke16','%x'%V,'%x'%fac]); g=mons(R['e'])
    es=[]
    for sym in (0,1):
        es.append([(u16(o),u16(o+2),tuple(u16(o+12+2*j) for j in range(4)),d[o+5]) for o in (A+20*(fac*6+sym*3+k) for k in range(3))])
    got=[(x[0],x[1],x[2],x[3]) for x in g]; ok=got in es; bien&=ok; print('As',fac,'OK' if ok else ('MAL',R.get('f'),got,es))
print('Ases','BIEN' if bien else 'MAL')
