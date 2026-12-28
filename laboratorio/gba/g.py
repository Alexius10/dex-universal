# g.py rom in out "cmds" -> png out.png
import sys, subprocess
from PIL import Image
rom, ein, eout, cmds = sys.argv[1:5]
a=[ './gbarun', rom ] + (['load', ein] if ein != '-' else []) + cmds.split() + ['shot', eout+'.ppm', 'save', eout]
r=subprocess.run(a, capture_output=True, text=True)
print(''.join(l+'\n' for l in r.stdout.splitlines() if l[:1] in '0123456789abcdef'), end='')
Image.open(eout+'.ppm').resize((360,240)).save(eout+'.png')
