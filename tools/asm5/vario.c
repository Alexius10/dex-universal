#include "../vario.h"
// 5.ª generación: la naturaleza va aparte y la habilidad es el bit 16. En los salvajes, el bit 31 es la paridad de los demás: se respeta
extern u8 tope[];
u32 vario5(u32 p, u32 id, u32 modo) {
  u32 x = (id ^ (id >> 16)) & 0xffff, h = (p ^ (p >> 15)) * 0x9e3779b1u, lo = p & 0xffff, q = (lo ^ x) & 1, j;
  if (modo != 2 || (h >> 16) >= (u32)tope || (((p ^ (p >> 16)) & 0xffff) ^ x) < 8) return p;
  if ((((lo ^ x) >> 15) & 1) != q) lo ^= 0x8000;
  j = (q ^ (p >> 16)) & 1; j |= (p >> 20) & 6;
  return (lo ^ x ^ j) << 16 | lo;
}
