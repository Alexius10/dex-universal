# recompila mejoras.c y actualiza las plantillas COD de parches5.js
import subprocess,re,os
A=os.path.dirname(os.path.abspath(__file__)); t=subprocess.check_output(['python3',A+'/../asm4/tpl_c.py',A+'/mejoras.c'],text=True)
p=A+'/../../app/src/lib/rom/parches5.js'; s=open(p).read()
for k,v in re.findall(r"  (\w+): '(.*?)'",t):
    s,c=re.subn(r"^  %s: '.*?',( // C)$"%k,lambda m:f"  {k}: '{v}', // C",s,flags=re.M); assert c==1,(k,c)
open(p,'w').write(s)
