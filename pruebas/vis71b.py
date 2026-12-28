from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1280,'height':900}, color_scheme='dark'); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    pg.mouse.wheel(0,700); pg.wait_for_timeout(300); pg.screenshot(path='v71_pc.png')
    pg.click('.tesela:has(b:text-is("Mejoras del juego"))'); pg.wait_for_timeout(300)
    pg.click('label:has-text("Límite de nivel") input'); pg.wait_for_timeout(600)
    pg.click('button:has-text("Personalizado")'); pg.wait_for_timeout(500); pg.click('button:has-text("Automático")'); pg.wait_for_timeout(400)
    pg.screenshot(path='v71_pc_dlg.png'); print(errs); b.close()
