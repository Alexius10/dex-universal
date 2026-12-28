# partida nueva desde cero en cualquier ROM de Platino hasta la habitación: arranque.py rom estado_sal
import sys; from emu import *
def ordenes(s,t):
    for c in t.split():
        if c=='foto': s.foto()
        elif c[0]=='w' : s.t(int(c[1:]))
        elif c.startswith('toca:'): x,y=map(int,c[5:].split(',')); s.toca(x,y)
        elif ':' in c: k,n=c.split(':'); s.t(int(n),K[k]); s.t(2)
        else: k,_,n=c.partition('*'); s.k(k,int(n or 1),24)
INTRO="w900 a*6 w60 a*72 w60 a*2 w60 toca:120,80 w10 toca:120,80 w250 b w60 a w60 down*2 a w60 a*106 w60 a w200 toca:128,97 w100 toca:128,97 w200 a*120 a*12 w0 a*12 w200 a*8 w200 b*6 w200 b*6 w260 b*4 w300 b*24 w300"
if __name__=='__main__':
    s=E(sys.argv[1]); ordenes(s,INTRO); s.e.savestate.save_file(sys.argv[2])
    if len(sys.argv)>3: ordenes(s,sys.argv[3]); s.foto(); s.hoja('/tmp/e2.png')
