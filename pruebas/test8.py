from playwright.sync_api import sync_playwright
ROM='/mnt/user-data/uploads/5585_-_Pokemon_-_Black_Version_full_Español.nds'; SAV='/mnt/user-data/uploads/0648052b-5585_-_Pokemon_-_Black_Version_full_Espa_ol.sav'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,accept_downloads=True); pg=ctx.new_page()
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.goto('http://localhost:4173/'); pg.wait_for_selector('.archivos')
    pg.set_input_files('.archivo:nth-child(1) input[type=file]', ROM); pg.fill('input[aria-label="Nombre del hack"]','Blaze Black (ES)'); pg.click('text=Leer datos'); pg.wait_for_selector('.msg', timeout=60000)
    pg.set_input_files('.archivo:nth-child(2) input[type=file]', SAV); pg.wait_for_selector('.pkcard')
    # 1) crear
    pg.click('.acciones >> text=Crear Pokémon'); f=pg.locator('.editor')
    f.locator('label:has-text("Especie") input').fill('Snivy'); f.locator('label:has-text("Nivel") input').fill('20')
    f.locator('label:has-text("Género") select').select_option('hembra'); f.locator('label.chk:has-text("Variocolor") input').check()
    print('destinos', f.locator('label:has-text("Destino") select').inner_text().replace('\n',' | '))
    f.locator('label:has-text("Destino") select').select_option(label='BOX 2 (26 libres)')
    pg.click('.editor button.prim'); pg.wait_for_selector('.ficha'); print('creado:', pg.inner_text('.ficha header').replace('\n',' '), '|', pg.inner_text('.ficha .datos').replace('\n',' ')[:120])
    print('movs', [l for l in pg.inner_text('.ficha').split('\n') if l][20:32])
    # 2) slowbro variocolor + rotom a rotom calor
    pg.click('.volver'); pg.locator('.rejilla.equipo .pkcard').nth(0).click(); pg.click('.edbar >> text=Editar'); pg.locator('.editor label.chk:has-text("Variocolor") input').check(); pg.click('.editor button.prim'); pg.wait_for_timeout(300); print('slowbro', pg.inner_text('.ficha header h1'))
    pg.click('.volver'); pg.locator('.rejilla.equipo .pkcard').nth(5).click(); pg.click('.edbar >> text=Editar')
    pg.locator('.editor label:has-text("Especie") input').fill('Rotom Calor'); pg.locator('label.chk:has-text("Solo aprendibles") input').uncheck(); pg.click('.editor button.prim'); pg.wait_for_timeout(300)
    if pg.locator('.editor .error').count(): print('ERR editor', pg.inner_text('.editor .error'))
    print('rotom', pg.inner_text('.ficha header').replace('\n',' '), [l for l in pg.inner_text('.ficha').split('\n') if 'coinciden' in l])
    # 3) cambiar especie de una de caja
    pg.click('.volver'); pg.locator('.rejilla:not(.equipo) .pkcard').nth(1).click(); pg.click('.edbar >> text=Editar')
    pg.locator('.editor label:has-text("Especie") input').fill('Dragonite'); pg.locator('label.chk:has-text("Solo aprendibles") input').uncheck(); pg.click('.editor button.prim'); pg.wait_for_timeout(300)
    print('caja', pg.inner_text('.ficha header').replace('\n',' '), pg.inner_text('.ficha .datos').split('\n')[:3])
    pg.click('.volver'); print(pg.inner_text('.barra-cambios'))
    with pg.expect_download() as d: pg.click('text=Descargar .sav editado')
    d.value.save_as('/home/claude/pruebas/desde_app3.sav')
    b.close()
print('ERR', errs)
