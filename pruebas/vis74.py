import sys
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
AUTO="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
modo=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1280,'height':900} if modo=='pc' else {'width':390,'height':844}, color_scheme='light' if modo=='pc' else 'dark'); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(AUTO)
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.inicio', timeout=120000)
    pg.click('.cifras button:has-text("dificultad")'); pg.wait_for_timeout(300)
    pg.click('button:has-text("Muy difícil")'); pg.click('button:has-text("Aplicar")'); pg.wait_for_timeout(2500)
    pg.click('.sec-link'); pg.wait_for_timeout(300); pg.click('.volver'); pg.wait_for_timeout(300)
    pg.click('.cifras button:has-text("mejora")'); pg.wait_for_timeout(300)
    pg.click('label:has-text("Límite de nivel") input'); pg.wait_for_timeout(600)
    pg.click('.volver'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Resumen de jefes"))'); pg.wait_for_selector('.graf svg')
    bx=pg.locator('.graf svg').bounding_box(); pg.mouse.move(bx['x']+bx['width']*0.45, bx['y']+100); pg.wait_for_timeout(300)
    pg.locator('.graf').screenshot(path=f'v74_{modo}.png'); print(errs)
