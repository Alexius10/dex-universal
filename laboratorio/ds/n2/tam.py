import sys; sys.path.insert(0,'/tmp/n2'); from op2 import *; from op2 import rec,est
T=tabla('negro'); T2=tabla('negro2')
mal={k:(TAM[k],rec('negro',T[k])) for k in range(609) if T[k] and TAM[k]!='-' and rec('negro',T[k])!=int(TAM[k],36)}
print('N mal con recursion',len(mal),{hex(k):v for k,v in mal.items()})
F=[firma('negro',a) if a else None for a in T]; F2=[firma('negro2',a) if a else None for a in T2]
R=[];rev=[]
for k,a in enumerate(T2):
    if not a: R.append('-'); continue
    e=rec('negro2',a); sim=k<609 and F[k] and difflib.SequenceMatcher(None,F[k],F2[k]).ratio()>.9
    if sim and TAM[k]!='-' and int(TAM[k],36)!=e: rev.append((hex(k),TAM[k],e)); e=int(TAM[k],36)
    elif e!=est('negro2',a): rev.append((hex(k),'recursion',est('negro2',a),e))
    R.append('0123456789abcdefghijklmnopqrstuvwxyz'[e] if e<36 else '-')
print('revisar',rev); open('/tmp/n2/tam2.txt','w').write(''.join(R))
