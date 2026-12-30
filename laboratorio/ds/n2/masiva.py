import sys,json; sys.path.insert(0,'/tmp/n2'); from des import *
for G in('negro2','blanco2'):
    for n in ['9']+[str(o[0]) for o in json.load(open(f'/tmp/n2/{G}/ov.json'))]:
        d,b=abre(G,n); p=0
        while p<len(d)-80:
            k=0
            while p+8*k+8<=len(d):
                m,e,f,a,z,r=struct.unpack_from('<HHBBBB',d,p+8*k)
                if not(0<m<615 and 0<e<650 and f<4 and 5<a<=z<=70 and z-a<20 and r==0): break
                k+=1
            if k>=8: print(G,n,hex(b+p),k,[struct.unpack_from('<HHBBBB',d,p+8*j) for j in range(k)]); p+=8*k
            else: p+=2
