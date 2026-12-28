# v0.76: perfiles propios de dificultad (guardar, usar en Hack rápido, actualizar, borrar)
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
AUTO="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(AUTO)
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.inicio', timeout=120000)
    pg.click('.cifras button:has-text("dificultad")'); pg.wait_for_timeout(300)
    pg.click('.perfiles button:has-text("Difícil")'); pg.fill('input[aria-label="Porcentaje de subida de nivel"]','40'); pg.wait_for_timeout(200)
    print('personal tras tocar:', pg.locator('.perfiles button.on').inner_text())
    pg.fill('.guardar-perfil input','Mi duro'); pg.click('.guardar-perfil button:has-text("Guardar perfil")'); pg.wait_for_timeout(300)
    print('activo:', pg.locator('.perfiles button.on').inner_text(), '| guardado:', pg.evaluate("localStorage.getItem('fragua-perfiles-dificultad')")[:120])
    pg.locator('.dif').screenshot(path='v76_dif.png'); pg.click('.volver'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))'); pg.wait_for_timeout(400)
    pg.click('.perfiles button.propio:has-text("Mi duro")'); print('nota:', pg.locator('.hr-paso:has(legend:has-text("Dificultad")) .nota').inner_text())
    pg.click('button:has-text("Aplicar")'); pg.wait_for_selector('text=Hecho', timeout=120000); pg.wait_for_timeout(500)
    print('resumen:', [x for x in pg.locator('.hr-hecho li, .ok li').all_inner_texts() if 'Dificultad' in x])
    pg.click('.volver'); pg.wait_for_timeout(300); print('inicio dif:', pg.locator('.cifras button').nth(2).inner_text().replace('\n',' '))
    pg.click('.cifras button:has-text("dificultad")'); pg.wait_for_timeout(400)
    print('dif cargada:', pg.locator('.perfiles button.on').inner_text(), pg.input_value('input[aria-label="Porcentaje de subida de nivel"]'))
    pg.click('.guardar-perfil button:has-text("Borrar perfil")'); pg.wait_for_timeout(500)
    print('tras borrar:', pg.locator('.perfiles button.propio').count(), pg.evaluate("localStorage.getItem('fragua-perfiles-dificultad')"), errs)
    b.close()
