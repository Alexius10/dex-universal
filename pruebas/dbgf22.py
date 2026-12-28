from playwright.sync_api import sync_playwright
import navhack
import time
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},accept_downloads=True)
    pg=ctx.new_page(); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.fill('input[aria-label="Nombre del nuevo hack"]','Cristal 1')
    pg.set_input_files('.hack input[type=file]', ROM)
    pg.wait_for_selector('text=Generar ROM', timeout=120000)
    pg.click('text=Salir del hack'); pg.wait_for_timeout(800)
    pg.reload(); pg.wait_for_selector('.hack'); pg.wait_for_timeout(800)
    print('biblioteca:', pg.locator('.biblio li').all_inner_texts())
    pg.fill('input[aria-label="Nombre del nuevo hack"]','Cristal 2')
    pg.click('.biblio button:has-text("Crear hack")')
    pg.wait_for_selector('text=Generar ROM', timeout=120000)
    try: print(pg.locator('text=ROM base lista').inner_text(timeout=15000))
    except Exception: pg.screenshot(path='/home/claude/pruebas/f22.png', full_page=True); raise
    pg.click('.tabs >> text=Pokédex'); pg.wait_for_timeout(1000)
    pg.screenshot(path='/tmp/c1.png')
    pg.locator('main button').filter(has_text='Charizard').first.click()
    shots=[]
    for k in range(8):
        pg.wait_for_timeout(180); pg.screenshot(path=f'/tmp/c2_{k}.png', clip={'x':0,'y':60,'width':390,'height':260})
    srcs=set()
    for k in range(30):
        pg.wait_for_timeout(60); srcs.add(pg.locator('.sprite-cab img').get_attribute('src')[-40:])
    print('fotogramas distintos vistos:', len(srcs))
    pg.click('.volver'); pg.click('.tabs >> text=Hack'); pg.wait_for_selector('text=Generar ROM y parche')
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    print(pg.locator('.resultado h3').inner_text()); pg.locator('.resultado').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/res.png')
    b.close()
print('ERR', errs)
