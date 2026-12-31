// v1.88: mejoras de Negro y Blanco (sin desensamblado público: todo se sacó leyendo el código y siguiendo el juego en el emulador).
// clang → tpl_c.py → parches5.js (python3 meter.py). {f} es un salto y <x> una dirección que pone parches5.js al escribir.
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
// v1.99: con -DB2W2, para Negro 2 y Blanco 2 (los mismos datos, en otro sitio). OBJETO: el elegido en la mochila; CIERRE: con qué se cierra; LETRAS: sus textos;
// TIN: el sonido; PASOS: contador del Repelente en «errantes»; MARCAS y PRIMERA: dónde empiezan las marcas de la partida y la del entrenador 0
#ifdef B2W2
enum { OBJETO = 0x8a0, CIERRE = 0x898, LETRAS = 0x520, TIN = 0x7cc, PASOS = 0x2d, MARCAS = 0x35e, PRIMERA = 0x5f0 };
#else
enum { OBJETO = 0x84c, CIERRE = 0x844, LETRAS = 0x51c, TIN = 0x7cd, PASOS = 0x31, MARCAS = 0x27c, PRIMERA = 0x58c };
#endif

// ---- Caramelo Raro: la pantalla del equipo gasta el objeto que acaba de usar (darlo a un Pokémon va por otro lado y sí lo quita)
extern void quitar(void*, u32);
void caramelo(void *equipo, u32 objeto) { if (objeto != 50) quitar(equipo, objeto); }

