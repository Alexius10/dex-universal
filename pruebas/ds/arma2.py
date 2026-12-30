# Negro 2 y Blanco 2: como arma.py. arma2.py rom nombre objetos(id:n,..) mons(esp:niv,..) [mapa x z dir] -> T/L_nombre.{nds,st}
# El guion propio va en la primera escena del juego (la madre, delante de casa: archivo 854 de a/0/5/6, en 0x1B43). F0=1: sin la marca de Fuerza; B: pulsaciones de B al final; EXTRA: más órdenes
from lab5 import *; T=os.environ.get('T','/tmp/nb2')
SITIO=0x1b43; CABE=0x1f3c-SITIO
def con2(rom,cod,sal):
    b=bytearray(open(rom,'rb').read()); a,z=narcs(b,'a/0/5/6'); e=a+28+854*8; ini,fin=struct.unpack_from('<II',b,e)
    btnf=a+16+struct.unpack_from('<I',b,a+20)[0]; img=btnf+struct.unpack_from('<I',b,btnf+4)[0]+8; o=img+ini+SITIO
    assert b[o-4:o]==bytes.fromhex('2e00e803') and len(cod)<=CABE,(b[o-4:o].hex(),len(cod)); b[o:o+len(cod)]=cod; open(sal,'wb').write(b); return sal
def frio2(rom,n=150):
    s=E(rom); s.t(2900); s.k('start',1,300); s.k('a',1,300)
    for i in range(n): s.k('a',1,60)
    return s
if __name__=='__main__':
    rom,nom=sys.argv[1:3]; q=lambda t:[tuple(map(int,x.split(':'))) for x in t.split(',') if x]
    cod=b''.join(mon(a,b) for a,b in q(sys.argv[4]))+b''.join(obj(a,b) for a,b in q(sys.argv[3]))+b''.join(h(0x23,x) for x in (2401,2402,2430)+(() if os.environ.get('F0') else (2404,)))+bytes.fromhex(os.environ.get('EXTRA',''))
    if len(sys.argv)>5: cod+=h(0xC2,*map(int,sys.argv[5:9]))
    os.makedirs(T,exist_ok=True); s=frio2(con2(rom,cod+FIN,f'{T}/L_{nom}.nds'),int(os.environ.get('N',150))); s.t(900)
    for i in range(int(os.environ.get('B',3))): s.k('b',1,60)
    s.foto(); s.lamina(f'{T}/a.png',1); s.e.savestate.save_file(f'{T}/L_{nom}.st')
