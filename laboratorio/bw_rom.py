"""Lector de ROM de Pokémon Negro/Blanco (Gen 5): NARC, textos y tablas de datos."""
import struct, ndspy.rom, ndspy.narc

def abrir(ruta):
    return ndspy.rom.NintendoDSRom.fromFile(ruta)

def narc(rom, ruta):
    return ndspy.narc.NARC(rom.getFileByName(ruta)).files

def textos(datos):
    """Descifra un archivo de texto de Gen 5. Devuelve lista de cadenas (sección 1)."""
    nsec, nent, tam_sec, _ = struct.unpack_from('<HHII', datos, 0)
    off_sec = struct.unpack_from('<I', datos, 12)[0]
    out = []
    for i in range(nent):
        off, ln, _ = struct.unpack_from('<IHH', datos, off_sec + 4 + i * 8)
        base = off_sec + off
        cods = list(struct.unpack_from(f'<{ln}H', datos, base))
        clave = cods[-1] ^ 0xFFFF
        dec = [0] * ln
        for j in range(ln - 1, -1, -1):
            dec[j] = cods[j] ^ clave
            clave = ((clave >> 3) | (clave << 13)) & 0xFFFF
        s = []
        for c in dec:
            if c == 0xFFFF: break
            if c == 0xFFFE: s.append('\n')
            elif c == 0xF100: s.append('{VAR}')
            else: s.append(chr(c))
        out.append(''.join(s))
    return out
