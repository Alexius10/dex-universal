// v1.79: IV y EV en la página «Características» de HeartGold y SoulSilver (pret/pokeheartgold, asm/unk_0208C3E4.s y unk_02088288.s).
// Allí el juego ya pinta la naturaleza (rojo y azul) y A abre los movimientos: se usa X. «leer» es la misma función que en Platino (ivev.c).
// clang → tpl_c.py → parches4.js (python3 meter_hg.py)
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
struct D { u8 modo, iv[6], x; u16 ev[6]; }; extern struct D datos; extern const u8 titulo; // número de texto, como dirección
extern void llenar(void*, u32), copiar(void*), dibujar(void*), texto(void*, u32, u32, u32, u32), numero(void*, u32, u32, u32, u32), cadena(void*, void*, u32, u32), sonido(u32); extern u32 toque(void*); extern volatile u32 teclas;
#define T ((u32)&titulo)
void pinta(u8 *s) {
  u32 olvidar = (*(u8**)(s + 0x22c))[0x12] == 2, m; // la pantalla «¿qué movimiento olvida?» usa la misma página, pero no estos botones
  if (olvidar) datos.modo = 0;
  m = datos.modo;
  u16 *st = (u16*)(s + 0x254), antes[7]; for (int i = 0; i < 7; i++) antes[i] = st[i];
  u32 ps = 0;
  if (m) for (u32 i = 0; i < 6; i++) { u32 v = m == 1 ? datos.iv[i] : datos.ev[i]; if (!i) ps = v; else st[i < 3 ? i + 1 : i == 3 ? 6 : i] = v; }
  llenar(s + 4 + 32, 0); texto(s, 2, olvidar ? 0x6d : T + m, 0xe0f00, 0);
  dibujar(s);
  if (m) { void *w = *(void**)(s + 0x224); llenar(w, 0); numero(s, 0x78, ps, 3, 0); cadena(s, w, 0x10200, 2); copiar(w); for (int i = 0; i < 7; i++) st[i] = antes[i]; }
}
u32 tecla(u8 *s) {
  if (s[0x7bc] != 1) datos.modo = 0;
  else if (teclas & 0x400) { u32 m = datos.modo + 1; datos.modo = m > 2 ? 0 : m; sonido(0x5dd); pinta(s); }
  return toque(s);
}
