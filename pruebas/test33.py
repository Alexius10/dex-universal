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
    li=pg.locator('.reg li').nth(1)
    li.locator('input').nth(0).fill('Squirtle'); li.locator('button:has-text("Guardar")').click(); pg.wait_for_timeout(800)
    print(pg.locator('.ok').last.inner_text())
    pg.fill('input[aria-label="Buscar entrenador"]','Rival'); pg.wait_for_timeout(300)
    print([t.replace('\n',' ') for t in pg.locator('ul.ents li').all_inner_texts()[:8]])
    pg.locator('.reg').screenshot(path='/tmp/r1.png')
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    pg.click('text=Qué se ha escrito'); print(pg.locator('.resultado').inner_text()[-260:].replace('\n',' | '))
    b.close()
print('ERR', errs)
