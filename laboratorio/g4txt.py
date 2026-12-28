import struct
def textos4(d, crudo=False):
    n, seed = struct.unpack_from('<HH', d, 0)
    key = (seed * 0x2FD) & 0xFFFF
    out = []
    for i in range(n):
        k2 = (key * (i + 1)) & 0xFFFF; rk = k2 | (k2 << 16)
        off = struct.unpack_from('<I', d, 4 + i * 8)[0] ^ rk
        ln = struct.unpack_from('<I', d, 8 + i * 8)[0] ^ rk
        k = (0x91BD3 * (i + 1)) & 0xFFFF
        cs = []
        for j in range(ln):
            c = struct.unpack_from('<H', d, off + j * 2)[0] ^ k
            k = (k + 0x493D) & 0xFFFF
            cs.append(c)
        out.append(cs)
    return out
