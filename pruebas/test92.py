# v1.36: casilla «Ajustar los ataques…» en Físico/Especial (Esmeralda)
from playwright.sync_api import sync_playwright
ROM="/home/claude/roms/em/ind-pes.gba"
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':390,'height':844}).new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=180000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Físico/Especial"))'); pg.wait_for_timeout(800)
    pg.click('button:has-text("Activar con las categorías oficiales")'); pg.wait_for_timeout(4000)
    print('casilla:', pg.is_checked('.chk-ajuste input'), pg.locator('.chk-ajuste small').inner_text()[-60:])
    pg.screenshot(path='/tmp/aj1.png', full_page=True)
    pg.uncheck('.chk-ajuste input'); pg.wait_for_timeout(3000); print('tras quitar:', pg.is_checked('.chk-ajuste input'))
    pg.check('.chk-ajuste input'); pg.wait_for_timeout(3000); print('tras poner:', pg.is_checked('.chk-ajuste input'), pg.locator('.chk-ajuste small').inner_text()[-50:])
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Cambios"))'); pg.wait_for_timeout(1500)
    print('cambios receta:', [t for t in pg.locator('section li').all_inner_texts() if 'Físico' in t])
    print('ERR', errs); b.close()
