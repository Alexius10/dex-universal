# Estados de emulador para las pruebas de GBA: pasa la introducción de cada juego y guarda en la habitación (Rojo Fuego, Verde Hoja) o en el camión (Hoenn).
# Contienen memoria del juego: se quedan en esta carpeta y no se suben. Uso: python3 estados.py
import subprocess,os
G=os.path.dirname(os.path.abspath(__file__))+'/'; R='/home/claude/roms/'
def sb1(s): # partida en memoria (en Rojo Fuego, Verde Hoja y Esmeralda cambia de sitio): el puntero está en la memoria rápida
    subprocess.run([G+'gbarun',R+J[s][0],'load',G+s,'dump','3000000','32768','/tmp/iw.bin'],capture_output=True); d=open('/tmp/iw.bin','rb').read()
    return next((v for i in range(0x4f58 if J[s][1]==0x202552c else 0,0x8000,4) if J[s][1]<=(v:=int.from_bytes(d[i:i+4],'little'))<=J[s][1]+0x80 and J[s][1]),0)
J={'frlab2.st':('fr/pkrofu.gba',0x202552c),'vhhab.st':('vh.gba',0x202552c),'emruta101.st':('em/ind-pes.gba',0x2025a00),'rsruta101.st':('rs/rubi.gba',0),'zafcamion.st':('rs/zafiro.gba',0)}
if __name__=='__main__':
    for s,(r,_) in J.items():
        subprocess.run([G+'gbarun',R+r,'w600','start','w200','a*4','w100','a*280','b*8','w60','save',G+s],capture_output=True); print(s,hex(sb1(s)))
