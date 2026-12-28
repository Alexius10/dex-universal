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
    pg.click('summary:has-text("Aleatorio")'); pg.fill('input[aria-label="Semilla del aleatorio"]','12345')
    t=time.time(); pg.click('.azar .acciones .prim'); pg.wait_for_selector('.azar .ok', timeout=120000); print('s', round(time.time()-t,1), pg.locator('.azar .ok').inner_text())
    pg.locator('.azar').screenshot(path='/tmp/a1.png')
    print([x.replace('\n',' ') for x in pg.locator('.reg li b').all_inner_texts()[:3]], pg.locator('.reg li input').first.input_value())
    # luego dificultad encima
    pg.click('summary:has-text("Dificultad automática")'); pg.click('.dif .acciones .prim'); pg.wait_for_selector('.dif .ok', timeout=60000)
    pg.fill('input[aria-label="Buscar entrenador"]','Pegaso'); pg.wait_for_timeout(300); print(pg.locator('ul.ents li').first.inner_text().replace('\n',' '))
    pg.click('.dif .acciones .prim'); pg.wait_for_timeout(1500); pg.fill('input[aria-label="Buscar entrenador"]','Pegaso'); pg.wait_for_timeout(300); print('2.ª vez', pg.locator('ul.ents li').first.inner_text().replace('\n',' '))
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    print(pg.locator('.resultado h3').inner_text(), pg.locator('.resultado').inner_text().count('no se ha'))
    with pg.expect_download() as dl: pg.locator('.resultado a').first.click()
    dl.value.save_as('/tmp/azar_ui.gbc')
    b.close()
print('ERR', errs)
