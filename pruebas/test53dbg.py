# v0.62: Hack rápido: todo junto, generar y comprobar
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))')
    pg.evaluate("() => { for (const l of document.querySelectorAll('.hr-paso label')) if (/Pokémon salvajes|^ *Entrenadores|Iniciales y regalos/.test(l.innerText)) { const i = l.querySelector('input'); if (!i.checked) i.click(); } }")
    pg.click('.perfiles button:has-text("Muy difícil")'); pg.fill('input[aria-label="Semilla del hack rápido"]', '777')
    pg.screenshot(path='/tmp/v62.png', full_page=True)
    pg.locator('text=Aplicar todo').click(force=True)
    pg.wait_for_timeout(20000); pg.screenshot(path='/tmp/t53.png'); print('BOTON', pg.locator('.hr-paso ~ .fila .prim, .fila .prim').all_inner_texts(), pg.url)
    pg.wait_for_selector('.hecho, .hack p.error', timeout=180000); print('ERRORMSG', pg.locator('.hack p.error').all_inner_texts())
    print(pg.locator('.hecho').inner_text().replace('\n',' | '))
    print('cambios:', pg.locator('.n-movil').inner_text())
    pg.click('.n-movil'); pg.wait_for_timeout(400)
    pg.locator('button:has-text("Resumen para compartir")').click(force=True); pg.wait_for_timeout(400)
    t=pg.locator('.resumen-c textarea').input_value(); print('RESUMEN', len(t)); print(chr(10).join(t.split(chr(10))[:22]))
    pg.screenshot(path='/tmp/v62r.png')
    pg.locator('button[aria-label="Volver"], .volver').first.click(force=True); pg.wait_for_timeout(300)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))') if pg.locator('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))').count() else None
    pg.click('.gen-btn, .gen-inicio'); pg.wait_for_timeout(500)
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=180000)
    print('res:', pg.locator('.resultado h3').inner_text(), '| no aplicado:', pg.locator('.aviso-bloque').all_inner_texts()[:3])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v62.gbc')
    pg.locator('button[aria-label="Deshacer el último cambio"]').click(force=True)
    pg.wait_for_timeout(800); print('tras deshacer:', pg.locator('.n-movil').inner_text() if pg.locator('.n-movil').count() else '?')
    print('ERR', errs); b.close()
