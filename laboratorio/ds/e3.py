import sys; from emu import *
s=E(sys.argv[1]); b=0x1ff86c0
def ver(n): 
    m=[i for i in range(20000) if s.r8(b+i)!=(i*7&255)]; print(n,'contador',s.r32(0x1ff869c),'pisados',len(m),flush=True)
def do(c):
    for x in c.split():
        if x=='foto': s.foto()
        elif x[0]=='w': s.t(int(x[1:]))
        elif x.startswith('toca:'): X,Y=map(int,x[5:].split(',')); s.toca(X,Y)
        elif ':' in x: k,n=x.split(':'); s.t(int(n),K[k]); s.t(2)
        else: k,_,n=x.partition('*'); s.k(k,int(n or 1),24)
do('w900 a*6 w60'); ver('intro')
for fase in sys.argv[2:]: do(fase); ver(fase[:30])
s.hoja('/tmp/e3.png'); s.e.savestate.save_file('/tmp/pt_e3.st')
