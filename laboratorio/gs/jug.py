from j import *; import sys
v=sys.argv[1]; rom=f'/tmp/gs/mej_{v}_gratis.gbc'; ns=[]
s=J(rom); M=s.M; s.t(1500)
for i in range(200):
    s.k('a' if i>20 else 'start',1,30)
    if M[0xda00]==24 and M[0xda01]==7: break
s.k('b',20)
bol=lambda: ([(M[0xd5b8+2*i],M[0xd5b9+2*i]) for i in range(M[0xd5b7])],[hex(M[0xd5e2+i]) for i in range(M[0xd5e1])])
print(v,'mochila',bol(),'fin',M[0xd5b8+2*M[0xd5b7]],M[0xd5e2+M[0xd5e1]],'texto',M[0xd199]&7)
s.ir(24,5,1); s.t(300); s.k('a',60); s.k('b',20); s.k('down',2); s.k('right',2); s.k('up',1); s.k('a',1,200); s.k('a',8); s.k('b',45); s.t(100)
print('inicial',M[0xda2a],'nv',M[0xda2a+31]); s.pb.save_state(open(f'/tmp/gs/mej_{v}.st','wb'))
def abre(claves):
    t=J(rom,f'/tmp/gs/mej_{v}.st'); t.k('b',5); t.k('start',1,60); t.k('down',1); t.k('a',1,60)
    if claves:
        for _ in range(4):
            if claves=='k': t.k('right',1,40); 
            break
    return t
t=abre(''); t.foto('m0'); t.k('right',1,60); t.foto('m1'); t.k('right',1,60); t.foto('m2'); hoja(['m0','m1','m2'],f'/tmp/gs/mj_{v}.png',3)
