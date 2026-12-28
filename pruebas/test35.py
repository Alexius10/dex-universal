from plant import pl
# Flujo completo recomendado: aleatorio (solo iniciales) -> aleatorio total -> dificultad x2 -> retoque -> dificultad -> evoluciones -> Nuzlocke -> generar
from playwright.sync_api import sync_playwright
import navhack
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':412,'height':900},accept_downloads=True)
    pg=ctx.new_page(); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM)
    pg.wait_for_selector('text=Generar ROM', timeout=120000)
    pg.click('summary:has-text("Aleatorio")'); pg.fill('input[aria-label="Semilla del aleatorio"]','7')
    pg.locator('.azar label:has-text("Pokémon salvajes") input').uncheck(); pg.locator('.azar label:has-text("Entrenadores") input').uncheck()
    pg.click('.azar .acciones .prim'); pg.wait_for_selector('.azar .ok')
    pg.fill('input[aria-label="Buscar entrenador"]','Rival'); pg.wait_for_timeout(300)
    print('rival tras iniciales:', [x.replace('\n',' ')[:60] for x in pg.locator('ul.ents li').all_inner_texts()[:3]], [pg.locator('.reg li input').nth(i*3).input_value() for i in range(3)])
    pg.locator('.azar label:has-text("Pokémon salvajes") input').check(); pg.locator('.azar label:has-text("Entrenadores") input').check()
    pg.click('.azar .acciones .prim'); pg.wait_for_timeout(2500)
    pg.click('summary:has-text("Dificultad automática")'); pg.fill('input[aria-label="Porcentaje de subida de nivel"]','20')
    pg.click('.dif .acciones .prim'); pg.wait_for_selector('.dif .ok', timeout=60000)
    pg.fill('input[aria-label="Buscar entrenador"]','Pegaso'); pg.wait_for_timeout(300); print('1:', pg.locator('ul.ents li').first.inner_text().replace('\n',' '))
    pg.click('.dif .acciones .prim'); pg.wait_for_timeout(1500); print('2:', pg.locator('ul.ents li').first.inner_text().replace('\n',' '))
    # retoque a mano de Pegaso y otra vez dificultad: Pegaso parte del retoque, el resto no acumula
    li=pg.locator('ul.ents li').first; li.locator('button.mini').click(); pg.fill('input[aria-label="Nivel del Pokémon 1"]','10'); pg.click('text=Guardar equipo'); pg.wait_for_timeout(500)
    pg.click('.dif .acciones .prim'); pg.wait_for_timeout(1500); print(pg.locator('.dif .ok').inner_text()); print('3:', pg.locator('ul.ents li').first.inner_text().replace('\n',' '))
    pg.fill('input[aria-label="Buscar entrenador"]','Antón'); pg.wait_for_timeout(300); print('Antón:', pg.locator('ul.ents li').first.inner_text().replace('\n',' '))
    pg.click('summary:has-text("Evoluciones por intercambio")'); pg.click('text=Cambiar evoluciones marcadas'); pg.wait_for_selector('.evf .ok')
    pg.click('summary:has-text("Ayudas para Nuzlocke")')
    pl(pg,0); pg.wait_for_timeout(600)
    pl(pg,1); pg.wait_for_timeout(600)
    pg.locator('.azar label:has-text("Objetos del suelo") input').first.check(); pg.click('.azar .acciones .prim'); pg.wait_for_timeout(3000)
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    t=pg.locator('.resultado').inner_text(); print(pg.locator('.resultado h3').inner_text(), '| no aplicados:', 'No se ha' in t or 'no aplicad' in t.lower())
    with pg.expect_download() as dl: pg.locator('.resultado a').first.click()
    dl.value.save_as('/tmp/todo.gbc')
    with pg.expect_download() as dl: pg.locator('.resultado a').nth(1).click()
    dl.value.save_as('/tmp/todo.bps')
    b.close()
print('ERR', errs)
