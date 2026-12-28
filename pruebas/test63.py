# v0.89: Celebi (GS Ball): activar, Pokédex del hack, generar, releer
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
def cargar(pg, rom):
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.teselas', timeout=120000)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    cargar(pg, ROM)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))')
    pg.locator('label.op:has-text("Celebi") input').check(); pg.wait_for_timeout(600); print('msg:', pg.locator('p.ok').all_inner_texts())
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Pokédex del hack"))'); pg.wait_for_timeout(800)
    pg.select_option('.filtros select', 'todos'); pg.wait_for_timeout(400); c=pg.locator('ul.rejilla li:has-text("Celebi")').first; c.locator('button').click(); pg.wait_for_timeout(300); print('dex:', c.get_attribute('class'), c.inner_text().replace('\n',' ')[:200])
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    pg.click('summary:has-text("Qué se ha escrito")'); print([t for t in pg.locator('.resultado details li').all_inner_texts() if 'mochila' in t])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v89.gbc'); ctx.close()
    ctx=b.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    cargar(pg, '/tmp/v89.gbc')
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg.wait_for_timeout(400)
    r=pg.locator('label.op:has-text("Celebi") input'); print('releída: gsball', r.is_checked(), r.is_disabled())
    print('ERR', errs); b.close()
