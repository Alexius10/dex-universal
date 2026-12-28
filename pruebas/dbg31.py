from playwright.sync_api import sync_playwright
import navhack
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':412,'height':900},accept_downloads=True)
    pg=ctx.new_page()
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.on('dialog', lambda d: (print('dialogo:', d.message), d.accept())); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM)
    pg.wait_for_selector('text=Generar ROM', timeout=120000)
    print(pg.locator('h2:has-text("Objetos y tiendas") + p.sub').inner_text())
    pg.click('summary:has-text("Ayudas para Nuzlocke")')
    pg.locator('.ayuda').nth(0).locator('button').click(); pg.wait_for_selector('.caja .ok')
    pg.locator('.ayuda').nth(1).locator('button').click(); pg.wait_for_timeout(500)
    pg.locator('.ayuda').nth(2).locator('button').click(); pg.wait_for_timeout(1500)
    print('dlg', pg.locator('.dlg').count(), 'ok', pg.locator('.caja .ok').count(), pg.locator('.ayuda').nth(2).inner_text()[:200])
    print(errs)
    b.close()
