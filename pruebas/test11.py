from playwright.sync_api import sync_playwright
BB2='/home/claude/descargas/bb2out/bb2.nds'
ROM='/mnt/user-data/uploads/5585_-_Pokemon_-_Black_Version_full_Español.nds'; SAV='/mnt/user-data/uploads/0648052b-5585_-_Pokemon_-_Black_Version_full_Espa_ol.sav'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.goto('http://localhost:4173/#partida'); pg.wait_for_selector('.archivos')
    pg.set_input_files('.archivo:nth-child(1) input[type=file]', BB2); pg.fill('input[aria-label="Nombre del hack"]','Boundless Black 2'); pg.click('text=Leer datos'); pg.wait_for_selector('.msg', timeout=120000)
    pg.click('.tabs >> text=Pokédex'); pg.wait_for_selector('.lista li img'); pg.wait_for_timeout(500); pg.screenshot(path='/home/claude/pruebas/x1.png')
    pg.fill('input[type=search]','Sylveon'); pg.wait_for_timeout(400); pg.locator('.lista li').first.click(); pg.wait_for_timeout(500); pg.screenshot(path='/home/claude/pruebas/x2.png')
    # recarga: los sprites deben persistir
    pg.reload(); pg.wait_for_timeout(1500); pg.click('.tabs >> text=Pokédex'); pg.wait_for_selector('.lista li img', timeout=10000); print('persisten tras recargar')
    pg.click('.tabs >> text=Partida'); pg.wait_for_selector('.archivos')
    pg.set_input_files('.archivo:nth-child(1) input[type=file]', ROM); pg.fill('input[aria-label="Nombre del hack"]','Blaze Black (ES)'); pg.click('text=Leer datos'); pg.wait_for_selector('.msg', timeout=60000)
    pg.set_input_files('.archivo:nth-child(2) input[type=file]', SAV); pg.wait_for_selector('.pkcard img'); pg.wait_for_timeout(500)
    pg.screenshot(path='/home/claude/pruebas/x3.png')
    pg.locator('.pkcard').nth(0).click(); pg.wait_for_timeout(500); pg.screenshot(path='/home/claude/pruebas/x4.png')
    pg.set_viewport_size({'width':1280,'height':800}); pg.click('.volver'); pg.wait_for_timeout(400); pg.screenshot(path='/home/claude/pruebas/x5.png')
    b.close()
print('ERR', errs)
