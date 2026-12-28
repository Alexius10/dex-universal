from j import *; import sys
v=sys.argv[1]; s=J(f'/tmp/gs/{v}.gbc',f'/tmp/gs/{v}1.st'); M=s.M; ns=[]
def f(n): s.foto(n); ns.append(n)
s.k('down',2); s.k('right',2); s.k('up',1); print(s.mapa()); f('b0')
s.k('a',1,200); f('b1'); s.k('a',1,60); f('b2'); s.k('a',3); f('b3'); s.k('a',4,60); f('b4')
s.k('b',6,60); f('b5'); s.k('b',10); f('b6')
print('equipo',M[0xda22],'especie',M[0xda2a],'nivel',M[0xda2a+31],'objeto',M[0xda2b],'(146=? restos)')
s.k('b',30); s.t(100); f('b7'); s.pb.save_state(open(f'/tmp/gs/{v}2.st','wb')); hoja(ns,'/tmp/gs/b.png')
