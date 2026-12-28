from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
AUTO="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);}).observe(document,{childList:true,subtree:true})"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1100,'height':800}, color_scheme='dark'); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(AUTO)
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.bienv', timeout=120000)
    pg.screenshot(path='v77_bienv_oscuro.png')
    pg.click('.b-op:not(.oscura)'); pg.wait_for_selector('.inicio')
    pg.click('.tabs button:has-text("Datos")'); pg.wait_for_timeout(500)
    pg.locator('tr.click').nth(3).click(); pg.wait_for_timeout(500)
    print('tab activa:', pg.locator('.tabs button.on').all_inner_texts())
    pg.screenshot(path='v77_mov2col.png')
    pg.click('.col-ficha .volver'); pg.wait_for_timeout(400); print('tras cerrar ficha:', pg.locator('.dos-col').count(), pg.evaluate('history.length'))
    print(errs); b.close()
