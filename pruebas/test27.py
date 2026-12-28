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
    def abrir(q):
        pg.fill('input[aria-label="Buscar zona o Pokémon salvaje"]',q); pg.wait_for_timeout(300)
        import re
        li=pg.locator('ul.ents li').filter(has=pg.locator('b', has_text=re.compile('^'+re.escape(q)+'$'))).first; li.locator('button.mini').click(); pg.wait_for_timeout(300); return li
    abrir('Pesca: Estanque'); pg.select_option('select[aria-label="Forma de encuentro"]', index=3)
    pg.fill('input[aria-label="Pokémon de la ranura 1"]','Totodile'); pg.locator('input[aria-label="Nivel de la ranura 1"]').fill('22')
    pg.click('text=Guardar zona'); pg.wait_for_timeout(600)
    abrir('Pesca: Remoraid'); pg.select_option('select[aria-label="Forma de encuentro"]', index=3)
    print('Remoraid noche:', pg.input_value('input[aria-label="Pokémon de la ranura 1"]'), pg.input_value('input[aria-label="Nivel de la ranura 1"]'))
    pg.click('text=Cancelar')
    print(pg.locator('h2:has-text("Pokémon salvajes") + p.sub').inner_text())
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    print(pg.locator('.resultado').inner_text()[:300].replace('\n',' | '))
    pg.click('text=Qué se ha escrito'); print(pg.locator('.resultado').inner_text()[-300:].replace('\n',' | '))
    b.close()
print('ERR', errs)
