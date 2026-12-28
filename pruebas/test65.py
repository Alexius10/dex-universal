# v0.91: «Sortear otra vez solo: Entrenadores»: cambian los entrenadores y no los salvajes; «Actualizar» con la misma semilla no cambia nada
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.inicio', timeout=120000)
    def tesela(t): pg.click('button.volver:has-text("Secciones")') if pg.locator('button.volver').count() else None; pg.click(f'.teselas:not(.seguir) .tesela:has(b:text-is("{t}"))'); pg.wait_for_timeout(300)
    def pegaso():
        tesela('Entrenadores'); pg.wait_for_timeout(400); return ' / '.join(x.replace('\n',' ')[:60] for x in pg.locator('ul.ents li').all_inner_texts()[:6])
    def ruta29():
        tesela('Pokémon salvajes'); pg.fill('.hack input[type=search]', 'Ruta 29'); pg.wait_for_timeout(400); return pg.locator('.hack li').first.inner_text().replace('\n',' ')[:120]
    tesela('Aleatorio'); pg.fill('input[aria-label="Semilla del aleatorio"]', '77'); pg.click('button:has-text("Hacer aleatorio")'); pg.wait_for_selector('.azar .ok', timeout=60000)
    a1, z1 = pegaso(), ruta29(); print('1:', a1, '|', z1)
    tesela('Aleatorio'); pg.click('button:has-text("Actualizar aleatorio")'); pg.wait_for_selector('.azar .ok', timeout=60000)
    a2, z2 = pegaso(), ruta29(); print('actualizar, igual:', a1 == a2, z1 == z2)
    tesela('Aleatorio')
    pg.click('.resortear button:has-text("Entrenadores")'); pg.wait_for_selector('.azar .ok', timeout=60000); print('msg:', pg.locator('.azar .ok').inner_text()[:90])
    a3, z3 = pegaso(), ruta29(); print('sortear entrenadores: entrenadores cambian', a1 != a3, '| salvajes iguales', z1 == z3); print('3:', a3)
    tesela('Aleatorio'); pg.check('.modo-ent label:has-text("Jefes también al azar") input'); pg.click('button:has-text("Actualizar aleatorio")'); pg.wait_for_selector('.azar .ok', timeout=60000)
    a4 = pegaso(); print('todo al azar: cambian', a4 != a3); print('4:', a4)
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300); print('receta:', pg.locator('.tesela:has(b:text-is("Receta del hack")) small').inner_text())
    print('ERR', errs); b.close()
