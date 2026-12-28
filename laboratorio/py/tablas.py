import sys, struct
d=open(sys.argv[1],'rb').read()
DEC={0:' ',0xff:'|'}
for i in range(26): DEC[0xbb+i]=chr(65+i); DEC[0xd5+i]=chr(97+i)
for i,c in enumerate('0123456789'): DEC[0xa1+i]=c
acc='ÀÁÂÇÈÉÊËÌ ÎÏÒÓÔŒÙÚÛÑßàá çèéêëì îïòóôœùúûñºª'
for i,c in enumerate(acc):
    if c!=' ': DEC[1+i]=c
DEC.update({0x51:'¿',0x52:'¡',0x34:'Lv',0x35:'=',0x2d:'&',0x5c:'(',0x5d:')',0xb0:'…',0xb1:'“',0xb2:'”',0xb3:'‘',0xb9:'×',0xab:'!',0xac:'?',0xad:'.',0xae:'-',0x1b:'é',0xb4:"'",0xb5:'♂',0xb6:'♀',0xb8:',',0xba:'/'})
def dec(o,n): return ''.join(DEC.get(b,'·') for b in d[o:o+n])
def tabla(ancla, w, nombre):
    # retrocede entradas válidas
    def ok(o):
        b=d[o:o+w]
        if 0xff not in b: return False
        k=b.index(0xff)
        return k>0 and all(x in DEC and x!=0xff for x in b[:k])
    o=ancla
    while ok(o-w): o-=w
    n=0
    while ok(o+n*w): n+=1
    print(f'{nombre}: inicio {hex(o)} entradas {n}:', [dec(o+k*w,w).split("|")[0] for k in list(range(0,4))+list(range(max(0,n-4),n))])
    return o,n
args=sys.argv[2:]
for a in args:
    nom,anc,w=a.split(':'); tabla(int(anc,16),int(w),nom)
