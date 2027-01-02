# v2.09: partida en el Centro Pokémon de Pueblo Arena. uso: centro-dp.py dp|pt rom salida 12 5. En HeartGold: salto(69,11,13); en Negro y Negro 2: arma.py y arma2.py con 8 4 13 0
import sys; sys.path.insert(0,'/home/claude/dex-universal/laboratorio/ds'); sys.path.insert(0,'/home/claude/tools/ds')
q,rom,sal,x,z=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5])
if q=='pt':
    from ini2 import *; s=arranca2(open(rom,'rb').read(),sal,h(C['GIVEPOKEDEX'])+b''.join(h(C['GIVEPOKEMON'],e,20,0,0x800c) for e in(25,133)),420,x,z)
else:
    from dpg import *; con(open(rom,'rb').read(),h(96)+b''.join(h(150,e,n,0,0x800c) for e,n in((387,20),(25,20),(133,20)))+h(0x158)+h(40,0x4030,387)+salto(420,x,z)+h(97,2),sal+'.nds'); s=E(sal+'.nds'); inicio(s); ordenes(s,'b*28 w400 up*2 w20 a w300 left w20 up w20 a w900')
s.S.clear(); s.t(200); s.k('b',4,60); s.foto(); s.k('x',1,90); s.foto(); s.e.savestate.save_file(sal+'.st'); s.hoja(sal+'.png',2)
