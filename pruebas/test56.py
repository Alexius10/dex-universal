# v0.69: Resumen de jefes
import sys
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
W=int(sys.argv[1]) if len(sys.argv)>1 else 390
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':W,'height':900}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg.check('label.op:has-text("Límite de nivel") input'); pg.wait_for_timeout(300)
    pg.click('button.volver:has-text("Secciones")'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Dificultad"))'); pg.click('.dif .perfiles button:has-text("Difícil")'); pg.click('.dif .acciones .prim'); pg.wait_for_selector('.dif .ok', timeout=60000)
    pg.click('button.volver:has-text("Secciones")'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Resumen de jefes"))'); pg.wait_for_timeout(600)
    print('variantes:', pg.locator('.var button').all_inner_texts(), '| lugares:', len(pg.locator('.lugar').all_inner_texts()), '| jefes:', pg.locator('.jefe').count())
    for x in pg.locator('.jefe header').all_inner_texts()[:6]: print('  ', x.replace('\n',' | '))
    print('  ...', [x.replace('\n',' | ') for x in pg.locator('.jefe header').all_inner_texts()[-10:]])
    pg.click('.var button >> nth=2'); pg.wait_for_timeout(300); print('rival v3:', pg.locator('.jefe').first.inner_text().replace('\n',' | ')[:200])
    pg.screenshot(path=f'/tmp/v69_{W}.png', full_page=True)
    pg.locator('.jefe .editar').nth(1).click(); pg.wait_for_timeout(500); print('editar → busca:', pg.locator('.hack input[type=search]').input_value(), '|', pg.locator('ul.ents li').count())
    print('ERR', errs); b.close()
