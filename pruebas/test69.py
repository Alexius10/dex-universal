# v0.98: Resumen de jefes y gráfica en Rojo Fuego (con dificultad Difícil)
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/fr/pkrofu.gba'
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=180000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Resumen de jefes"))'); pg.wait_for_timeout(600)
    print('variantes:', pg.locator('.var button').all_inner_texts(), '| lugares:', pg.locator('h3.lugar').count(), '| jefes:', pg.locator('article.jefe').count(), '| gráfica:', pg.locator('svg').count() > 0)
    print(pg.locator('article.jefe header small').first.inner_text())
    pg.click('.var button >> nth=2'); pg.wait_for_timeout(300); print('rival 3:', pg.locator('article.jefe').first.inner_text().split('\n')[:4])
    pg.screenshot(path='/tmp/v98.png', full_page=True)
    print('ERR', errs); b.close()
