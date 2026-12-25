# recompila los .c y pone las plantillas entre las marcas de ivev3.js
import subprocess,re,sys,os
A=os.path.dirname(os.path.abspath(__file__)); p=A+'/../../app/src/lib/rom/ivev3.js'; s=open(p).read()
for j in('fr','e','rs'):
    if not os.path.exists(f'{A}/ivev_{j}.c'): continue
    t=subprocess.check_output([sys.executable,A+'/tpl3.py',f'{A}/ivev_{j}.c'],text=True).rstrip('\n'); assert 'uidiv' not in t
    s,c=re.subn(rf'(// <{j}>\n).*?(// </{j}>)',lambda m:m[1]+t+'\n  '+m[2],s,flags=re.S); assert c==1,j
open(p,'w').write(s)