// ---- Repelente: s es la pantalla de la mochila; el objeto elegido, en +0x84C. El contador de pasos está en +0x31 de «errantes»
extern void usarRepel(u8*), cargar(u32, u32, u32), jugador(u32, u32, u32), montar(u32, u32, u32), ventana(u8*, u32), sonido(u32), estado(u8*, u32);
extern u8 *errantes(void*); extern void *parte(void*); extern const u8 encendido, sigue; // número de texto y función, como direcciones
void repelente(u8 *s) {
  if (*(u16*)(s + OBJETO) != 79) { usarRepel(s); return; }
  u8 *r = errantes(parte(*(void**)s)) + PASOS; u32 on = *r != 255; *r = on ? 255 : 0;
  u32 *m = (u32*)(s + LETRAS); // textos, palabras, frase y línea leída
  cargar(m[0], on ? (u32)&encendido : (u32)&encendido + 1, m[2]); jugador(m[1], 0, *(u32*)(s + 8)); montar(m[1], m[3], m[2]);
  ventana(s, 1); sonido(TIN); estado(s, (u32)&sigue);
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

// ---- Límite de nivel. tabla: primer tope, cuántos combates, 0, 0 y, por cada uno, { tipo, tope siguiente, tres números }: tipo 1, n.º de medallas; 0, basta uno de tres entrenadores; 2, todos: el primero y cuántos seguidos
struct H { u8 tipo, tope; u16 n[3]; }; struct T { u8 primero, cuantos, x, y; struct H h[]; }; extern const struct T tabla; struct U { u32 t; }; extern struct U ultimo;
extern u8 *guardado(void), *bloque(u8*, u32); extern u32 expNivel(u32, u32, u32), nivelMon(u8*, u32), perdio(u32, u32), cual(u32), sumar(u32, u32), tope(void);
static inline u8 *marcaDe(u8 *g, u32 t) { return bloque(g, 0x2d) + MARCAS + ((PRIMERA + t) >> 3); }
extern u32 vencido(u8*, u32); u32 vencidoC(u8 *g, u32 t) { return t && (*marcaDe(g, t) >> ((PRIMERA + t) & 7) & 1); }
u32 topeActual(void) {
  u8 *g = guardado(), *b = bloque(g, 0x34); u32 c = tabla.primero, med = 0; for (u32 m = b[4]; m; m &= m - 1) med++;
  for (u32 k = 0; k < tabla.cuantos; k++) {
    const struct H *h = &tabla.h[k]; u32 ya = 0, n0 = h->n[0];
    if (h->tipo == 1) ya = med >= n0; else if (h->tipo) {
      ya = 1; for (u32 i = 0; i < h->n[1]; i++) ya &= vencido(g, n0 + i)
#ifdef B2W2
        | vencido(g, h->n[2] + i) // el Alto Mando del modo Reto son otros cuatro: vale cualquiera de los dos
#endif
        ;
    } else for (u32 i = 0; i < 3; i++) ya |= vencido(g, h->n[i]);
    if (ya) c = h->tope;
  }
  return c;
}
u32 empieza(u32 t) { ultimo.t = t; return cual(t); } // qué entrenador se combate
#ifdef B2W2
#define ALTERNATIVA || t - h->n[2] < h->n[1]
#else
#define ALTERNATIVA
#endif
u32 acaba(u32 res, u32 modo) { // al ganar a uno de la lista, queda apuntado como vencido (el juego no lo hace con los jefes)
  u32 p = perdio(res, modo), t = ultimo.t;
  if (!p && t) for (u32 k = 0; k < tabla.cuantos; k++) { const struct H *h = &tabla.h[k]; if (h->tipo == 2 ? t - h->n[0] < h->n[1] ALTERNATIVA : !h->tipo && (h->n[0] == t || h->n[1] == t || h->n[2] == t)) *marcaDe(guardado(), t) |= 1 << ((PRIMERA + t) & 7); }
  return p;
}
u32 datoTope(u8 *p, u32 que, u32 x) { u32 n = dato(p, que, x); return n >= tope() ? 100 : n; } // Caramelo Raro
// combate: r0 = Pokémon; [sp+0x1c] del reparto, su parte de la experiencia
u32 reparteC(u8 *p, u32 que, u32 *parte) {
  u32 n = nivelMon(p, que), c = tope(); if (n >= c) return 100;
  if (c < 100) { u32 max = expNivel(*(u16*)(p + 0xc), p[0x141], c) - *(u32*)(p + 8); if (*parte > max) *parte = max; }
  return n;
}
#ifdef B2W2
#define PARTE "adds r2, r6, #0"
#else
#define PARTE "ldr r2, [sp, #0x1c]"
#endif
__attribute__((naked)) u32 reparte(void) { __asm__(PARTE "\n push {r3, lr}\n bl reparteC\n pop {r3, pc}"); }
// Guardería: experiencia más pasos, sin pasar de la del tope (ni bajar la que ya tuviera)
u32 guardeC(u32 exp, u32 pasos, u8 *p) {
  u32 s = sumar(exp, pasos), c = tope(); if (c >= 100) return s;
  u32 max = expNivel(dato(p, 5, 0), dato(p, 0x6f, 0), c); if (max < exp) max = exp; return s < max ? s : max;
}
__attribute__((naked)) u32 guarde4(void) { __asm__("adds r2, r4, #0\n push {r3, lr}\n bl guardeC\n pop {r3, pc}"); }
__attribute__((naked)) u32 guarde6(void) { __asm__("adds r2, r6, #0\n push {r3, lr}\n bl guardeC\n pop {r3, pc}"); }

// ---- Combates dobles, triples y rotatorios con menos Pokémon de los que hacen falta: individuales. En un rotatorio con un solo Pokémon, «rotar» para el
// juego con un mensaje de error, y en un triple, «MOVER» lo deja sin responder
extern u32 tipoDe(u32, u32), vivos(u8*);
u32 tipoCombate(u32 t, u32 que) { u32 v = tipoDe(t, que); return v && vivos(bloque(guardado(), 0x1a)) < (v == 1 ? 2 : 3) ? 0 : v; }

// v1.90: el juego supone que un doble son dos personajes y que los demás van solos. Con el tipo cambiado: (1) un doble que va solo se quedaba buscando a su
// pareja y bloqueaba el juego: ahora sigue por donde los triples (42 bytes más allá); (2) las frases de una clase que no existen se cogen de la otra
extern u32 pareja0(u32, u32), frase0(u32, u32, u8*, u32);
__attribute__((naked)) u32 pareja(void) { __asm__("push {lr}\n bl pareja0\n cmp r0, #0\n beq 1f\n pop {pc}\n1: pop {r1}\n adds r1, #0x2a\n bx r1"); }
u32 frase(u32 t, u32 k, u8 *a, u32 h) { // 0 antes, 2 después; en parejas, 3 y 5 el primero, 7 y 9 el segundo. Si la suya no existe, el juego deja el texto vacío
  u32 r = frase0(t, k, a, h), o = k == 0 ? 3 : k == 2 ? 5 : k == 3 || k == 7 ? 0 : k == 5 || k == 9 ? 2 : 99;
  return o < 99 && !*(u16*)(a + 2) ? frase0(t, o, a, h) : r;
}

// ---- Botiquín (113) y Recordador (114), v1.92. Usarlos en la mochila deja apuntado cuál (1 o 2) y la cierra como hace la Miel; el mapa, en vez de
// esparcir miel, lanza el guion 2262 o 2263. s+0x844: con qué se cierra la mochila (0xF, la Miel); s+0x84C: el objeto
extern struct U usado; extern void *lanzar(void*, u32, void*, u32), *miel(void*, void*);
u32 usarPropio(u8 *s) { usado.t = *(u16*)(s + OBJETO) - 112; *(u32*)(s + CIERRE) = 15; estado(s, 0); return 1; }
void *alMapa(void *mapa, void *juego) { u32 u = usado.t; usado.t = 0; return u ? lanzar(juego, 2261 + u, 0, 1) : miel(mapa, juego); }

// ---- IV y EV a la vista (v1.92), en la página «Características» de los datos del Pokémon: SELECT pasa de las características a los IV, a los EV y otra vez.
// s+0x58: página (1); s+0x90: sus ventanas, desde +0x5C (0 PS, 1 barra, 2 a 6 características, 7 habilidad). La naturaleza ya la pinta el juego
extern struct U modo; extern u32 tecla0(u8*), teclas(void); extern void *bichoDe(u8*); extern u32 datoEquipo(void*, u32, u32); extern const u8 textoIV;
extern void numero0(u8*, void*, void*, u32, u32, u32, u32), letras0(u8*, void*, u32, u32, u32, u32), ponNum(void*, u32, u32, u32, u32, u32), abre0(u8*, u8*), pintaIV(u8*, u8*), limpia(void*, u32), copia(void*); extern void *dibujoDe(void*);
#define MODO(s) (*(u32*)((s) + 0x58) == 1 ? modo.t : 0)
void numeroIV(u8 *s, void *v, void *f, u32 t, u32 x, u32 y, u32 c) { // t: 0x77 PS, 0x76 PS máximos, 0x78 Ataque, Defensa, At. Esp., Def. Esp. y Velocidad
  u32 m = MODO(s);
  if (m) {
    if (t == 0x76) return;
    u32 i = t == 0x77 ? 0 : t < 0x7a ? t - 0x77 : t == 0x7c ? 3 : t - 0x76; // orden del dato: PS, At., Def., Vel., At. Esp., Def. Esp.
    ponNum(f, 0, datoEquipo(bichoDe(s), (m == 1 ? 0x46 : 13) + i, 0), 3, 1, 1); t = (u32)&textoIV + m - 1; x = 0x69;
  }
  numero0(s, v, f, t, x, y, c);
}
void barraIV(u8 *s, void *v, u32 t, u32 x, u32 y, u32 c) { if (!MODO(s)) letras0(s, v, t, x, y, c); }
void abreIV(u8 *s, u8 *p) { modo.t = 0; abre0(s, p); }
u32 teclaIV(u8 *s) {
  u32 r = tecla0(s);
  if (*(u32*)(s + 0x58) != 1) { modo.t = 0; return r; }
  if (r || !(teclas() & 4)) return r;
  u32 m = modo.t + 1; modo.t = m > 2 ? 0 : m;
  u8 *p = *(u8**)(s + 0x90); void **w = (void**)(p + 0x5c);
  for (u32 i = 0; i < 8; i++) if (i != 1) limpia(dibujoDe(w[i]), 0);
  pintaIV(s, p);
  for (u32 i = 0; i < 8; i++) if (i != 1) copia(w[i]);
  sonido(0x665); return 1;
}
