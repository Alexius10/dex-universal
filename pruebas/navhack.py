# Adaptador para las pruebas antiguas tras v0.40: el editor del hack se divide en secciones con teselas.
# Antes de usar un selector que pertenece a una sección, abre esa sección como lo haría el usuario.
import re
from playwright.sync_api._generated import Page

REGLAS = [  # (fragmentos del selector, título de la tesela o 'generar')
    (('Salir del hack',), 'inicio'),
    (('Generar ROM y parche', 'ROM base lista', 'Elegir ROM base', '.resultado', 'Qué se ha escrito', 'Descargar ROM', 'Descargar parche'), 'generar'),
    (('Ayudas para Nuzlocke', '.ayuda', '.caja .ok', 'Quitar Revivir'), 'Nuzlocke'),
    (('summary:has-text("Aleatorio")', 'Hacer aleatorio', '.azar'), 'Aleatorio'),
    (('Dificultad automática', 'Aplicar dificultad', '.dif'), 'Dificultad'),
    (('Evoluciones por intercambio', '.evf'), 'Evoluciones'),
    (('Iniciales y regalos', '.reg'), 'Iniciales y regalos'),
    (('Objetos y tiendas', '.tiendas', 'Objetos del suelo', 'summary:has-text("Tiendas")', 'Buscar lugar u objeto'), 'Objetos y tiendas'),
    (('Pokémon salvajes', 'Buscar zona', 'Guardar zona', 'Nivel de la ranura'), 'Pokémon salvajes'),
    (('h2:has-text("Entrenadores")', 'Buscar entrenador', '.espacio small'), 'Entrenadores'),
]
_orig = {n: getattr(Page, n) for n in ('click', 'fill', 'locator', 'wait_for_selector', 'check', 'uncheck', 'select_option', 'text_content', 'inner_text', 'is_visible')}

def _destino(sel):
    if sel == 'ul.ents li' or sel.startswith('ul.ents'):
        return 'ents'
    for frag, d in REGLAS:
        if any(f in sel for f in frag):
            return d
    return None

def _actual(pg):
    t = pg.locator('h2.sec-tit')
    return t.first.inner_text().strip() if t.count() else None

def _ir(pg, d):
    L = _orig['locator']
    if not L(pg, '.inicio, .hack-cab').count():
        return
    act = _actual(pg)
    if d == 'ents':
        if act in ('Entrenadores', 'Pokémon salvajes'):
            return
        d = 'Entrenadores'
    if d == 'inicio':
        if act is not None:
            L(pg, 'button.volver:has-text("Secciones")').click()
        return
    if d == 'generar':
        if act != 'Generar ROM':
            L(pg, '.gen-btn, .gen-inicio').first.click()
        return
    if act == d:
        return
    if act is not None:
        L(pg, 'button.volver:has-text("Secciones")').click()
    L(pg, f'.teselas:not(.seguir) .tesela:has(b:text-is("{d}"))').click()

def _envolver(nombre):
    f = _orig[nombre]
    def g(self, selector, *a, **k):
        if selector == 'text=Generar ROM':  # antes: esperar a que el hack estuviera cargado
            selector = '.teselas'
        # v0.48: el título de la sección va dentro de .sec-cab (con el botón «Volver al original»)
        selector = re.sub(r'^h2:has-text\(("[^"]*")\) \+ ', r'.sec-cab:has(h2:has-text(\1)) + ', selector)
        if selector in ('text=Basado en', 'text=Entrenadores'):  # en móvil ahora se muestra el número de cambios
            selector = '.inicio, .hack-cab'
        d = _destino(selector)
        if d:
            if nombre == 'wait_for_selector':
                _orig['wait_for_selector'](self, '.inicio, .hack-cab', timeout=k.get('timeout', 30000))
            _ir(self, d)
            if nombre == 'click' and selector.startswith('summary:') and not _orig['locator'](self, selector).first.is_visible():
                for pest in ('Objetos del suelo', 'Tiendas'):  # v0.42: pestañas en vez de desplegables
                    if pest in selector:
                        return _orig['click'](self, f'button[role=tab]:has-text("{pest}")')
                return None  # el desplegable ya no existe: la sección se abre directamente
        return f(self, selector, *a, **k)
    return g

for _n in _orig:
    setattr(Page, _n, _envolver(_n))
