// v1.68: IV, EV y naturaleza en la pantalla de cualidades (Platino). clang → tpl_c.py → parches4.js
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
struct D { u8 modo, iv[6], x; u16 ev[6]; }; extern struct D datos; extern const u8 titulo, pagina; // número de texto y sitio del número de página, como dirección
extern u32 valor(void*, int, void*); extern void llenar(void*, u32), copiar(void*), dibujar(void*), texto(void*, u32, u32, u32, u32), numero(void*, u32, u32, u32, u32), cadena(void*, void*, u32, u32), pie(void*, u32), boton(void*, void*), sonido(u32); extern u32 toque(void*); extern volatile u32 teclas;
#define T ((u32)&titulo)
u32 leer(void *mon, int id, void *p) { for (int i = 0; i < 6; i++) { datos.iv[i] = valor(mon, 70 + i, 0); datos.ev[i] = valor(mon, 13 + i, 0); } return valor(mon, id, p); }
void pinta(u8 *s) {
  u32 baja = s[0x283], sube = 0; while (baja > 4) { baja -= 5; sube++; __asm__ volatile("" : "+r"(baja)); }
  for (u32 i = 0; i < 5; i++) {
    u32 f = i == 2 ? 20 : i > 2 ? i + 15 : i + 16, c = 0xf0e00; if (sube != baja) { if (i == sube) c = 0x50f00; else if (i == baja) c = 0x30f00; }
    llenar(s + 4 + 16 * f, 0); texto(s, f, f + 95, c, 0);
  }
  u32 m = datos.modo; u16 *st = (u16*)(s + 0x274), antes[7]; for (int i = 0; i < 7; i++) antes[i] = st[i];
  u32 ps = 0;
  if (m) for (u32 i = 0; i < 6; i++) { u32 v = m == 1 ? datos.iv[i] : datos.ev[i]; if (!i) ps = v; else st[i < 3 ? i + 1 : i == 3 ? 6 : i] = v; }
  llenar(s + 4 + 32, 0); texto(s, 2, m ? T + m : 109, 0xf0e00, 0);
  dibujar(s);
  if (m) { void *w = *(void**)(s + 0x244); llenar(w, 0); numero(s, 0x78, ps, 3, 0); cadena(s, w, 0x10200, 1); copiar(w); for (int i = 0; i < 7; i++) st[i] = antes[i]; }
  pie(s, T + 3 + m); boton(s, s + 0x234);
}
u32 tecla(u8 *s) {
  if (s[(u32)&pagina] != 2) datos.modo = 0;
  else if (teclas & 1) { u32 m = datos.modo + 1; datos.modo = m > 2 ? 0 : m; sonido(0x5dd); pinta(s); }
  return toque(s);
}
