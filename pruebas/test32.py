from playwright.sync_api import sync_playwright
import navhack
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':412,'height':900},accept_downloads=True)
    pg=ctx.new_page()
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM)
    pg.wait_for_selector('text=Generar ROM', timeout=120000)
    pg.click('.tabs >> text=Datos'); pg.click('.seg-datos >> text=Movimientos'); pg.wait_for_timeout(1000); pg.fill('input[placeholder="Buscar movimiento"]','Ascuas'); pg.wait_for_timeout(400); pg.click('main >> text=Ascuas'); pg.wait_for_timeout(600)
    print(pg.locator('main').inner_text()[:400].replace('\n',' | '))
    pg.click('button:has-text("Editar")'); pg.wait_for_timeout(300)
    pg.locator('label.prob input').fill('40'); pg.screenshot(path='/tmp/m1.png')
    pg.click('button:has-text("Guardar")'); pg.wait_for_timeout(500)
    print(pg.locator('main').inner_text()[:500].replace('\n',' | '))
    b.close()
print('ERR', errs)
