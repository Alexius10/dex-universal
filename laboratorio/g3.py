import struct
CH={0x00:' '}
for i in range(10): CH[0xA1+i]=str(i)
for i in range(26): CH[0xBB+i]=chr(65+i); CH[0xD5+i]=chr(97+i)
CH.update({0xAB:'!',0xAC:'?',0xAD:'.',0xAE:'-',0xAF:'·',0xB0:'…',0xB1:'“',0xB2:'”',0xB3:'‘',0xB4:'’',0xB5:'♂',0xB6:'♀',0xB8:',',0xB9:'×',0xBA:'/'})
INV={v:k for k,v in CH.items()}
def enc(s): return bytes(INV[c] for c in s)
def dec(b, desconocido='·'):
    out=''
    for x in b:
        if x==0xFF: break
        out+=CH.get(x,desconocido+'%02X'%x if desconocido=='#' else desconocido)
    return out
def u16(d,o): return struct.unpack_from('<H',d,o)[0]
def u32(d,o): return struct.unpack_from('<I',d,o)[0]
