# v2.03: 2.ª generación en el emulador: inicial, salvajes y Huevo con otra probabilidad de variocolor. uso: vario2emu.py rom.gbc combates salida.png
import sys,random; from pyboy import PyBoy; from PIL import Image
f,NC,sal=sys.argv[1],int(sys.argv[2]),sys.argv[3]; pb=PyBoy(f,window='null',sound_emulated=False,log_level='CRITICAL'); M=pb.memory; R=random.Random(7)
d=open(f,'rb').read(); cr=b'CRYSTAL' in d[0x134:0x144] or b'BYT' in d[0x134:0x144]; mg,mm=(0xdcb5,0xdcb6) if cr else (0xda00,0xda01)
i=d.find(bytes.fromhex('782271fa')); dv=d[i-2]|d[i-1]<<8 # wEnemyMonDVs
W=lambda a:M[1,a] # la memoria de trabajo de Cristal va por bancos: siempre el 1
def t(n):
    for _ in range(n): pb.tick(1,False)
    pb.tick()
def k(x,w=20): pb.button(x,16 if x in('up','down','left','right') else 8); t(w)
t(1500)
for i in range(260):
    k('a' if i>20 else 'start',30)
    if M[mg]==24 and M[mm]==7: break
def ir(g,m,w):
    nw,st,hm=(0xd146,0xd432,0xff9f) if cr else (0xd043,0xd159,0xffa1)
    for _ in range(40):
        M[nw]=w; M[nw+1]=g; M[nw+2]=m; M[hm]=0xf5; M[st]=1; t(150)
        if (M[mg],M[mm])==(g,m): return
        k('b'); k('b')
n=lambda x,c=1,w=40:[k(x,w) for _ in range(c)]
pc=0xdcd7 if cr else 0xda22; bt=0xd22d if cr else 0xd116
n('b',20); ir(24,5,1); t(300); n('a',60); n('b',70 if cr else 20); n('down',0 if cr else 2); n('right',2); n('up'); n('a',1,200); n('a',20 if cr else 8); n('b',60); t(100)
vario=lambda a,b:(a&0x2f)==0x2a and b==0xaa; m1=pc+8; ini=(M[m1+21],M[m1+22]); print('equipo',M[pc],'especie',M[m1],'DV %02x%02x'%ini,'VARIOCOLOR' if vario(*ini) else '')
ir(24,3,1); t(100); V=[]; fotos=[]
import io; st=io.BytesIO(); pb.save_state(st)
for c in range(NC): # cada vez desde el mismo punto, con otra espera: salen Pokémon distintos
    st.seek(0); pb.load_state(st); t(R.randrange(5,400))
    for i in range(400):
        if W(bt): break
        k(R.choice(['up','down','left','left','right']),12)
    if not W(bt): continue
    t(260); a,b=W(dv),W(dv+1); V.append((0,a,b))
    if len(fotos)<4 or (vario(a,b) and len(fotos)<8): fotos.append(pb.screen.image.convert('RGB').copy())
print(f,'salvajes',len(V),'variocolor',sum(vario(a,b) for _,a,b in V),['%02x%02x'%(a,b) for _,a,b in V][:30])
o=Image.new('RGB',(160*4,144*2)); [o.paste(x,(160*(i%4),144*(i//4))) for i,x in enumerate(fotos[:8])]; o.save(sal); pb.stop(save=False)
