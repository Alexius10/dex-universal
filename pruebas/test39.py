# v0.46: herramienta Físico/Especial en Cristal: activar con oficiales, retocar uno, generar, releer la ROM generada
import sys
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1280,'height':900}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Físico/Especial"))'); pg.wait_for_selector('text=Activar con las categorías oficiales (', timeout=30000)
    print('boton:', pg.locator('button.prim').first.inner_text())
    pg.click('text=Activar con las categorías oficiales'); pg.wait_for_selector('.resumen', timeout=30000); pg.wait_for_timeout(500)
    print('resumen:', pg.locator('.resumen').inner_text().replace('\n',' '), '|', pg.locator('.ok').inner_text())
    print('cab:', pg.locator('.hack-cab, .ini-cab').first.inner_text().replace('\n',' '))
    # Retoque: Triturar a especial (oficial físico)
    pg.fill('input[aria-label="Buscar movimiento"]','Triturar'); pg.uncheck('label.chk:has-text("Solo los distintos") input'); pg.wait_for_timeout(300)
    li=pg.locator('ul.movs li').first; print('triturar antes:', li.inner_text().replace('\n',' '))
    li.locator('button:has-text("Especial")').click(); pg.wait_for_timeout(600)
    print('triturar después:', pg.locator('ul.movs li').first.inner_text().replace('\n',' '))
    pg.screenshot(path='/tmp/v46_division.png', full_page=True)
    # Ficha de movimiento: selector de categoría
    pg.click('.tabs >> text=Datos'); pg.click('.seg-datos >> text=Movimientos'); pg.wait_for_timeout(800); pg.fill('input[placeholder="Buscar movimiento"]','Puño Fuego'); pg.wait_for_timeout(400); pg.click('main >> text=Puño Fuego'); pg.wait_for_timeout(500)
    print('ficha:', pg.locator('.ficha header').inner_text().replace('\n',' ')[:80])
    pg.click('button:has-text("Editar")'); print('opciones:', pg.locator('.editor label:has-text("Categoría") select option').all_inner_texts(), pg.locator('.editor label:has-text("Categoría") select').input_value())
    pg.click('.editor >> text=Cancelar')
    pg.click('.tabs >> text=Hack'); pg.click('.cambios-n, .cifras button:first-child'); pg.wait_for_timeout(300)
    print('cambios:', [g.locator('header').inner_text().replace('\n',' ') for g in pg.locator('section.grupo').all()])
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    print('res:', pg.locator('.resultado h3').inner_text(), '| no aplicado:', pg.locator('.aviso-bloque').count())
    pg.click('summary:has-text("Qué se ha escrito")'); print([t for t in pg.locator('.resultado details li').all_inner_texts() if 'División' in t])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v46.gbc')
    print('ERR', errs); b.close()
