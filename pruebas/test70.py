# v0.99: iniciales y regalos de Rojo Fuego: cambiar inicial (con rival) y nivel común; generar y releer; aleatorio de iniciales
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/fr/pkrofu.gba'
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
def cargar(pg, rom):
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.teselas', timeout=180000)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    cargar(pg, ROM)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Iniciales y regalos"))'); pg.wait_for_timeout(500)
    print('regalos:', pg.locator('ul.reg > li').count(), '| huevo sin nivel:', pg.locator('ul.reg > li:has-text("Huevo") .nv').count() == 0)
    li=pg.locator('ul.reg > li').first
    inp=li.locator('.esp input'); inp.fill('Chikorita'); pg.wait_for_timeout(200)
    li.locator('.nv input').fill('7'); li.locator('button.guardar').click(); pg.wait_for_timeout(1200)
    print('msg:', pg.locator('.reg small.ok, .reg p.error').all_inner_texts())
    print('niveles:', [x.input_value() for x in pg.locator('ul.reg > li .nv input').all()[:3]])
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=240000)
    pg.click('summary:has-text("Qué se ha escrito")'); print([t for t in pg.locator('.resultado details li').all_inner_texts() if 'Inicial' in t or 'Teren' in t][:6], pg.locator('.aviso-bloque').all_inner_texts())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v99.gba'); ctx.close()
    ctx=b.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    cargar(pg, '/tmp/v99.gba')
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Iniciales y regalos"))'); pg.wait_for_timeout(500)
    li=pg.locator('ul.reg > li').first
    print('releída:', li.locator('.esp input').input_value(), [x.input_value() for x in pg.locator('ul.reg > li .nv input').all()[:3]])
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Aleatorio"))'); pg.wait_for_timeout(300)
    for n in ('Pokémon salvajes','Entrenadores'): pg.uncheck(f'.opc label:has-text("{n}") input >> nth=0')
    pg.check('.opc label:has-text("Iniciales y regalos") input >> nth=0')
    pg.click('button:has-text("Hacer aleatorio")'); pg.wait_for_selector('.azar .ok', timeout=90000); print(pg.locator('.azar .ok').inner_text()[:200])
    print('ERR', errs); b.close()
