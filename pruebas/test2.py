from playwright.sync_api import sync_playwright
import navhack
import json
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2); ctx.grant_permissions(['clipboard-read','clipboard-write'])
    pg=ctx.new_page()
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.goto('http://localhost:4173/#paquetes'); pg.wait_for_selector('text=Crear hack')
    pg.select_option('.editor select','cristal'); pg.fill('input[placeholder^="Por ejemplo"]','Cristal Difícil'); pg.click('text=Crear y abrir'); pg.wait_for_selector('text=Hack en edición')
    print(pg.inner_text('main section h2'), '|', pg.inner_text('.barra'))
    pg.click('.tabs >> text=Pokédex'); pg.fill('input[type=search]','cynda'); pg.click('.lista button'); pg.click('text=Editar')
    sel=pg.locator('.editor select'); sel.nth(1).select_option('ground')
    pg.locator('.stats-ed input').nth(5).fill('80'); pg.click('text=Guardar'); pg.wait_for_timeout(300)
    print('ficha', pg.inner_text('.ficha header').replace('\n',' '), pg.inner_text('.stats').split('\n')[-3:])
    pg.screenshot(path='e1.png',full_page=True)
    # error de validacion
    pg.click('text=Editar'); pg.locator('.stats-ed input').nth(0).fill('300'); pg.click('text=Guardar'); print('valid', pg.inner_text('.editor .error')); pg.click('text=Cancelar')
    pg.click('text=Ascuas'); pg.click('text=Editar'); pg.locator('.stats-ed input').nth(0).fill('50'); pg.click('text=Guardar'); pg.wait_for_timeout(300); print('ascuas', pg.inner_text('.cifras').replace('\n',' '))
    pg.click('.tabs >> text=Datos'); pg.click('.seg-datos >> text=Tipos'); cell=pg.locator('.matriz tbody tr').nth(9).locator('td').nth(8); print('celda fuego->acero antes', cell.inner_text()); cell.click(); pg.wait_for_timeout(300); print('despues', pg.locator('.matriz tbody tr').nth(9).locator('td').nth(8).inner_text())
    pg.click('.tabs >> text=Paquetes'); print(pg.inner_text('main section p'))
    pg.click('text=Ver JSON'); j=json.loads(pg.input_value('.json')); print(json.dumps(j,ensure_ascii=False))
    pg.click('text=Copiar JSON'); print(pg.inner_text('.msg'))
    pg.reload(); pg.wait_for_selector('text=Hack en edición'); print('recarga', pg.inner_text('main section p'))
    pg.click('.tabs >> text=Pokédex'); pg.check('text=Solo modificados'); print('mod', pg.inner_text('.lista'))
    pg.click('.lista button'); pg.click('text=Restaurar original'); pg.wait_for_timeout(300); print('restaurado', pg.inner_text('.ficha header').replace('\n',' '))
    pg.screenshot(path='e2.png')
    b.close()
print('ERRORES',errs)
