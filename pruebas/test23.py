from playwright.sync_api import sync_playwright
import navhack
ROM='/home/claude/roms/em/ind-pes.gba'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844})
    # Sin sistema de archivos privado: debe usar IndexedDB
    ctx.add_init_script("try{ Object.defineProperty(StorageManager.prototype,'getDirectory',{value:undefined}); }catch(e){}")
    pg=ctx.new_page(); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.fill('input[aria-label="Nombre del nuevo hack"]','Esm')
    pg.set_input_files('.hack input[type=file]', ROM)
    pg.wait_for_selector('text=Generar ROM', timeout=120000)
    print('lista:', pg.locator('text=ROM base lista').inner_text())
    # Borrar sprites guardados y recargar: debe ofrecer leerlos de la ROM guardada
    pg.evaluate("indexedDB.deleteDatabase('dex-universal-sprites')"); pg.wait_for_timeout(500)
    pg.reload(); pg.wait_for_timeout(2500); pg.locator('button.volver').first.click(); pg.wait_for_selector('text=Generar ROM'); pg.wait_for_timeout(800)
    pg.wait_for_timeout(4000)
    print('aviso tras lectura automática:', pg.locator('.aviso-sprites').count())
    pg.click('.tabs >> text=Pokédex'); pg.wait_for_timeout(800); print('sprites en lista:', pg.locator('.lista img').count())
    pg.click('.tabs >> text=Hack'); pg.wait_for_selector('text=Generar ROM y parche')
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000); print(pg.locator('.resultado h3').inner_text())
    # Quitar la ROM de la biblioteca: generar debe pedir el archivo
    pg.click('text=Salir del hack'); pg.click('.tabs >> text=Hack'); pg.wait_for_selector('.biblio li')
    pg.click('.biblio button:has-text("Quitar")'); pg.wait_for_timeout(500)
    print('biblioteca tras quitar:', pg.locator('.biblio li').count())
    pg.reload(); pg.wait_for_selector('.hack'); pg.click('.lista button:has-text("Esm")'); pg.wait_for_selector('text=Generar ROM')
    print('pide ROM:', pg.locator('text=Elegir ROM base y generar').count())
    b.close()
print('ERR', errs)
