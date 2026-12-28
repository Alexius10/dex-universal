# Revisión: Nuzlocke + Botiquín → aviso al generar
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1280,'height':900}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Plantillas"))'); pg.click('text=Aplicar plantilla Nuzlocke'); pg.wait_for_timeout(1500)
    pg.click('button.volver:has-text("Secciones")'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))')
    pg.check('label.op:has-text("Centro Pokémon portátil") input'); pg.wait_for_timeout(500)
    pg.click('.gen-btn, .gen-inicio'); pg.wait_for_timeout(800)
    print([x for x in pg.locator('body').inner_text().split('\n') if 'Botiquín' in x or 'Nuzlocke' in x][:4])
    print('ERR', errs); b.close()
