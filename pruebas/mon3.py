# fabrica un Pokémon de 3.ª generación en la memoria (equipo) para mirar su pantalla de datos: poner(dirección, …) → órdenes para gbarun
import struct
ORD=['GAEM','GAME','GEAM','GEMA','GMAE','GMEA','AGEM','AGME','AEGM','AEMG','AMGE','AMEG','EGAM','EGMA','EAGM','EAMG','EMGA','EMAG','MGAE','MGEA','MAGE','MAEG','MEGA','MEAG']
def mon(pid,especie=6,ivs=(1,2,3,4,5,6),evs=(10,20,30,40,50,60),nivel=50,otid=0x0001b1a1,nombre='A',exp=125000,huevo=0):
    G=struct.pack('<HHIBBH',especie,0,exp,0,70,0); A=struct.pack('<4H4B',10,45,52,0,35,40,25,0); Ev=bytes(evs)+bytes(6)
    iv=sum(v<<(5*i) for i,v in enumerate(ivs))|huevo<<30; M=struct.pack('<BBHII',0,88,(4<<11)|nivel,iv,0)
    S={'G':G,'A':A,'E':Ev,'M':M}; d=b''.join(S[c] for c in ORD[pid%24]); ck=sum(struct.unpack('<24H',d))&0xffff; k=pid^otid
    enc=b''.join(struct.pack('<I',x^k) for x in struct.unpack('<12I',d)); n=bytes([0xbb+ord(c)-65 for c in nombre])+b'\xff'; n=n+b'\0'*(10-len(n))
    return struct.pack('<II',pid,otid)+n+struct.pack('<BB',7,2|(6 if huevo else 0))+b'\xbb\xff\0\0\0\0\0'+b'\0'+struct.pack('<HH',ck,0)+enc+struct.pack('<IBBHHHHHHH',0,nivel,255,100,120,101,102,103,104,105)
def poner(a,b): return ' '.join(f'poke {a+i:x} {x:x}' for i,x in enumerate(b))
def lee32(rom,st,a):
    import subprocess,re; o=subprocess.run(['/home/claude/tools/gba/gbarun',rom,'load',st,'peek32',f'{a:x}','0'],capture_output=True,text=True).stdout
    return int(re.search(f'(?m)^{a:08x}: *(?:0x)?([0-9a-f]+)',o)[1],16)
