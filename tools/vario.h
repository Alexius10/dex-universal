// v2.03: probabilidad de variocolor. El Pokémon sale variocolor de verdad: se le cambia el número de personalidad por otro que lo sea para
// el jugador y que conserve naturaleza (resto de 25), sexo y habilidad (byte bajo) y, en Unown, la letra. Quién sale se decide con el propio
// número (no con otra tirada): así un Huevo al eclosionar o un errante que reaparece no cambian de opinión.
typedef unsigned int u32; typedef unsigned short u16; typedef unsigned char u8;
#define LETRA(p) ((((p) >> 18) & 0xc0) | (((p) >> 12) & 0x30) | (((p) >> 6) & 0xc) | ((p) & 3))
static inline __attribute__((always_inline)) u32 vario(u32 p, u32 id, u32 tope, int unown) {
  u32 x = (id ^ (id >> 16)) & 0xffff, h = (p ^ (p >> 15)) * 0x9e3779b1u, i, j, resto = (p >> 16) * 11 + (p & 0xffff);
  if ((h >> 16) >= tope || (((p ^ (p >> 16)) & 0xffff) ^ x) < 8) return p;
  for (i = 0; i < 0x10000; i += unown ? 1 : 0x100) {
    u32 lo = (p + (((p >> 16) & 0xff) << 8) + i) & 0xffff;
    for (j = 0; j < 8; j++) {
      u32 hi = lo ^ x ^ j;
      if ((hi * 11 + lo + 800000 - resto) * 0xc28f5c29u > 0x0a3d70a3u) continue; // ¿misma naturaleza? 65536 = 11 (mód. 25)
      if (unown) { u32 q = hi << 16 | lo, a = LETRA(q), b = LETRA(p), m; for (m = 224; m >= 28; m >>= 1) { if (a >= m) a -= m; if (b >= m) b -= m; } if (a != b) continue; }
      return hi << 16 | lo;
    }
  }
  return p;
}
