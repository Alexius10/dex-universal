# v0.50: buscador global y avisos antes de generar
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    pg.fill('input[aria-label="Buscar en el hack"]','onix'); pg.wait_for_timeout(400)
    print('onix:', [x.replace('\n',' ') for x in pg.locator('.res .fila').all_inner_texts()])
    pg.screenshot(path='/tmp/v50_buscador.png')
    pg.locator('.res .fila').first.locator('button:has-text("equipo")').click(); pg.wait_for_timeout(400)
    print('en entrenadores:', pg.locator('h2.sec-tit').inner_text(), '|', [x.split('\n')[0] for x in pg.locator('ul.ents li').all_inner_texts()][:6])
    pg.click('button.volver'); pg.fill('input[aria-label="Buscar en el hack"]','revivir'); pg.wait_for_timeout(400)
    print('revivir:', [x.replace('\n',' ') for x in pg.locator('.res .fila').all_inner_texts()])
    pg.fill('input[aria-label="Buscar en el hack"]','ruta 32'); pg.wait_for_timeout(400)
    print('ruta 32:', [x.replace('\n',' ') for x in pg.locator('.res .fila').all_inner_texts()])
    pg.locator('.res .fila').first.locator('button').click(); pg.wait_for_timeout(400); print('zona:', [x.split('\n')[0] for x in pg.locator('ul.ents li').all_inner_texts()][:4])
    pg.click('button.volver'); pg.fill('input[aria-label="Buscar en el hack"]','zzzz'); pg.wait_for_timeout(300); print(pg.locator('.nada').inner_text())
    print('ERR', errs); b.close()
