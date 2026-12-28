from playwright.sync_api import sync_playwright
ROM='/home/claude/descargas/bb2out/bb2.nds'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.goto('http://localhost:4173/#partida'); pg.wait_for_selector('.archivos')
    pg.set_input_files('.archivo:nth-child(1) input[type=file]', ROM); pg.fill('input[aria-label="Nombre del hack"]','Boundless Black 2'); pg.click('text=Leer datos'); pg.wait_for_selector('.msg', timeout=120000)
    print(pg.locator('.msg').inner_text()); print([x.inner_text() for x in pg.locator('.nota.aviso').all()])
    pg.screenshot(path='/home/claude/pruebas/w1.png', full_page=True)
    pg.click('.tabs >> text=Pokédex'); pg.wait_for_selector('.lista li')
    pg.fill('input[type=search]','Sylveon'); pg.wait_for_timeout(400); pg.locator('.lista li').first.click(); pg.wait_for_timeout(500)
    pg.screenshot(path='/home/claude/pruebas/w2.png', full_page=True)
    print(pg.locator('.leyenda-cambio').all_inner_texts())
    pg.click('.volver'); pg.fill('input[type=search]','Clefairy'); pg.wait_for_timeout(400); pg.locator('.lista li').first.click(); pg.wait_for_timeout(500)
    pg.screenshot(path='/home/claude/pruebas/w3.png', full_page=True)
    print(pg.locator('.leyenda-cambio').all_inner_texts())
    b.close()
print('ERR', errs)
