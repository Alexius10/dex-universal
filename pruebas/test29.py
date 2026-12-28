from playwright.sync_api import sync_playwright
import navhack
import time
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':412,'height':900},accept_downloads=True)
    pg=ctx.new_page(); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.on('dialog', lambda d: (print('dialogo:', d.message), d.accept())); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM)
    pg.wait_for_selector('text=Generar ROM', timeout=120000)
    # un cambio manual previo para ver el aviso
    pg.fill('input[aria-label="Buscar entrenador"]','Pegaso'); pg.wait_for_timeout(300)
    pg.locator('ul.ents li').first.locator('button.mini').click(); pg.fill('input[aria-label="Nivel del Pokémon 1"]','9'); pg.click('text=Guardar equipo'); pg.wait_for_timeout(500)
    pg.click('summary:has-text("Dificultad automática")'); pg.fill('input[aria-label="Porcentaje de subida de nivel"]','25')
    t=time.time(); pg.click('.dif .acciones .prim'); pg.wait_for_selector('.dif .ok', timeout=60000); print('tiempo', round(time.time()-t,1))
    print(pg.locator('.dif .ok').inner_text()); print(pg.locator('.espacio small').inner_text())
    pg.locator('.dif').screenshot(path='/tmp/d1.png')
    print(pg.locator('ul.ents li').first.inner_text().replace('\n',' | '))
    pg.fill('input[aria-label="Buscar entrenador"]','Lance'); pg.wait_for_timeout(300); print(pg.locator('ul.ents li').first.inner_text().replace('\n',' | '))
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    print(pg.locator('.resultado h3').inner_text())
    with pg.expect_download() as dl: pg.locator('.resultado a').first.click()
    dl.value.save_as('/tmp/dif.gbc')
    b.close()
print('ERR', errs)
