from lab import *
def frio(rom):
    s=E(rom); s.t(900); s.k('a',8,60); s.t(60); s.toca(128,157,120)
    for i in range(52): s.k('a',1,70)
    for i in range(54): s.k('a',1,70)
    s.t(60); s.foto(); s.k('up',2,30,16); s.t(30); s.foto(); s.k('a',1,60); s.foto(); return s
