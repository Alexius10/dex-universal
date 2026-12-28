import sys, struct
d=open(sys.argv[1],'rb').read()
CH={}
for i,c in enumerate('0123456789!?.-'): CH[c]=[0xa1,0xa2,0xa3,0xa4,0xa5,0xa6,0xa7,0xa8,0xa9,0xaa,0xab,0xac,0xad,0xae][i]
def enc(s):
    o=[]
    for c in s:
        if 'A'<=c<='Z': o.append(0xbb+ord(c)-65)
        elif 'a'<=c<='z': o.append(0xd5+ord(c)-97)
        elif c==' ': o.append(0)
        elif c in CH: o.append(CH[c])
        elif c=='é': o.append(0x1b)
        else: o.append(0)
    return bytes(o)
def todas(b, maxn=5):
    r=[];i=d.find(b)
    while i>=0 and len(r)<maxn: r.append(hex(i)); i=d.find(b,i+1)
    return r
for s in ['BULBASAUR','Bulbasaur','TACKLE','Tackle','PLACAJE','Placaje','MASTER BALL','Master Ball','STENCH','Stench','HEDOR','FIGHT','Fight','LUCHA','CHIKORITA','Chikorita','FAIRY','Fairy','HADA','Hada','SYLVEON','Sylveon','GRENINJA','Greninja','MELTAN','Meltan']:
    print(f'{s:12}', todas(enc(s)+b'\xff',3), todas(enc(s),2))
print('stats bulba 28B:', todas(bytes([45,49,49,45,65,65,12,3,45]),3))
print('stats bulba fairy?:', todas(bytes([45,49,49,45,65,65]),5))
for t in [b'CFRU',b'DPE',b'Complete',b'expansion',b'RHH',b'pokeemerald',b'DexNav',b'Dexnav',b'DEXNAV']: print(t, todas(t,2))
