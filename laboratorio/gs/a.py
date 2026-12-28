from j import *; import sys
v=sys.argv[1]; s=J(f'/tmp/gs/{v}.gbc',f'/tmp/gs/{v}0.st'); M=s.M; ns=[]
s.k('b',30); s.t(60); print(s.mapa())
s.ir(24,5,1); s.t(300)
for i in range(6):
    s.k('a',10); s.foto(f'a{i}'); ns.append(f'a{i}')
s.k('b',20); print(s.mapa())
# bolas en (6,3),(7,3),(8,3): desde la 6.ª columna, fila 4
def a(x,y):
    for _ in range(30):
        _,_,cy,cx=s.mapa()
        if (cx,cy)==(x,y): return True
        if cy<y and False: pass
        s.k('down' if cy<y else 'up' if cy>y else 'right' if cx<x else 'left',1,24)
    return False
print(a(5,4) if False else None, s.mapa())
s.foto('a6'); ns.append('a6')
s.pb.save_state(open(f'/tmp/gs/{v}1.st','wb')); hoja(ns,'/tmp/gs/a.png')
