# Ejecuta ReadTrainerParty y GetTrainerName del juego en PyBoy para una lista de (clase, id) y devuelve lo que carga
import sys, json
from pyboy import PyBoy
def correr(rom, pares, rtp=0x5771, gtn=0x5939, bank=0x0e):
    pb=PyBoy(rom, window='null', sound_emulated=False)
    for i in range(900): pb.tick()
    out=[]
    T=0xc200
    for cl,i in pares:
        res={}
        for nombre,addr in (('equipo',rtp),('nombre',gtn)):
            code=[0x3e,bank,0x21,addr&255,addr>>8,0xcf,0x18,0xfe]
            for k,b in enumerate(code): pb.memory[T+k]=b
            pb.memory[0xd22f]=cl; pb.memory[0xd231]=i; pb.memory[0xcfc0]=pb.memory[0xcfc0]&0xfe
            rf=pb.register_file; rf.B=i; rf.C=cl
            rf.PC=T
            for f in range(40):
                pb.tick()
                if pb.register_file.PC==T+6: break
            if pb.register_file.PC!=T+6: res[nombre+'_error']='no terminó'; continue
            if nombre=='equipo':
                n=pb.memory[0xd280]
                res['n']=n
                res['mons']=[[pb.memory[0xd288+k*0x30+o] for o in (0,1,2,3,4,5,0x1f)] for k in range(min(n,6))]
            else:
                res['nombre']=[pb.memory[0xd073+k] for k in range(11)]
        out.append(res)
    pb.stop(save=False)
    return out
if __name__=='__main__':
    pares=json.loads(sys.argv[2])
    print(json.dumps(correr(sys.argv[1], pares)))
