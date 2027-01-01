#include "../vario.h"
// 4.ª generación: el juego crea el Pokémon sin dueño (n.º 0) y se lo pone después; aquí se usa ya el del jugador
extern u8 *partida(void); extern u8 *entrenador(u8 *); extern u8 tope[];
void vario4(u32 *caja, u32 *id) {
  *id = 0;
  *caja = id[-2] = vario(*caja, *(u32 *)(entrenador(partida()) + 16), (u32)tope, 0);
}
