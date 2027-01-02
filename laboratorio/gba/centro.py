# centro.py base(e|r|z) salida: Centro Pokémon; la enfermera da Pokémon, Huevo y objetos (guion propio en memoria) y se guarda dos veces
import sys,struct,subprocess; sys.path.insert(0,'/tmp/g3'); from sec import P; from PIL import Image
n,sal=sys.argv[1:3]; ROM={'e':'em/ind-pes.gba','r':'rs/rubi.gba','z':'rs/zafiro.gba'}[n]; f='e' if n=='e' else 'rs'; X,Y=7,4
p=P(open(n+'.sav','rb').read(),f); p.pon('j',9,b'\1'); p.pon('p',0x0c,struct.pack('<bbbxhh',2,2,-1,X,Y)); open('_w.sav','wb').write(p.fin())
def R(*a): return subprocess.run(['./run.sh','/home/claude/roms/'+ROM,*' '.join(a).split()],capture_output=True,text=True).stdout
CONT='w600 start w200 a*2 w200 a w60 a w600'
R('sav _w.sav',CONT,f'save {sal}1.st shot {sal}1.ppm')
if f=='e':
    R(f'load {sal}1.st dump 3000000 32768 _iw'); d=open('_iw','rb').read(); import struct as S
    sb=next(v for i in range(0x4f58,0x8000,4) if 0x2025a00<=(v:=S.unpack_from('<I',d,i)[0])<=0x2025a80); T=sb+0xc70
else: sb=0x2025734; T=sb+0xc20
print(hex(sb)); H=lambda *v:b''.join(S_(x) for x in v); S_=lambda x:struct.pack('<H',x)
mon=lambda e,l,o=0:b'\x79'+H(e)+bytes([l])+H(o)+bytes(9); sysf=0x860 if f=='e' else 0x800
g=b'\x6a'+b''.join(b'\x29'+H(sysf+x) for x in (0,1))+mon(280,20)+mon(25,20,133)+mon(290,8)+mon(312,30)+b'\x7a'+H(360)+b''.join(b'\x44'+H(*q) for q in((4,7),(13,9),(3,2),(133,4),(289,1),(339,1),(259,1),(63,3),(94,1)))+b'\x6c\x02'
B=0x203fe00; pk=lambda a,b:' '.join(f'poke {a+i:x} {x:x}' for i,x in enumerate(b))
print(R(f'load {sal}1.st',pk(B,g),pk(T+0x10,struct.pack('<I',B)),'up a w300 b*4',f'save {sal}2.st shot {sal}2.ppm start w60 shot {sal}3.ppm',f'peek {sb+0x234:x} 1'))
