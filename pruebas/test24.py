from playwright.sync_api import sync_playwright
import navhack
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1280,'height':900},color_scheme='dark')
    pg=ctx.new_page(); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.fill('input[aria-label="Nombre del nuevo hack"]','Mi hack de Cristal')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM)
    pg.wait_for_selector('text=Generar ROM', timeout=120000)
    # Como un hack antiguo: sin sprites y sin ROM guardada
    pg.evaluate("indexedDB.deleteDatabase('dex-universal-sprites')"); pg.wait_for_timeout(400)
    pg.goto('http://localhost:4173/#pokedex'); pg.reload(); pg.wait_for_timeout(2500)
    print('aviso:', pg.locator('.aviso-sprites').count())
    pg.screenshot(path='/tmp/a1.png')
    pg.set_input_files('.aviso-sprites input[type=file]', ROM); pg.wait_for_timeout(3000)
    print('aviso tras elegir:', pg.locator('.aviso-sprites').count(), 'sprites:', pg.locator('.lista img').count())
    # Ahora la ROM está guardada: si se pierden los sprites, se leen solos
    pg.evaluate("indexedDB.deleteDatabase('dex-universal-sprites')"); pg.wait_for_timeout(400)
    pg.reload(); pg.wait_for_timeout(4000)
    print('auto -> aviso:', pg.locator('.aviso-sprites').count(), 'sprites:', pg.locator('.lista img').count())
    pg.locator('main button').filter(has_text='Charizard').first.click(); pg.wait_for_timeout(800); pg.screenshot(path='/tmp/a2.png')
    pg.goto('http://localhost:4173/#juegos'); pg.wait_for_timeout(800); print(pg.locator('.version').inner_text())
    b.close()
print('ERR', errs)
