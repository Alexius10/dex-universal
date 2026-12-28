from playwright.sync_api import sync_playwright
ROM='/mnt/user-data/uploads/5585_-_Pokemon_-_Black_Version_full_Español.nds'; SAV='/mnt/user-data/uploads/0648052b-5585_-_Pokemon_-_Black_Version_full_Espa_ol.sav'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.goto('http://localhost:4173/'); pg.wait_for_selector('text=1. ROM del juego')
    pg.screenshot(path='/home/claude/pruebas/p0.png')
    pg.set_input_files('input[aria-label="Elegir ROM"]', ROM); pg.fill('input[aria-label="Nombre del hack"]','Blaze Black (ES)'); pg.click('text=Leer datos')
    pg.wait_for_selector('.msg', timeout=60000); print(pg.inner_text('.msg'))
    pg.set_input_files('input[aria-label="Elegir partida"]', SAV); pg.wait_for_selector('text=Equipo')
    print(pg.inner_text('main').split('Equipo')[0][-200:])
    print(pg.inner_text('.lista'))
    pg.screenshot(path='/home/claude/pruebas/p1.png', full_page=True)
    pg.locator('.lista button').nth(5).click(); pg.wait_for_selector('.ficha')
    print(pg.inner_text('.ficha')[:1200])
    pg.screenshot(path='/home/claude/pruebas/p2.png', full_page=True)
    pg.click('.volver'); pg.click('text=BOX 1'); pg.locator('details .lista button').first.click(); print('caja', pg.inner_text('.ficha header'))
    pg.click('.ficha header .enlace'); print('ficha especie', pg.inner_text('.ficha header'))
    b.close()
print('ERR', errs)
