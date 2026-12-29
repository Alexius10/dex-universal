from playwright.sync_api import sync_playwright
import navhack
ROM='/mnt/user-data/uploads/5585_-_Pokemon_-_Black_Version_full_Español.nds'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,accept_downloads=True)
    pg=ctx.new_page()
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.goto('http://localhost:4173/'); pg.wait_for_selector('.hack')
    pg.fill('input[aria-label="Nombre del nuevo hack"]','Blaze Black individual')
    pg.set_input_files('.hack input[type=file]', ROM)
    pg.wait_for_selector('h2:has-text("Entrenadores")', timeout=180000)
    print(pg.locator('.filtros-ent + p').inner_text())
    pg.evaluate("document.querySelector('.ops').open=true"); [(pg.locator(f'button:has-text("{b}")').click(), pg.wait_for_timeout(2500)) for b in ('Triples y rotatorios a individuales', 'Dobles a individuales')]
    print(pg.locator('.filtros-ent + p').inner_text())
    pg.fill('input[aria-label="Buscar entrenador"]','Catleya'); pg.wait_for_timeout(400)
    pg.screenshot(path='/home/claude/pruebas/z1.png', full_page=True)
    pg.locator('select[aria-label="Tipo de combate de Catleya"]').first.select_option('doble'); pg.wait_for_timeout(1500)
    print(pg.locator('.filtros-ent + p').inner_text())
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=180000)
    print(pg.locator('.resultado h3').inner_text())
    with pg.expect_download(timeout=300000) as d2: pg.click('text=Descargar ROM')
    d2.value.save_as('/tmp/web_bb.nds')
    b.close()
print('ERR', errs)
