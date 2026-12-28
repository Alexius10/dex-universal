from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
AUTO="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1366,'height':900}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(AUTO)
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.inicio', timeout=120000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Entrenadores"))'); pg.wait_for_timeout(400)
    pg.locator('ul.ents li button.mini').nth(3).click(); pg.wait_for_timeout(500)
    pg.screenshot(path='v73_ent.png')
    pg.click('.tabs button:has-text("Pokédex")'); pg.wait_for_timeout(600)
    pg.locator('.lista button, main li button').nth(5).click(); pg.wait_for_timeout(600)
    pg.locator('.col-lista li button').nth(8).click(); pg.wait_for_timeout(600)
    pg.screenshot(path='v73_dex.png')
    pg.click('.tabs button:has-text("Datos")'); pg.wait_for_timeout(500); pg.screenshot(path='v73_datos.png')
    pg.click('.tema-btn'); pg.wait_for_timeout(500); pg.screenshot(path='v73_aj.png', full_page=True)
    pg.set_viewport_size({'width':390,'height':844}); pg.click('.tabs button:has-text("Partida")'); pg.wait_for_timeout(500); pg.screenshot(path='v73_partida_m.png')
    print(errs); b.close()
