# v0.96: qué enseña cada MT: aplicar, generar, releer
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1280,'height':900}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    def cargar(pg, rom):
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.inicio', timeout=120000)
    cargar(pg, ROM)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Aleatorio"))'); pg.wait_for_timeout(300)
    for t in ['Pokémon salvajes','Entrenadores','Iniciales y regalos','Combates fijos, Casino']: pg.uncheck(f'.opc label:has-text("{t}") input >> nth=0')
    pg.check('label:has-text("Qué enseña cada MT") input'); pg.click('button:has-text("Hacer aleatorio")'); pg.wait_for_selector('.azar .ok', timeout=90000)
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    pg.click('summary:has-text("Qué se ha escrito")'); print([t for t in pg.locator('.resultado details li').all_inner_texts() if t.startswith('MT')], pg.locator('.aviso-bloque').all_inner_texts())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v96.gbc'); ctx.close()
    ctx=b.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    cargar(pg, '/tmp/v96.gbc'); print('releída: aviso', [x[:80] for x in pg.locator('.avisos-ini li, .aviso').all_inner_texts()][:3])
    print('ERR', errs); b.close()
