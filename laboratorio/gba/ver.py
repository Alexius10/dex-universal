# ver.py base(e|r|z) entrada(.st|.sav) salida "órdenes; … ": foto tras cada grupo separado por |
import sys,subprocess; from PIL import Image
n,ent,sal,o=sys.argv[1:5]; ROM={'e':'em/ind-pes.gba','r':'rs/rubi.gba','z':'rs/zafiro.gba'}[n]; a=['load' if ent.endswith('.st') else 'sav',ent]; g=o.split('|')
if ent.endswith('.sav'): a+='w600 start w200 a*2 w200 a w60 a w500'.split()
for i,x in enumerate(g): a+=x.split()+['shot',f'_{sal}{i}.ppm']
print(subprocess.run(['./run.sh','/home/claude/roms/'+ROM,*a,'savout',sal+'.sav','save',sal+'.st'],capture_output=True,text=True).stdout.strip())
L=[Image.open(f'_{sal}{i}.ppm') for i in range(len(g))]; c=6; W=Image.new('RGB',(244*c,164*((len(L)+c-1)//c)),'white')
for i,x in enumerate(L): W.paste(x,(244*(i%c),164*(i//c)))
W.save(sal+'.png')
