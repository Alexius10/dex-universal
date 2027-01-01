#include "../vario.h"
// Sustituye en CreateBoxMon a la lectura del n.º de entrenador del jugador. pid está en la pila; la especie, 6 bytes antes
extern u8 *partida; extern u8 tope[];
void vario3(u32 *caja, u32 *pid, u32 *id) {
#ifdef RS
  u8 *s = (u8 *)&partida;
#else
  u8 *s = partida;
#endif
  u32 t = *(u16 *)(s + 10) | *(u16 *)(s + 12) << 16;
  *id = t;
  *caja = *pid = vario(*pid, t, (u32)tope, *((u16 *)pid - 3) == 201);
}
