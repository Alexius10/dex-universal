# recompila ivev.c y actualiza las plantillas de parches4.js
import subprocess,re
t=subprocess.check_output(['python3','/home/claude/dex-universal/tools/asm4/tpl_c.py','/home/claude/dex-universal/tools/asm4/ivev.c'],text=True)
p='/home/claude/dex-universal/app/src/lib/rom/parches4.js'; s=open(p).read()
for k,v in re.findall(r"  (\w+): '(.*?)'",t):
    n='iv'+k.capitalize(); s,c=re.subn(r"^  %s: '.*?',$"%n,lambda m:f"  {n}: '{v}',",s,flags=re.M); assert c==1,(n,c)
open(p,'w').write(s)
