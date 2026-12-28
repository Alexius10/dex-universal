// v1.88: mejoras de Negro y Blanco (sin desensamblado público: todo se sacó leyendo el código y siguiendo el juego en el emulador).
// clang → tpl_c.py → parches5.js (python3 meter.py). {f} es un salto y <x> una dirección que pone parches5.js al escribir.
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;

// ---- Caramelo Raro: la pantalla del equipo gasta el objeto que acaba de usar (darlo a un Pokémon va por otro lado y sí lo quita)
extern void quitar(void*, u32);
void caramelo(void *equipo, u32 objeto) { if (objeto != 50) quitar(equipo, objeto); }

// ---- Repelente: s es la pantalla de la mochila; el objeto elegido, en +0x84C. El contador de pasos está en +0x31 de «errantes»
extern void usarRepel(u8*), cargar(u32, u32, u32), jugador(u32, u32, u32), montar(u32, u32, u32), ventana(u8*, u32), sonido(u32), estado(u8*, u32);
extern u8 *errantes(void*); extern void *parte(void*); extern const u8 encendido, sigue; // número de texto y función, como direcciones
void repelente(u8 *s) {
  if (*(u16*)(s + 0x84c) != 79) { usarRepel(s); return; }
  u8 *r = errantes(parte(*(void**)s)) + 0x31; u32 on = *r != 255; *r = on ? 255 : 0;
  u32 *m = (u32*)(s + 0x51c); // textos, palabras, frase y línea leída
  cargar(m[0], on ? (u32)&encendido : (u32)&encendido + 1, m[2]); jugador(m[1], 0, *(u32*)(s + 8)); montar(m[1], m[3], m[2]);
  ventana(s, 1); sonido(0x7cd); estado(s, (u32)&sigue);
}

// ---- MO: basta con tenerla en la mochila. La hace quien la sepa y, si no la sabe nadie, el primero que no sea un Huevo
extern const u16 mos[6]; extern u16 *bolsa(void*); extern void *equipo(void*); extern u32 cuantos(void*), dato(void*, u32, u32); extern void *pokemon(void*, u32);
u32 quien(void *juego, u32 mov) { // 6 = nadie
  void *e = equipo(juego); u32 n = cuantos(e), primero = 6;
  for (u32 i = 0; i < n; i++) {
    void *p = pokemon(e, i); if (dato(p, 0x4c, 0)) continue; // un Huevo
    for (u32 k = 0x36; k < 0x3a; k++) if (dato(p, k, 0) == mov) return i;
    if (primero == 6) primero = i;
  }
  for (u32 k = 0; k < 6; k++) if (mos[k] == mov) {
    u16 *b = bolsa(juego) + 0x312; // bolsillo de las MT y MO: 109 sitios de objeto y cantidad
    for (u32 i = 0; i < 109; i++, b += 2) if (b[0] == 420 + k && b[1]) return primero;
  }
  return 6;
}
