# ordenes.py rom orden [n]: desensambla la rutina de una orden de guion de Negro/Blanco (Negro)
import sys,glob,struct,subprocess
f=glob.glob('/tmp/nb/cod_negro/ov10_*')[0]; d=open(f,'rb').read(); b=int(f.split('_')[-1][:-4],16)
for c in sys.argv[2].split(','):
    c=int(c,16); a=struct.unpack_from('<I',d,0x1b790+(c-0xB5)*4)[0]&~1; o='21' if a>=0x2188000 else '10'; print('==',hex(c),hex(a),'ov'+o)
    print(subprocess.run(['python3','dz.py',sys.argv[1],o,hex(a)]+sys.argv[3:4],capture_output=True,text=True).stdout)
