# v0.53: correr con B junto al resto de mejoras; generar y releer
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
    for n in ('Límite de nivel','Caramelo Raro infinito','Repelente infinito','Correr con B','MT reutilizables','Texto rápido por defecto','Obediencia total','Centro Pokémon portátil','MO sin enseñarlas'):
        pg.check(f'label.op:has-text("{n}") input'); pg.wait_for_timeout(400)
    pg.screenshot(path='/tmp/v53.png', full_page=True)
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300); print('tesela:', pg.locator('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))').inner_text().replace('\n',' '))
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    print('res:', pg.locator('.resultado h3').inner_text(), '| no aplicado:', pg.locator('.aviso-bloque').all_inner_texts())
    pg.click('summary:has-text("Qué se ha escrito")'); print([t for t in pg.locator('.resultado details li').all_inner_texts() if 'Correr' in t or 'MT' in t or 'Texto' in t or 'Obediencia' in t or 'Botiquín' in t or 'MO sin' in t or 'Repelente inf' in t or 'nivel' in t])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v53.gbc'); ctx.close()
    ctx=b.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    cargar(pg, '/tmp/v53.gbc')
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg.wait_for_timeout(400)
    print('releída:', [(n, pg.locator(f'label.op:has-text("{n}") input').is_checked(), pg.locator(f'label.op:has-text("{n}") input').is_disabled()) for n in ('Límite de nivel','Caramelo Raro infinito','Repelente infinito','Correr con B','MT reutilizables','Texto rápido por defecto','Obediencia total','Centro Pokémon portátil','MO sin enseñarlas')])
    print('ERR', errs); b.close()
