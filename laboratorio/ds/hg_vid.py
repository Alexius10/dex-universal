import sys,numpy as np; sys.argv=[sys.argv[0]]+sys.argv[1:]; from lab import *
q,rom,dst=sys.argv[1:4]
src=open('/tmp/hgv/pr.py').read(); ini=mon(150,60)+h(293); EXT=eval(src[src.index('EXT=')+4:src.index('FIN,')].split('\n')[0])
f=con(rom,EXT[q]+FIN,dst+'.nds'); s=hab(f); s.t(400); V=[]; neg=[False]
def g(n,k=0):
    for i in range(n):
        s.t(1,k)
        if i%4==0:
            im=np.array(s.e.screenshot().convert('RGB')); V.append(im)
            if im[:192].mean()<4: neg[0]=True
def paso(t,n=30):
    if not neg[0]: g(n,K[t]); g(4)
if q=='arbol':
    g(30); g(4,K['left']); g(30); neg[0]=False
    for i in range(14):
        if not neg[0]: g(6,K['a']); g(60)
    neg[0]=True
elif q=='safari':
    for _ in range(3): paso('up',60); 
    s.e.savestate.save_file(dst+'.st')
    # mismo camino que en pr.py + sf.py, sin grabar
    for _ in range(14):
        s.k('left',1,30,30); s.k('right',1,30,30); s.t(60,K['up'])
    s.k('down',1,20,16); s.t(100,K['right']); s.t(70,K['up']); V.clear(); neg[0]=False
    for i in range(30): paso('right',26); paso('left',26); paso('up',20)
else:
    for i in range(30): paso('left',34); paso('right',34)
g(620); np.save(dst+'.npy',np.array(V)); print(q,len(V),neg)
