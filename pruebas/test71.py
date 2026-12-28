from plant import pl
# v1.03: objetos del suelo y tiendas de Rojo Fuego: leer, Nuzlocke (quitar Revivir), generar y releer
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
    print('teselas:', [t for t in pg.locator('.tesela b').all_inner_texts() if t in ('Objetos y tiendas','Nuzlocke')])
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Nuzlocke"))'); pg.wait_for_timeout(500)
    print(pg.locator('.plantilla li').all_inner_texts()[:2])
    pl(pg,0); pg.wait_for_timeout(1200); print('msg:', pg.locator('p.ok').all_inner_texts())
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=240000)
    pg.click('summary:has-text("Qué se ha escrito")'); print([t for t in pg.locator('.resultado details li').all_inner_texts() if 'tienda' in t or 'suelo' in t][:4], pg.locator('.aviso-bloque').all_inner_texts())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v103.gba'); ctx.close()
    ctx=b.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    cargar(pg, '/tmp/v103.gba')
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Nuzlocke"))'); pg.wait_for_timeout(500)
    print('releída:', pg.locator('.plantilla li').first.inner_text())
    print('ERR', errs); b.close()
