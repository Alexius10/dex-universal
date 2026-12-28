from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1280,'height':900})
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.bienv', timeout=120000)
    pg.click('.b-op:not(.oscura)'); pg.wait_for_selector('.inicio')
    pg.click('.cifras button:has-text("dificultad")'); pg.wait_for_timeout(400)
    pg.click('button:has-text("Difícil")'); pg.wait_for_timeout(300)
    pg.click('button:has-text("Aplicar")'); pg.wait_for_timeout(2500)
    pg.click('.volver'); pg.wait_for_timeout(500)
    pg.click('.gen-inicio'); pg.wait_for_timeout(600)
    print(pg.locator('.avisos-gen').inner_text())
    b.close()
