# recompila mejoras.c y actualiza las plantillas de parches5.js: COD (Negro y Blanco) y COD_B2 (solo lo que cambia en Negro 2 y Blanco 2)
import subprocess,re,os
A=os.path.dirname(os.path.abspath(__file__)); p=A+'/../../app/src/lib/rom/parches5.js'; s=open(p).read()
def compila(*d): return dict(re.findall(r"  (\w+): '(.*?)'",subprocess.check_output(['python3',A+'/../asm4/tpl_c.py',A+'/mejoras.c',*d],text=True)))
bw,b2=compila(),compila('-DB2W2')
for k,v in bw.items():
    s,c=re.subn(r"^  %s: '.*?',( // C)$"%k,lambda m:f"  {k}: '{v}', // C",s,flags=re.M); assert c==1,(k,c)
l=''.join(f"  {k}: '{v}',\n" for k,v in b2.items() if v!=bw[k])
s,c=re.subn(r"(?<=// C2\n).*?(?=\}; // fin C2)",lambda m:l,s,flags=re.S); assert c==1
open(p,'w').write(s)
