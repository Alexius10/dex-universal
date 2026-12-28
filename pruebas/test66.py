# v0.95: modos de salvajes e iniciales, «que se puedan conseguir todos», configuraciones guardadas del aleatorio
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.inicio', timeout=120000)
    def tesela(t): pg.click('button.volver:has-text("Secciones")') if pg.locator('button.volver').count() else None; pg.click(f'.teselas:not(.seguir) .tesela:has(b:text-is("{t}"))'); pg.wait_for_timeout(300)
    tesela('Aleatorio')
    pg.check('input[name=modo-salv] >> nth=1'); pg.check('label:has-text("Que se puedan conseguir todos") input')
    pg.check('label:has-text("Planta, Fuego y Agua") input')
    pg.fill('input[aria-label="Nombre de la configuración"]', 'Mi caos'); pg.click('button:has-text("Guardar estas opciones")'); pg.wait_for_timeout(200)
    print('guardada:', pg.locator('.azar .nota').last.inner_text(), pg.locator('.cfgs button.sec').all_inner_texts())
    pg.click('button:has-text("Hacer aleatorio")'); pg.wait_for_selector('.azar .ok', timeout=90000)
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.receta-ini'); pg.wait_for_timeout(400)
    print('receta:', [x.replace('\n',' ')[:200] for x in pg.locator('ol.receta li').all_inner_texts() if 'Aleatorio' in x])
    tesela('Iniciales y regalos'); print('iniciales:', [x.replace('\n',' ')[:50] for x in pg.locator('.hack li').all_inner_texts()[:3]])
    tesela('Pokédex del hack'); print('dex:', pg.locator('.cuentas, .resumen-dex').first.inner_text().replace('\n',' ')[:200] if pg.locator('.cuentas, .resumen-dex').count() else pg.locator('.hack p').first.inner_text()[:200])
    # otra pestaña: la configuración sigue ahí
    pg2=ctx.new_page(); pg2.goto('http://localhost:4173/#hack'); pg2.wait_for_timeout(1500); print('otra página, configs en localStorage:', pg2.evaluate("localStorage.getItem('fragua-perfiles-aleatorio')")[:120])
    print('ERR', errs); b.close()
