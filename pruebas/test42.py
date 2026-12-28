# v0.49: plantilla Nuzlocke (un solo deshacer) y cambios en bloque (captura, huevos, niveles), con generación y relectura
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
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Plantillas"))'); pg.click('text=Aplicar plantilla Nuzlocke'); pg.wait_for_selector('.ok', timeout=30000)
    print('plantilla:', pg.locator('.ok').inner_text()); print('cab:', pg.locator('.n-movil').inner_text())
    pg.screenshot(path='/tmp/v49_plantilla.png', full_page=True)
    pg.click('button[aria-label="Deshacer el último cambio"]'); pg.wait_for_timeout(600); print('tras un deshacer:', pg.locator('.n-movil').inner_text())
    pg.click('button[aria-label="Rehacer"]'); pg.wait_for_timeout(600)
    pg.click('button.volver'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("En bloque"))')
    for i,sel in enumerate(('Multiplicador de captura','Velocidad de los huevos')):
        pg.locator(".bloque").nth(i).locator("button.prim").click(); pg.wait_for_timeout(800); print(' ', pg.locator('.ok').inner_text())
    pg.select_option('select[aria-label="Velocidad de los huevos"]', 'min'); pg.locator(".bloque").nth(1).locator("button.prim").click(); pg.wait_for_timeout(800); print(' ', pg.locator('.ok').inner_text())
    pg.select_option('select[aria-label="Diferencia de nivel"]', '5'); pg.locator(".bloque").nth(2).locator("button.prim").click(); pg.wait_for_timeout(800); print(' ', pg.locator('.ok').inner_text())
    pg.screenshot(path='/tmp/v49_bloque.png', full_page=True)
    print('cab:', pg.locator('.n-movil').inner_text())
    pg.click('.n-movil'); pg.wait_for_timeout(400)
    print('pikachu:', pg.locator('section.grupo li:has-text("Pikachu")').first.inner_text().replace('\n',' | '))
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    print('res:', pg.locator('.resultado h3').inner_text(), '| no aplicado:', pg.locator('.aviso-bloque').count())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v49.gbc'); ctx.close()
    ctx=b.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    cargar(pg, '/tmp/v49.gbc')
    pg.click('.tabs >> text=Pokédex'); pg.fill('input[type=search]','Pikachu'); pg.wait_for_timeout(300); pg.click('.lista button:has-text("Pikachu")'); pg.wait_for_timeout(400)
    print('releído ratio:', pg.locator('h3:text-is("Ratio de captura") + p').inner_text())
    print('ERR', errs); b.close()
