import sys, struct
sys.path.insert(0,'/home/claude/tools/py')
d=open(sys.argv[1],'rb').read(); juego=sys.argv[2]
V={'BPRE':dict(nombres=0x245EE0,stats=0x254784,movs=0x250C04,nmov=0x247094,hab=0x24FC40,tipos=0x24F1A0,obj=0x3DB028,mt=0x45A5A4,evos=0x259754,aprend=0x25D7B4,ent=0x23EAC8,nent=743,salv=0x3C9CB8),
   'BPEE':dict(nombres=0x3185C8,stats=0x3203CC,movs=0x31C898,nmov=0x31977C,hab=0x31B6DB,tipos=0x31AE38,obj=0x5839A0,mt=0x616040,evos=0x32531C,aprend=0x32937C,ent=0x310030,nent=855,salv=0x552D48),
   'AXVE':dict(nombres=0x1F716C,stats=0x1FEC18,movs=0x1FB12C,nmov=0x1F8320,hab=0x1FA248,tipos=0x1F9870,obj=0x3C5580,mt=0x376504,evos=0x203B80,aprend=0x207BC8,ent=0x1F0514,nent=694,salv=0x39D454)}[juego]
u16=lambda o:struct.unpack_from('<H',d,o)[0]; u32=lambda o:struct.unpack_from('<I',d,o)[0]
exec(open('/home/claude/tools/py/tablas.py').read().split('args=')[0].split("d=open")[0])
DEC={0:' ',0xff:'|'}
for i in range(26): DEC[0xbb+i]=chr(65+i); DEC[0xd5+i]=chr(97+i)
for i,c in enumerate('0123456789'): DEC[0xa1+i]=c
acc='ÀÁÂÇÈÉÊËÌ ÎÏÒÓÔŒÙÚÛÑßàá çèéêëì îïòóôœùúûñºª'
for i,c in enumerate(acc):
    if c!=' ': DEC[1+i]=c
DEC.update({0xab:'!',0xac:'?',0xad:'.',0xae:'-',0xb4:"'",0xb5:'♂',0xb6:'♀',0xb8:',',0xba:'/',0x51:'¿',0x52:'¡'})
nm=lambda o,w: ''.join(DEC.get(b,'·') for b in d[o:o+w]).split('|')[0]
# tabla de punteros de código que apuntan a cada tabla (¿sigue usándose?)
def refs(addr):
    p=struct.pack('<I',addr+0x08000000); n=0;i=d.find(p)
    while i>=0: n+=1; i=d.find(p,i+1)
    return n
for k in ['nombres','stats','movs','nmov','hab','tipos','obj','mt','evos','aprend','ent','salv']: print(f'  refs {k}: {refs(V[k])}', end='')
print()
esp=[nm(V['nombres']+i*11,11) for i in range(440)]
print('especies 1-6:',esp[1:7],'| 252-257:',esp[252:258],'| 410-415:',esp[410:416])
st=lambda i: d[V['stats']+i*28:V['stats']+i*28+28]
print('stats 1:',list(st(1)[:8]),'tipos max:',max(max(st(i)[6],st(i)[7]) for i in range(1,412)))
print('movs nombres 1-4:',[nm(V['nmov']+i*13,13) for i in range(1,5)],' 352-358:',[nm(V['nmov']+i*13,13) for i in range(352,359)])
m=lambda i: d[V['movs']+i*12:V['movs']+i*12+12]
print('mov 1 datos:',list(m(1)),'| bytes 11 distintos:',sorted(set(m(i)[11] for i in range(1,355))),'| byte10:',sorted(set(m(i)[10] for i in range(1,355)))[:10],'| tipos max',max(m(i)[2] for i in range(355)))
print('tipos:',[nm(V['tipos']+i*7,7) for i in range(20)])
print('hab 1-3:',[nm(V['hab']+i*13,13) for i in range(1,4)],'77-80:',[nm(V['hab']+i*13,13) for i in range(76,81)])
print('obj 1-3:',[nm(V['obj']+i*44,14) for i in range(1,4)],'ids', [u16(V['obj']+i*44+14) for i in range(1,4)],'| 370-377:',[nm(V['obj']+i*44,14) for i in range(370,378)])
print('MT 1-5:',[u16(V['mt']+i*2) for i in range(5)],'max 58:',max(u16(V['mt']+i*2) for i in range(58)))
print('aprend ptrs:',hex(u32(V['aprend']+4)),hex(u32(V['aprend']+4*411)))
t=V['ent']; print('ent 1:',nm(t+40+4,12),d[t+40+32],hex(u32(t+40+36)),'| ent último:',nm(t+(V['nent']-1)*40+4,12),'| después:',nm(t+V['nent']*40+4,12),d[t+V['nent']*40+32])
