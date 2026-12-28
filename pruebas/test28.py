from playwright.sync_api import sync_playwright
import navhack
import re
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
    pg.set_input_files('.hack input[type=file]', ROM)
    pg.wait_for_selector('text=Generar ROM', timeout=120000)
    print(pg.locator('h2:has-text("Entrenadores") + p.sub').inner_text(), '|', pg.locator('.espacio small').inner_text())
    pg.fill('input[aria-label="Buscar entrenador"]','Pegaso'); pg.wait_for_timeout(300)
    li=pg.locator('ul.ents li').first; print(li.inner_text().replace('\n',' | '))
    li.locator('button.mini').click(); pg.wait_for_timeout(300)
    pg.locator('.eq .opc label:has-text("Objetos") input').check(); pg.click('text=Añadir Pokémon'); pg.wait_for_timeout(200)
    pg.fill('input[aria-label="Pokémon 3"]','Skarmory'); pg.fill('input[aria-label="Nivel del Pokémon 3"]','14')
    pg.fill('input[aria-label="Objeto del Pokémon 3"]', 'Restos')
    for j,mv in enumerate(['Picotazo','Ataque Arena']): pg.fill(f'input[aria-label="Movimiento {j+1} del Pokémon 3"]', mv)
    li.screenshot(path='/tmp/e1.png')
    pg.click('text=Guardar equipo'); pg.wait_for_timeout(800)
    err=pg.locator('ul.ents .error'); print('error editor:', err.count() and err.inner_text())
    print(pg.locator('ul.ents li').first.inner_text().replace('\n',' | '), '|', pg.locator('.espacio small').inner_text())
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    pg.click('text=Qué se ha escrito'); print(pg.locator('.resultado').inner_text()[-200:].replace('\n',' | '))
    pg.locator('h2:has-text("Entrenadores")').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/e2.png')
    b.close()
print('ERR', errs)
