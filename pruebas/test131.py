# v1.70: naturaleza, IV y EV en los cinco juegos de GBA, en el emulador: las 25 naturalezas, los números y la vuelta
import sys,os,subprocess,hashlib; sys.path[:0]=['/home/claude/pruebas']; from mon3 import *; from PIL import Image
G='/home/claude/tools/gba/'; mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
def corre(rom,st,c):
    a=[G+'gbarun',rom,'load',st]; n=0
    for x in c.split():
        if x=='foto': a+=['shot',f'/tmp/_t{n}.ppm']; n+=1
        else: a.append(x)
    subprocess.run(a,capture_output=True); return [Image.open(f'/tmp/_t{k}.ppm').convert('RGB').copy() for k in range(n)]
Y=(40,53,92,66,79) # At, Def, Vel, AtE, DefE
def color(im,c): return [k for k in range(5) if any(all(abs(a-b)<10 for a,b in zip(im.getpixel((x,y)),c)) for x in range(215,238) for y in range(Y[k],Y[k]+11))]
sys.path.insert(0,G); from estados import sb1 # estados: laboratorio/gba/estados.py; la partida cambia de sitio en memoria
VE=lambda st:f'poke 2024029 1 poke {sb1(st)+0xee0+0x105:x} 1 '; EM=sb1('emruta101.st')+0x137c
for q,rom,st,pre in (('Rojo Fuego','/home/claude/roms/fr/pkrofu.gba',G+'frlab2.st',VE('frlab2.st')),('Verde Hoja','/home/claude/roms/vh.gba',G+'vhhab.st',VE('vhhab.st'))):
    subprocess.run(['node','/home/claude/pruebas/iv3.mjs',rom,'/tmp/t131.gba'],check=True,capture_output=True); A='w30 start w40 a w120 a w40 a w200 right w80 '; m=0
    for n in range(25):
        im,=corre('/tmp/t131.gba',st,pre+poner(0x2024284,mon(n))+' '+A+'foto'); r,b=color(im,(0xe8,0x30,0)),color(im,(0x68,0x90,0xf0)); m+=(r,b)!=(([],[]) if n//5==n%5 else ([n//5],[n%5]))
    ok(not m,f'{q}: colores de las naturalezas')
    f=corre('/tmp/t131.gba',st,pre+poner(0x2024284,mon(0))+' '+A+'foto a w20 foto a w20 foto a w20 foto a w20 right w80 left w80 foto'); h=[hashlib.md5(x.tobytes()).hexdigest() for x in f]
    ok(len(set(h[:3]))==3 and h[3]==h[0]==h[4],f'{q}: datos, IV, EV y vuelta; al cambiar de página se quita')
    # los EV puestos como IV dan los mismos dibujos de números
    x=(7,18,29,30,11,2); p=corre('/tmp/t131.gba',st,pre+poner(0x2024284,mon(0,ivs=x,evs=(0,)*6))+' '+A+'a w20 foto')[0]; e=corre('/tmp/t131.gba',st,pre+poner(0x2024284,mon(0,ivs=(0,)*6,evs=x))+' '+A+'a w20 a w20 foto')[0]; z=(205,20,239,103); ok(p.crop(z).tobytes()==e.crop(z).tobytes(),f'{q}: IV y EV leídos en el mismo orden')
# Esmeralda, Rubí y Zafiro: además, sin colores la página es igual que la del juego original salvo el botón de arriba
E=[(130,74),(130,90),(216,90),(216,58),(216,74)]
def color2(im,c): return [k for k,(a,b) in enumerate(E) if any(all(abs(u-v)<10 for u,v in zip(im.getpixel((x,y)),c)) for x in range(a,a+(46 if a<200 else 22)) for y in range(b,b+11))]
for q,rom,st,pre,eq,az in (('Esmeralda','/home/claude/roms/em/ind-pes.gba',G+'emruta101.st',f'poke {EM:x} 1 poke {EM+1:x} 80 poke 20244e9 1 ',0x20244ec,(0,136,184)),*((n,f'/home/claude/roms/rs/{r}.gba',G+t,'poke 2026a54 1 poke 2026a55 80 poke 3004360 1 ',0x3004370,None) for n,r,t in (('Rubí','rubi','rsruta101.st'),('Zafiro','zafiro','zafcamion.st')))):
    subprocess.run(['node','/home/claude/pruebas/iv3.mjs',rom,'/tmp/t131.gba'],check=True,capture_output=True); A='w30 start w40 a w120 a w40 a w200 right w80 '; m=0; ro=(224,8,8) if az else (255,0,0); az=az or (0,140,189)
    for n in range(25):
        im,=corre('/tmp/t131.gba',st,pre+poner(eq,mon(n,especie=280))+' '+A+'foto'); r,b=color2(im,ro),color2(im,az); m+=(r,b)!=(([],[]) if n//5==n%5 else ([n//5],[n%5]))
        if n==0: o,=corre(rom,st,pre+poner(eq,mon(n,especie=280))+' '+A+'foto'); z=(0,16,240,160); ok(im.crop(z).tobytes()==o.crop(z).tobytes() and im.crop((0,0,170,16)).tobytes()==o.crop((0,0,170,16)).tobytes(),f'{q}: con naturaleza neutra, igual que el original')
    ok(not m,f'{q}: colores de las naturalezas ({m})')
    f=corre('/tmp/t131.gba',st,pre+poner(eq,mon(0,especie=280))+' '+A+'foto a w20 foto a w20 foto a w20 foto a w20 right w80 foto left w80 foto left w80 right w80 foto'); h=[hashlib.md5(x.tobytes()).hexdigest() for x in f]
    ok(len(set(h[:3]))==3 and h[3]==h[0]==h[5]==h[6],f'{q}: datos, IV, EV y vuelta; al cambiar de página se quita')
    o=corre(rom,st,pre+poner(eq,mon(0,especie=280))+' '+A+'w20 w20 w20 w20 right w80 foto')[0]; ok(o.tobytes()==f[4].tobytes(),f'{q}: la página de movimientos, igual que la original')
    x=(7,18,29,30,11,2); p=corre('/tmp/t131.gba',st,pre+poner(eq,mon(0,especie=280,ivs=x,evs=(0,)*6))+' '+A+'a w20 foto')[0]; e=corre('/tmp/t131.gba',st,pre+poner(eq,mon(0,especie=280,ivs=(0,)*6,evs=x))+' '+A+'a w20 a w20 foto')[0]; z=(126,56,240,104); ok(p.crop(z).tobytes()==e.crop(z).tobytes() and len(set(p.crop(z).get_flattened_data()))>3,f'{q}: IV y EV leídos en el mismo orden')
print('FALLOS',mal); raise SystemExit(mal)
