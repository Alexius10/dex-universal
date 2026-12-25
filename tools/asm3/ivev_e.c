// naturaleza, IV y EV en la página de características de Esmeralda. El modo (0 datos, 1 IV, 2 EV) va en un byte sin uso de la propia
// pantalla, que el juego borra al abrirla. El rótulo y el botón van en dos ventanas que el juego quita solo al cambiar de página.
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
extern u8 *pantalla; extern u8 linea[]; extern const u8 plantillas[], ventanas[], normal[], rojo[], azul[], claro[], tIV[], tEV[], c0[], c1[], c2[]; extern volatile u16 teclas; extern volatile u8 fundido;
extern u32 dato(void*, int, void*), espera(void), ventana(const u8*, u32), aDerecha(u32, const u8*, u32); extern void escribe(u32, u32, u32, u32, u32, u32, const u8*, int, const u8*), quita(u32), icono(u32, u32, u32), limpia(u32, u32), pon(u32), copia(u32), textoI(void), textoD(void), sonido(u32);
#define NO(x) __asm__ volatile("" : "+r"(x)) // que el compilador no lo cambie por una división
#define MODO s[0x40ca]
__attribute__((noinline)) u32 numero(u8 *b, u32 v) {
  u32 n = 0, h = 0; while (v > 99) { v -= 100; h++; NO(v); } if (h) b[n++] = 0xa1 + h;
  u32 d = 0; while (v > 9) { v -= 10; d++; NO(v); } if (h | d) b[n++] = 0xa1 + d;
  b[n++] = 0xa1 + v; b[n] = 0xff; return n * 6;
}
__attribute__((noinline)) void columna(u32 w, u32 x, u32 borde, u32 k) { // k: 0 PS, 1 Ataque, 2 Defensa, 4 At. Esp., 5 Def. Esp., 3 Velocidad
  u8 *s = pantalla, b[4], *t = linea; u32 m = MODO, q = s[0xa3];
  u32 sube = 1; for (int i = 0; i < 5 && q > 4; i++) { q -= 5; sube++; NO(q); } u32 baja = q + 1;
  for (u32 y = 1; y < 49; y += 16, k = k == 5 ? 3 : k + 1) {
    const u8 *c = normal; if (sube != baja) { if (k == sube) c = rojo; else if (k == baja) c = azul; }
    u8 *l = t; while (*t < 0xfe) t++; if (*t == 0xfe) *t++ = 0xff;
    u32 h = x; if (m) { h = borde - numero(b, dato(s + 12, (m == 1 ? 39 : 26) + k, 0)); l = b; }
    escribe(w, 1, h, y, 0, 0, c, 0, l);
  }
}
__attribute__((noinline)) void izquierda(void) { columna(ventana(plantillas, 2), 4, 46, 0); }
__attribute__((noinline)) void derecha(void) {
  columna(ventana(plantillas, 3), 2, 20, 4);
  u8 *s = pantalla; u32 m = MODO, w = ventana(ventanas, 5); const u8 *t = m == 1 ? c1 : m ? c2 : c0;
  u32 x = aDerecha(1, t, 62); icono(w, 0, x - 16); escribe(w, 1, x, 1, 0, 0, normal, 0, t);
  if (m) escribe(ventana(ventanas, 6), 1, 2, 1, 0, 0, claro, 0, m == 1 ? tIV : tEV);
}
u32 tecla(void) { // va donde el juego mira si hay que esperar, antes de leer los botones
  u32 r = espera(); if ((u8)r == 1 || fundido & 0x80) return r;
  u8 *s = pantalla;
  if (s[0x40c0] != 1) MODO = 0;
  else if ((teclas & 0xf1) == 1) {
    u32 m = MODO + 1; if (m > 2) m = 0; MODO = m; sonido(5);
    for (u32 i = 2; i < 7; i++) { u32 w = s[0x40cb + i]; if (i != 4 && w != 0xff) limpia(w, 0); }
    textoI(); izquierda(); textoD(); derecha();
    if (m) pon(s[0x40cb + 6]); else { quita(6); pon(1); }
    copia(0);
  }
  return r;
}
