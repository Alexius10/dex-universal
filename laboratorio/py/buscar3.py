import sys, struct, collections
d=open(sys.argv[1],'rb').read()
u16=lambda o:struct.unpack_from('<H',d,o)[0]; u32=lambda o:struct.unpack_from('<I',d,o)[0]
DEC={0:' ',0xff:'|'}
for i in range(26): DEC[0xbb+i]=chr(65+i); DEC[0xd5+i]=chr(97+i)
for i,c in enumerate('0123456789'): DEC[0xa1+i]=c
acc='ÀÁÂÇÈÉÊËÌ ÎÏÒÓÔŒÙÚÛÑßàá çèéêëì îïòóôœùúûñºª'
for i,c in enumerate(acc):
    if c!=' ': DEC[1+i]=c
DEC.update({0xab:'!',0xac:'?',0xad:'.',0xae:'-',0xb4:"'",0xb5:'♂',0xb6:'♀',0xb8:',',0xba:'/',0x51:'¿',0x52:'¡',0xb0:'…',0x5c:'(',0x5d:')'})
def enc(s):
    inv={v:k for k,v in DEC.items() if k not in (0xff,)}; return bytes(inv.get(c,0) for c in s)
nm=lambda o,w: ''.join(DEC.get(b,'·') for b in d[o:o+w]).split('|')[0]
def refs(a): 
    p=struct.pack('<I',a+0x08000000); return d.count(p)
def okname(o,w):
    b=d[o:o+w]
    if 0xff not in b: return False
    k=b.index(0xff); return all(x in DEC and x!=0xff for x in b[:k])
def contar(o,w,maxn=2000):
    n=0
    while n<maxn and okname(o+n*w,w): n+=1
    return n
# nombres de movimientos: '-' seguido de Destructor/POUND/Pound
for anc in ['Destructor','POUND','Pound']:
    p=enc(anc)+b'\xff'; i=d.find(p)
    while i>=0:
        o=i-13
        if d[o]==0xae and d[o+1]==0xff:
            n=contar(o,13); print(f'nombres mov ({anc}) en {hex(o)}: {n} entradas, refs {refs(o)}; últimos', [nm(o+k*13,13) for k in range(max(0,n-5),n)])
        i=d.find(p,i+1)
# datos de movimientos: 12 ceros + Destructor
pat=bytes(12)+bytes([0,40,0,100,35,0,0,0])
i=d.find(pat)
while i>=0:
    if i%4==0:
        n=0
        while n<2000 and d[i+n*12+2]<=24 and d[i+n*12+3]<=100 and d[i+n*12+4]<=64 and d[i+n*12+4]>0 or n==0: n+=1
        print(f'datos mov en {hex(i)}: ~{n} válidos, refs {refs(i)}; tipos usados {sorted(set(d[i+k*12+2] for k in range(1,n)))}; byte10 {collections.Counter(d[i+k*12+10] for k in range(1,n))}')
    i=d.find(pat,i+1)
# tabla de punteros de aprendizaje: bloques largos de punteros a listas que terminan en FFFF
def lista_ok(p):
    o=p-0x08000000
    if not(0<=o<len(d)-4): return False
    for k in range(40):
        v=u16(o+2*k)
        if v==0xffff: return k>0
        if (v>>9)>100: return False
    return False
mejor=[]
for i in range(0,len(d)-4*400,4):
    p=u32(i)
    if 0x08000000<=p<0x0A000000 and lista_ok(p) and lista_ok(u32(i+4)):
        n=0
        while lista_ok(u32(i+4*n)): n+=1
        if n>=400: mejor.append((i,n,refs(i)))
        i+=4*n
print('aprendizaje (tablas ≥400):',[(hex(a),n,r) for a,n,r in mejor[:6]])
