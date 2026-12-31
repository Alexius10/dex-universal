# pon.py origen destino hexviejo hexnuevo
import sys,shutil,mmap
a,b,x,y=sys.argv[1:]; x,y=bytes.fromhex(x),bytes.fromhex(y); a!=b and shutil.copy(a,b); f=open(b,'r+b'); m=mmap.mmap(f.fileno(),0); i=m.find(x); n=0
while i>=0: m[i:i+len(y)]=y; n+=1; i=m.find(x,i+1)
print('sitios',n)
