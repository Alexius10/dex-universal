# recompila ivevhg.c y actualiza las plantillas ivPintaHG e ivTeclaHG de parches4.js
import subprocess,re,os
A=os.path.dirname(os.path.abspath(__file__)); t=subprocess.check_output(['python3',A+'/tpl_c.py',A+'/ivevhg.c'],text=True)
p=A+'/../../app/src/lib/rom/parches4.js'; s=open(p).read()
for k,v in re.findall(r"  (\w+): '(.*?)'",t):
    n='iv'+k.capitalize()+'HG'; s,c=re.subn(r"^  %s: '.*?',$"%n,lambda m:f"  {n}: '{v}',",s,flags=re.M); assert c==1,(n,c)
open(p,'w').write(s)
