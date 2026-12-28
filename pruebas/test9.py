from playwright.sync_api import sync_playwright
ROM='/mnt/user-data/uploads/5585_-_Pokemon_-_Black_Version_full_Español.nds'; SAV='/mnt/user-data/uploads/0648052b-5585_-_Pokemon_-_Black_Version_full_Espa_ol.sav'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.goto('http://localhost:4173/#partida'); pg.wait_for_selector('.archivos'); pg.screenshot(path='/home/claude/pruebas/v1.png')
    pg.set_input_files('.archivo:nth-child(1) input[type=file]', ROM); pg.fill('input[aria-label="Nombre del hack"]','Blaze Black (ES)'); pg.click('text=Leer datos'); pg.wait_for_selector('.msg', timeout=60000)
    pg.set_input_files('.archivo:nth-child(2) input[type=file]', SAV); pg.wait_for_selector('.pkcard')
    pg.screenshot(path='/home/claude/pruebas/v2.png', full_page=True)
    pg.locator('.pkcard').nth(5).click(); pg.click('.edbar >> text=Editar'); print(pg.locator('.editor label:has-text("Naturaleza") select option').nth(10).inner_text(), '|', pg.locator('.editor label:has-text("Naturaleza") select option').nth(0).inner_text())
    pg.locator('.editor label:has-text("Nivel") input').fill('71'); pg.click('.editor button.prim'); pg.wait_for_timeout(300)
    pg.click('.volver'); pg.screenshot(path='/home/claude/pruebas/v3.png')
    pg.click('.tabs >> text=Juegos'); pg.wait_for_selector('text=Juegos oficiales'); pg.screenshot(path='/home/claude/pruebas/v4.png', full_page=True)
    pg.click('.tabs >> text=Pokédex'); pg.wait_for_selector('.lista li'); pg.screenshot(path='/home/claude/pruebas/v5.png')
    pg.set_viewport_size({'width':1280,'height':800}); pg.click('.tabs >> text=Partida'); pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/pruebas/v6.png')
    b.close()
print('ERR', errs)
