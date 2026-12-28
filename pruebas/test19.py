from playwright.sync_api import sync_playwright
import navhack
ROM='/mnt/user-data/uploads/Pokemon_Edicion_Oro_HeartGold_ESP.nds'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,accept_downloads=True)
    pg=ctx.new_page()
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.goto('http://localhost:4173/'); pg.wait_for_selector('.hack')
    pg.fill('input[aria-label="Nombre del nuevo hack"]','Salvajes HG')
    pg.set_input_files('.hack input[type=file]', ROM)
    pg.wait_for_selector('.teselas', timeout=300000)
    pg.fill('input[aria-label="Buscar zona o Pokémon salvaje"]','Ruta 29'); pg.wait_for_timeout(400)
    li=pg.locator('ul.ents li').first
    li.locator('button:has-text("Editar")').click(); pg.wait_for_timeout(400)
    pg.screenshot(path='/home/claude/pruebas/z1.png')
    pg.fill('input[aria-label="Pokémon de la ranura 1"]','Pikachu')
    pg.fill('input[aria-label="Nivel de la ranura 1"]','9')
    pg.select_option('select[aria-label="Forma de encuentro"]', index=2)
    print('nivel noche r1:', pg.input_value('input[aria-label="Nivel de la ranura 1"]'))
    pg.fill('input[aria-label="Pokémon de la ranura 2"]','Mareep')
    pg.click('text=Guardar zona'); pg.wait_for_timeout(1500)
    print(li.inner_text())
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    print(pg.locator('.resultado').inner_text()[:400])
    with pg.expect_download(timeout=300000) as d2: pg.click('text=Descargar ROM')
    d2.value.save_as('/tmp/webz.nds')
    b.close()
print('ERR', errs)
