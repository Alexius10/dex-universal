# DeSmuME desde Python (pip install py-desmume): teclas, pantalla táctil, memoria y capturas
import os; os.environ["SDL_VIDEODRIVER"]="dummy"
from desmume.emulator import DeSmuME
from desmume.controls import keymask, Keys
from PIL import Image
K={k[4:].lower():keymask(getattr(Keys,k)) for k in dir(Keys) if k.startswith('KEY_')}
class E:
    def __init__(s,rom,est=None):
        s.e=DeSmuME(); s.e.open(rom); s.e.volume_set(0); s.m=s.e.memory; s.S=[]
        if est: s.e.savestate.load_file(est)
    def t(s,n,k=0):
        for _ in range(n): s.e.input.keypad_update(k); s.e.cycle(False)
    def k(s,x,n=1,w=20,d=6):
        for _ in range(n): s.t(d,K[x]); s.t(w)
    def toca(s,x,y,w=30): s.e.input.touch_set_pos(x,y); s.t(6); s.e.input.touch_release(); s.t(w)
    def r8(s,a): return s.m.unsigned.read_byte(a)
    def r16(s,a): return s.m.unsigned.read_short(a)
    def r32(s,a): return s.m.unsigned.read_long(a)
    def foto(s): s.S.append(s.e.screenshot().convert('RGB').copy())
    def lamina(s,f,c=8):
        W=Image.new('RGB',(256*c,384*((len(s.S)+c-1)//c)))
        for i,x in enumerate(s.S): W.paste(x,(256*(i%c),384*(i//c)))
        W.resize((W.width*3//4,W.height*3//4)).save(f)
