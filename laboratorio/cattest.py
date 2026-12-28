# Ejecuta el cálculo de daño de Cristal (jugador y rival) en PyBoy y dice si usa Ataque o Ataque Especial
import sys
from pyboy import PyBoy
def correr(rom, movs):
    pb=PyBoy(rom, window='null', sound_emulated=False)
    for i in range(900): pb.tick()
    T=0xc200; out={}
    for lado,addr in (('jugador',0x52e2),('rival',0x53f6)):
        for mv,tipo in movs:
            code=[0x3e,0x0d,0x21,addr&255,addr>>8,0xcf,0x18,0xfe]
            for k,b in enumerate(code): pb.memory[T+k]=b
            for a in range(0xc600,0xc700): pb.memory[a]=0
            for a in range(0xd200,0xd260): pb.memory[a]=0
            pb.memory[0xc666]=0  # sin crítico
            if lado=='jugador': pb.memory[0xc60f]=mv; pb.memory[0xc611]=40; pb.memory[0xc612]=tipo
            else: pb.memory[0xc608]=mv; pb.memory[0xc60a]=40; pb.memory[0xc60b]=tipo
            # estadísticas: defensa 0x11, def. esp. 0x22 (rival y jugador)
            for base in (0xd21c,0xc642):
                pb.memory[base]=0; pb.memory[base+1]=0x11
            for base in (0xd222,0xc648):
                pb.memory[base]=0; pb.memory[base+1]=0x22
            rf=pb.register_file; rf.PC=T
            for f in range(40):
                pb.tick()
                if pb.register_file.PC==T+6: break
            ok=pb.register_file.PC==T+6
            out[(lado,mv)]=(ok, hex(pb.register_file.C))
    pb.stop(save=False); return out
if __name__=='__main__':
    movs=[(7,0x14),(85,0x17),(242,0x1b),(33,0x00)]
    for k,v in correr(sys.argv[1],movs).items(): print(k,v)
