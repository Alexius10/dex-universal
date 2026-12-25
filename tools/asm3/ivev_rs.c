// naturaleza, IV y EV en la página de características de Rubí y Zafiro. El modo (0 datos, 1 IV, 2 EV) va en un byte de relleno de la
// propia pantalla; lo pone a cero «cabecera», que el juego llama al abrirla (en la primera página) y a cada cambio de página.
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
extern u8 pantalla[], cadena[]; extern volatile u16 teclas;
extern u32 dato(void*, int, void*), lados(void); extern u8 *cifra(u8*, u32), *alinea(u8*, u32, u32, u32), *colorea(u8*, const u8*, u32); extern void centra(const u8*, u32, u32, u32), pixel(const u8*, u32, u32, u32), borra(u32, u32, u32, u32), cabeceraO(void), sonido(u32);
#define NO(x) __asm__ volatile("" : "+r"(x)) // que el compilador no lo cambie por una división
#define MODO pantalla[0x81]
__attribute__((noinline)) void datos(u8 *mon) {
  u8 b[24]; u32 m = MODO, p = *(u32*)mon, q;
  { register u32 r0 __asm__("r0") = p >> 1; register u32 r1 __asm__("r1") = 25; __asm__ volatile("swi 6" : "+r"(r0), "+r"(r1) : : "r2", "r3"); q = r1 * 2 + (p & 1); } if (q > 24) q -= 25;
  u32 sube = 1; for (int i = 0; i < 5 && q > 4; i++) { q -= 5; sube++; NO(q); } u32 baja = q + 1; // 1 Ataque, 2 Defensa, 3 Velocidad, 4 At. Esp., 5 Def. Esp.
  u32 id = m == 1 ? 39 : 26;
  if (m) { cifra(cadena, dato(mon, id, 0)); centra(cadena, 16, 7, 50); }
  else { u8 *t = alinea(cadena, dato(mon, 57, 0), 24, 1); *t++ = 0xba; alinea(t, dato(mon, 58, 0), 48, 1); pixel(cadena, 126, 56, 1); }
  for (u32 k = 1; k < 6; k++) {
    u32 izq = k < 3, y = izq ? 7 + 2 * k : k == 3 ? 11 : 2 * k - 1; const u8 *t = cadena;
    cifra(cadena, dato(mon, m ? id + k : 58 + k, 0));
    if (sube != baja && (k == sube || k == baja)) { colorea(b, cadena, k == sube ? 14 : 9); if (k == baja) { b[2] = 2; b[4] = 1; } t = b; } // el azul, con la letra oscura y la sombra clara
    centra(t, izq ? 16 : 27, y, izq ? 50 : 18);
  }
}
__attribute__((noinline)) void cabecera(void) {
  if (pantalla[0xb] != 1) MODO = 0; else { u32 m = MODO; pantalla[0x7e] = m ? 7 + m : 2; pantalla[0x7f] = 10 + m; }
  cabeceraO();
}
u32 tecla(void) { // va donde el juego mira los botones L y R, justo antes de A
  u32 r = lados();
  if (!(u8)r && (teclas & 0xf1) == 1 && pantalla[0xb] == 1) {
    u32 m = MODO + 1; if (m > 2) m = 0; MODO = m; sonido(5);
    borra(16, 7, 21, 8); borra(17, 9, 21, 12); borra(27, 7, 29, 12); datos(pantalla + 16); cabecera();
  }
  return r;
}
