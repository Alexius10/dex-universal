# Revisión: Hack rápido Muy difícil y luego Dificultad Difícil (no acumula); Aleatorio en un paso; Hack rápido quitando mejoras
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1280,'height':900}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    ok = lambda: pg.locator('.n-movil, .cambios-n').first.inner_text() if pg.locator('.n-movil').count() else ''
    def nivelPegaso():
        return pg.evaluate("() => null")
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))'); pg.uncheck('.hr-paso:has(legend:has-text("Regulación actual")) label:has-text("Movimientos") input'); pg.uncheck('.hr-paso:has(legend:has-text("Regulación actual")) label:has-text("Pokémon") input')
    pg.click('.perfiles button:has-text("Muy difícil")'); pg.fill('input[aria-label="Semilla del hack rápido"]', '5'); pg.click('text=Aplicar todo'); pg.wait_for_selector('.hecho', timeout=120000)
    pg.click('button.volver:has-text("Secciones")'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Entrenadores"))'); pg.wait_for_timeout(400)
    pg.fill('.hack input[type=search]', 'Pegaso'); pg.wait_for_timeout(400); print('tras rápido:', pg.locator('ul.ents li').first.inner_text().replace('\n',' ')[:160])
    pg.click('button.volver:has-text("Secciones")'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Dificultad"))'); pg.wait_for_timeout(300)
    print('perfil cargado:', pg.locator('.dif .perfiles button.on').inner_text(), '| semilla', pg.locator('input[aria-label="Semilla de la dificultad"]').input_value())
    pg.click('.dif .perfiles button:has-text("Difícil")'); pg.click('.dif .acciones .prim'); pg.wait_for_selector('.dif .ok', timeout=60000); print(pg.locator('.dif .ok').inner_text())
    pg.click('button.volver:has-text("Secciones")'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Entrenadores"))'); pg.wait_for_timeout(400)
    pg.fill('.hack input[type=search]', 'Pegaso'); pg.wait_for_timeout(400); print('tras Difícil:', pg.locator('ul.ents li').first.inner_text().replace('\n',' ')[:160])
    pg.click('button.volver:has-text("Secciones")'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))')
    for n in ('Límite de nivel','Caramelo','Repelente','Correr','MT reutilizables'): pg.uncheck(f'.hr-paso label:has-text("{n}") input')
    pg.uncheck('.hr-paso:has(legend:has-text("Regulación actual")) label:has-text("Movimientos") input'); pg.uncheck('.hr-paso:has(legend:has-text("Regulación actual")) label:has-text("Pokémon") input')
    pg.click('text=Aplicar todo'); pg.wait_for_selector('.hecho', timeout=120000)
    pg.click('button.volver:has-text("Secciones")'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg.wait_for_timeout(300)
    print('mejoras tras quitar:', [pg.locator(f'label.op:has-text("{n}") input').is_checked() for n in ('Límite de nivel','Repelente infinito')])
    pg.locator('button:has-text(" cambios")').first.click()
    pg.wait_for_timeout(300); print('grupos:', [x.split('\n')[0] for x in pg.locator('section.grupo h3').all_inner_texts()])
    print('ERR', errs); b.close()
