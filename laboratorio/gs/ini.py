from j import *
import sys
v=sys.argv[1]; s=J(f'/tmp/gs/{v}.gbc'); s.t(1500); ns=[]
for i in range(16):
    for _ in range(10): s.k('a' if i>1 else 'start',1,30)
    s.foto(f'i{i}'); ns.append(f'i{i}')
    print(i,s.mapa(),end=' ')
hoja(ns,'/tmp/gs/ini.png',5); s.pb.save_state(open(f'/tmp/gs/{v}0.st','wb'))
