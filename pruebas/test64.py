# v0.90: combates fijos y premios: editar, generar, releer, aleatorio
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
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Combates fijos y premios"))'); pg.wait_for_timeout(500)
    print('grupos:', pg.locator('.hack h3').all_inner_texts())
    li=pg.locator('ul.reg li:has-text("Ruta 36")'); li.locator('input').first.fill('Heracross'); li.locator('input').nth(1).fill('25'); li.locator('button.guardar').click(); pg.wait_for_timeout(600)
    print('msg:', pg.locator('p.ok').all_inner_texts(), pg.locator('p.error').all_inner_texts())
    li=pg.locator('ul.reg li:has-text("EMY")'); li.locator('input').first.fill('Magnemite'); li.locator('input').nth(1).fill('Dragonite'); li.locator('button.guardar').click(); pg.wait_for_timeout(600)
    print('msg:', pg.locator('p.ok').all_inner_texts(), pg.locator('p.error').all_inner_texts())
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    pg.click('summary:has-text("Qué se ha escrito")'); print([t for t in pg.locator('.resultado details li').all_inner_texts() if 'Ruta 36' in t or 'EMY' in t], pg.locator('.aviso-bloque').all_inner_texts())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v90.gbc'); ctx.close()
    ctx=b.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    cargar(pg, '/tmp/v90.gbc')
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Combates fijos y premios"))'); pg.wait_for_timeout(500)
    print('releída:', pg.locator('ul.reg li:has-text("Ruta 36") input').first.input_value(), pg.locator('ul.reg li:has-text("Ruta 36") input').nth(1).input_value(), pg.locator('ul.reg li:has-text("EMY") input').first.input_value(), pg.locator('ul.reg li:has-text("EMY") input').nth(1).input_value())
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Aleatorio"))'); pg.wait_for_timeout(300)
    for t in ['Pokémon salvajes','Entrenadores','Iniciales y regalos']: pg.uncheck(f'label:has-text("{t}") input')
    pg.click('.azar .acciones .prim'); pg.wait_for_selector('.azar .ok', timeout=60000)
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Combates fijos y premios"))'); pg.wait_for_timeout(500)
    print('tras aleatorio:', [x.replace('\n',' ')[:60] for x in pg.locator('ul.reg li').all_inner_texts()][:6])
    print('ERR', errs); b.close()
