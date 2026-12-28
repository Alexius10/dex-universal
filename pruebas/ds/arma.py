# partida con objetos y Pokémon en un sitio: arma.py rom nombre objetos(id:n,..) mons(esp:niv,..) [mapa x z dir] -> T/L_nombre.{nds,st}
# F0=1: sin la marca de Fuerza; B: pulsaciones de B al final; EXTRA: más órdenes en hexadecimal. Sitios: Ruta 2 = 319 (hierba 747 643, roca 750 653, árbol 773 618,
# Jacobo 754 635 mirando arriba, Malí 774 635); Ruta 1 = 317 (agua desde 751 723)
from lab5 import *; T=os.environ.get('T','/tmp/nb')
rom,nom=sys.argv[1:3]; q=lambda t:[tuple(map(int,x.split(':'))) for x in t.split(',') if x]
cod=h(0x2E)+b''.join(mon(a,b) for a,b in q(sys.argv[4]))+b''.join(obj(a,b) for a,b in q(sys.argv[3]))+b''.join(h(0x23,x) for x in (2401,2402,2430)+(() if os.environ.get('F0') else (2404,)))+bytes.fromhex(os.environ.get('EXTRA',''))
if len(sys.argv)>5: cod+=h(0xC2,*map(int,sys.argv[5:9]))
os.makedirs(T,exist_ok=True); s=frio(con(rom,cod+FIN,f'{T}/L_{nom}.nds')); s.t(900)
for i in range(int(os.environ.get('B',3))): s.k('b',1,60)
s.e.savestate.save_file(f'{T}/L_{nom}.st')
