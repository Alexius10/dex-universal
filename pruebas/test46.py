# v0.52: Repelente infinito: activar (coloca en Ruta 29, quita de tiendas), desactivar (restaura), generar y releer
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
    rep=pg.locator('label.op:has-text("Repelente infinito") input')
    rep.check(); pg.wait_for_timeout(600); print('msg:', pg.locator('p.ok').inner_text())
    pg.click('.n-movil'); pg.wait_for_timeout(300)
    print('cambios:', ' | '.join(x.replace('\n',' ') for x in pg.locator('section.grupo').all_inner_texts() if 'Objetos' in x or 'Reglas' in x or 'Tiendas' in x)[:700])
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg.wait_for_timeout(300)
    rep=pg.locator('label.op:has-text("Repelente infinito") input'); rep.uncheck(); pg.wait_for_timeout(600); print('quitado:', pg.locator('p.ok').inner_text(), '| cambios total:', pg.locator('.n-movil').inner_text())
    rep.check(); pg.wait_for_timeout(600)
    pg.click('.gen-btn, .gen-inicio'); print('avisos:', pg.locator('.avisos li, .aviso-bloque li').all_inner_texts()[:6])
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    print('res:', pg.locator('.resultado h3').inner_text(), '| no aplicado:', pg.locator('.aviso-bloque').all_inner_texts())
    pg.click('summary:has-text("Qué se ha escrito")'); print([t for t in pg.locator('.resultado details li').all_inner_texts() if 'epelente' in t or 'Ruta 29' in t or 'ienda' in t][:8])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v52.gbc'); ctx.close()
    ctx=b.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    cargar(pg, '/tmp/v52.gbc')
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg.wait_for_timeout(400)
    r=pg.locator('label.op:has-text("Repelente infinito") input'); print('releída: repelente', r.is_checked(), r.is_disabled())
    print('ERR', errs); b.close()
