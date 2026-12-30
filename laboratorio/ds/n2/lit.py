# lit.py juego valor[,..]: quien carga ese valor de la tabla de constantes, o lo fabrica con movs/adds
import sys,json,re; sys.path.insert(0,'/tmp/n2'); from des import *
G=sys.argv[1]; V=[int(x,16) for x in sys.argv[2].split(',')]; sol=sys.argv[3].split(',') if len(sys.argv)>3 else ['9','12','36']
for n in sol:
    d,b=abre(G,n)
    for p in range(0,len(d)-3,2):
        h=d[p]|d[p+1]<<8
        if h>>11==9:
            q=((p+4)&~3)+4*(h&255)
            if q+4<=len(d) and struct.unpack_from('<I',d,q)[0] in V: print(n,hex(b+p),'ldr',hex(struct.unpack_from('<I',d,q)[0]))
        if h>>11==4: # movs
            r=h>>8&7
            for k in range(2,10,2):
                h2=struct.unpack_from('<H',d,p+k)[0] if p+k+2<=len(d) else 0
                if h2>>11==6 and (h2>>8&7)==r and (h&255)+(h2&255) in V and (h&255)>0x40: print(n,hex(b+p),'movs+adds')
                if h2>>11==0 and (h2&7)==r and (h2>>3&7)==r and (h&255)<<(h2>>6&31) in V: print(n,hex(b+p),'movs<<')
