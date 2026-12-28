from plant import pl
# v0.43: pantalla de Cambios (resumen, volver al original uno y por sección) y asistente de Generar
import sys
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
vp={'width':390,'height':844} if len(sys.argv)>1 and sys.argv[1]=='movil' else {'width':1280,'height':900}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport=vp,color_scheme='dark'); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM)
    pg.wait_for_selector('.teselas', timeout=120000)
    pg.click('.cambios-n, .cifras button:first-child' if vp['width']>500 else '.n-movil'); pg.wait_for_timeout(200)
    print('vacío:', pg.locator('.vacio').inner_text().replace('\n',' '))
    pg.click('button.volver')
    # Cambios variados: ayudas Nuzlocke + un entrenador + una zona
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Nuzlocke"))'); pl(pg,0); pg.wait_for_timeout(600)
    pg.click('button.volver'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Entrenadores"))'); pg.fill('input[aria-label="Buscar entrenador"]','Pegaso'); pg.wait_for_timeout(300)
    pg.locator('ul.ents li').first.locator('button:has-text("Equipo")').click(); pg.locator('input[aria-label="Pokémon 1"]').fill('Totodile'); pg.click('text=Guardar equipo'); pg.wait_for_timeout(600)
    pg.click('button.volver'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Pokémon salvajes"))'); pg.locator('ul.ents li').first.locator('button:has-text("Editar")').click()
    pg.locator('input[aria-label="Pokémon de la ranura 1"]').fill('Togepi'); pg.click('text=Guardar zona'); pg.wait_for_timeout(600)
    pg.click('button.volver'); pg.click('.cambios-n, .cifras button:first-child' if vp['width']>500 else '.n-movil'); pg.wait_for_timeout(300)
    pg.screenshot(path=f'/tmp/v43_cambios_{vp["width"]}.png', full_page=True)
    for g in pg.locator('section.grupo:has(button.volver-o)').all(): print('  ', g.locator('header').inner_text().replace('\n',' '), '|', g.locator('li').first.inner_text().replace('\n',' | ')[:110])
    print('cab:', pg.locator('.hack-cab, .ini-cab').first.inner_text().replace('\n',' '))
    g=pg.locator('section.grupo:has(h3:text-is("Entrenadores"))'); g.locator('button.volver-o').first.click(); pg.wait_for_timeout(600)
    print('tras volver entrenador:', pg.locator('section.grupo h3').all_inner_texts(), pg.locator('.hack-cab, .ini-cab').first.inner_text().replace('\n',' '))
    g=pg.locator('section.grupo:has(h3:text-is("Objetos del suelo"))'); g.locator('button.todo').click(); pg.wait_for_timeout(1200)
    print('tras sección:', pg.locator('section.grupo h3').all_inner_texts(), pg.locator('.hack-cab, .ini-cab').first.inner_text().replace('\n',' '))
    pg.click('.gen-btn, .gen-inicio'); pg.wait_for_timeout(200)
    (pg.set_input_files('.pasos input[type=file]', ROM) if pg.locator('.pasos input[type=file]').count() else pg.click('text=Generar ROM y parche')); pg.wait_for_selector('.resultado', timeout=120000)
    pg.screenshot(path=f'/tmp/v43_generar_{vp["width"]}.png', full_page=True)
    print('resultado:', pg.locator('.resultado h3').inner_text(), '| pasos hechos:', pg.locator('.pasos li.hecho').count())
    print('ERR', errs); b.close()
