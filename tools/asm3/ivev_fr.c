// v1.70: naturaleza, IV y EV en la página de características de Rojo Fuego y Verde Hoja. Se compila con tpl3.py (llamadas largas:
// este código va lejos del juego). El modo (0 datos, 1 IV, 2 EV) se guarda en un byte de relleno de la propia pantalla: se borra al abrirla.
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
extern u8 *pantalla; extern u16 *huecos; extern const u8 colores[], rojo[], azul[]; extern volatile u16 teclas;
extern u32 dato(void*, int, void*), activa(u32); extern void escribe(u32, u32, u32, u32, const u8*, int, const u8*), nombreO(const u8*), controlesO(const u8*), panel(void), cabecera(u32), copia(u32, u32), sonido(u32);
extern const u8 tIV[], tEV[], c0[], c1[], c2[];
#define NO(x) __asm__ volatile("" : "+r"(x)) // que el compilador no lo cambie por una división (no hay función a mano)
#define MODO s[0x3301]
#define MON (s + 0x3290)
static u32 numero(u8 *b, u32 v) { // deja el número y devuelve su ancho
  u32 n = 0, h = 0; while (v > 99) { v -= 100; h++; NO(v); } if (h) b[n++] = 0xa1 + h;
  u32 d = 0; while (v > 9) { v -= 10; d++; NO(v); } if (h | d) b[n++] = 0xa1 + d;
  b[n++] = 0xa1 + v; b[n] = 0xff; return n * 6;
}
void pinta(void) {
  u8 *s = pantalla, b[4]; u16 *x = huecos; u32 m = MODO, w = s[0x3003];
  u32 p = *(u32*)MON, q; { register u32 r0 __asm__("r0") = p >> 1; register u32 r1 __asm__("r1") = 25; __asm__ volatile("swi 6" : "+r"(r0), "+r"(r1) : : "r2", "r3"); q = r1 * 2 + (p & 1); } if (q > 24) q -= 25;
  u32 sube = 1; for (int i = 0; i < 5 && q > 4; i++) { q -= 5; sube++; NO(q); } u32 baja = q + 1; // 1 Ataque, 2 Defensa, 3 Velocidad, 4 At. Esp., 5 Def. Esp.
  u32 id = m == 1 ? 39 : 26;
  if (m) { u32 a = numero(b, dato(MON, id, 0)); escribe(w, 2, 77 - a, 4, colores, -1, b); } else escribe(w, 2, (u8)(14 + x[1]), 4, colores, -1, s + 0x3090);
  for (u32 i = 0; i < 5; i++) {
    u32 k = i < 2 ? i + 1 : i == 4 ? 3 : i + 2; const u8 *c = colores, *t = s + 0x309c + 5 * i; u32 h = (u8)(50 + x[2 + i]);
    if (sube != baja) { if (k == sube) c = rojo; else if (k == baja) c = azul; }
    if (m) { h = 77 - numero(b, dato(MON, id + k, 0)); t = b; }
    escribe(w, 2, h, 22 + 13 * i, c, -1, t);
  }
  escribe(w, 2, (u8)(15 + x[7]), 87, colores, -1, s + 0x31a4); escribe(w, 2, (u8)(15 + x[8]), 100, colores, -1, s + 0x31b0);
}
void nombre(const u8 *t) { u8 *s = pantalla; u32 m = MODO; nombreO(m == 1 ? tIV : m ? tEV : t); }
void controles(const u8 *t) { u8 *s = pantalla; u32 m = MODO; controlesO(m == 1 ? c1 : m ? c2 : c0); }
u32 tecla(u32 tarea) { // va donde el juego mira si está pasando de página, antes de leer arriba, abajo, A y B
  u32 r = activa(tarea); if ((u8)r) return r;
  u8 *s = pantalla;
  if (s[0x3214] != 1) MODO = 0;
  else if (teclas & 1) { u32 m = MODO + 1; MODO = m > 2 ? 0 : m; sonido(5); panel(); cabecera(1); copia(s[0x3000], 2); copia(s[0x3001], 2); copia(s[0x3003], 2); }
  return r;
}
