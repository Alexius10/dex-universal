# v0.83: receta por capas. Dificultad y luego Aleatorio: la dificultad se mantiene; un retoque a mano manda; quitar capas
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.inicio', timeout=120000)
    print('receta vacía:', pg.locator('.tesela:has(b:text-is("Receta del hack")) small').inner_text())
    def tesela(t): pg.click('button.volver:has-text("Secciones")') if pg.locator('button.volver').count() else None; pg.click(f'.teselas:not(.seguir) .tesela:has(b:text-is("{t}"))'); pg.wait_for_timeout(300)
    def pegaso():
        tesela('Entrenadores'); pg.fill('.hack input[type=search]', 'Pegaso'); pg.wait_for_timeout(400); return pg.locator('ul.ents li').first.inner_text().replace('\n',' ')[:170]
    print('original:', pegaso())
    tesela('Dificultad'); pg.click('.dif .perfiles button:has-text("Difícil")'); pg.click('.dif .acciones .prim'); pg.wait_for_selector('.dif .ok', timeout=60000)
    print('tras Difícil:', pegaso())
    tesela('Aleatorio'); pg.check('label:has-text("Entrenadores") input'); pg.fill('input[aria-label="Semilla del aleatorio"]', '77'); pg.click('button:has-text("Hacer aleatorio")'); pg.wait_for_selector('.azar .ok', timeout=60000)
    print('tras Aleatorio:', pegaso())
    tesela('Aleatorio'); pg.fill('input[aria-label="Semilla del aleatorio"]', '78'); pg.click('button:has-text("Actualizar aleatorio")'); pg.wait_for_selector('.azar .ok', timeout=60000)
    print('otra semilla:', pegaso())
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    print('inicio:', pg.locator('.tesela:has(b:text-is("Receta del hack")) small').inner_text(), '|', pg.locator('.cifras button').nth(2).inner_text().replace('\n',' '))
    pg.click('.receta-ini'); pg.wait_for_timeout(400)
    print('receta:', [x.replace('\n',' ')[:110] for x in pg.locator('ol.receta li').all_inner_texts()])
    pg.screenshot(path='v83_receta.png', full_page=True)
    pg.click('ol.receta li:has-text("Aleatorio") button.enlace:has-text("Quitar")'); pg.wait_for_timeout(800)
    print('sin aleatorio:', pegaso())
    pg.click('button.volver:has-text("Secciones")'); pg.locator('.cifras button').first.click(); pg.wait_for_timeout(400)
    print('cambios:', [x.replace('\n',' ')[:120] for x in pg.locator('section.grupo:not(.copias) header h3').all_inner_texts()], pg.locator('.receta-c li').all_inner_texts())
    pg.screenshot(path='v83_cambios.png', full_page=True)
    print('ERR', errs); b.close()
