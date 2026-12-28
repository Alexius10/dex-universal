"""Lectura/escritura de partidas de Pokémon Negro/Blanco (formato PK5)."""
import struct

ORDENES = ['ABCD','ABDC','ACBD','ACDB','ADBC','ADCB','BACD','BADC','BCAD','BCDA','BDAC','BDCA',
           'CABD','CADB','CBAD','CBDA','CDAB','CDBA','DABC','DACB','DBAC','DBCA','DCAB','DCBA']

def _prng(semilla, n):
    out = []
    for _ in range(n):
        semilla = (semilla * 0x41C64E6D + 0x6073) & 0xFFFFFFFF
        out.append(semilla >> 16)
    return out

def _xor(datos, semilla):
    pal = struct.unpack(f'<{len(datos)//2}H', datos)
    k = _prng(semilla, len(pal))
    return struct.pack(f'<{len(pal)}H', *(a ^ b for a, b in zip(pal, k)))

def descifrar(pk):
    """pk: 136 (caja) o 220 (equipo) bytes cifrados -> bytes descifrados en orden ABCD."""
    pid, _, chk = struct.unpack_from('<IHH', pk, 0)
    cuerpo = _xor(bytes(pk[8:136]), chk)
    orden = ORDENES[((pid >> 13) & 31) % 24]
    bloques = {orden[i]: cuerpo[i*32:(i+1)*32] for i in range(4)}
    plano = bytes(pk[:8]) + b''.join(bloques[c] for c in 'ABCD')
    if len(pk) > 136:
        plano += _xor(bytes(pk[136:]), pid)
    return plano

def cifrar(plano):
    pid = struct.unpack_from('<I', plano, 0)[0]
    chk = sum(struct.unpack('<64H', plano[8:136])) & 0xFFFF
    cab = bytearray(plano[:8]); struct.pack_into('<H', cab, 6, chk)
    orden = ORDENES[((pid >> 13) & 31) % 24]
    bl = {c: plano[8 + i*32: 8 + (i+1)*32] for i, c in enumerate('ABCD')}
    cuerpo = b''.join(bl[c] for c in orden)
    out = bytes(cab) + _xor(cuerpo, chk)
    if len(plano) > 136:
        out += _xor(bytes(plano[136:]), pid)
    return out

def checksum_ok(plano):
    return (sum(struct.unpack('<64H', plano[8:136])) & 0xFFFF) == struct.unpack_from('<H', plano, 6)[0]

def texto_pk(b):
    s = []
    for i in range(0, len(b), 2):
        c = struct.unpack_from('<H', b, i)[0]
        if c == 0xFFFF: break
        s.append(chr(c))
    return ''.join(s)
