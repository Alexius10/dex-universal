# Revisión: aleatorio de objetos con el Repelente infinito y aviso de tope más bajo
from playwright.sync_api import sync_playwright
import json
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))')
    pg.check('label.op:has-text("Repelente infinito") input'); pg.wait_for_timeout(500)
    pg.check('label.op:has-text("Límite de nivel") input'); pg.wait_for_timeout(500)
    pg.click('.modos button:has-text("Personalizado")'); pg.wait_for_timeout(500)
    i=pg.locator('input[aria-label="Tope: 3.ª medalla de Johto"]'); i.fill('12'); i.press('Tab'); pg.wait_for_timeout(500)
    print('aviso baja:', pg.locator('.baja').count(), pg.locator('.baja').first.inner_text() if pg.locator('.baja').count() else '')
    # dos cambios seguidos sin esperar (estado no obsoleto)
    a=pg.locator('input[aria-label="Tope: 4.ª medalla de Johto"]'); a.fill('30'); a.press('Tab')
    pg.check('label.op:has-text("Correr con B") input'); pg.wait_for_timeout(800)
    print('tras dos seguidos: tope4', pg.locator('input[aria-label="Tope: 4.ª medalla de Johto"]').input_value(), '| correr', pg.locator('label.op:has-text("Correr con B") input').is_checked())
    pg.click('button.volver:has-text("Secciones")'); pg.click(".teselas:not(.seguir) .tesela:has(b:text-is(\"Nuzlocke\"))"); pg.wait_for_timeout(400)
    pg.click('button.enlace:has-text("Aleatorio")'); pg.wait_for_timeout(600)
    q=pg.locator('.azar .opc > label.chk:has(input:checked) input')
    while q.count(): q.first.uncheck()
    pg.check('.azar label.chk:has-text("Objetos del suelo") >> input >> nth=0'); pg.click('button:has-text("Hacer aleatorio")'); pg.wait_for_timeout(1500)
    pg.click('.n-movil'); pg.wait_for_timeout(400)
    g=pg.locator('section.grupo:has(h3:text-is("Objetos del suelo"))').inner_text()
    print('Ruta 29:', [l for l in g.split('\n') if 'Ruta 29' in l or 'Ruta 32' in l][:4])
    lineas=g.split('\n'); print('destinos Repelente:', [lineas[k-1]+' '+lineas[k] for k in range(1,len(lineas)) if lineas[k].endswith('→ Repelente')])
    print('ERR', errs); b.close()
