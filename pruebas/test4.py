from playwright.sync_api import sync_playwright
import json
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.goto('http://localhost:4173/#paquetes'); pg.wait_for_selector('text=Crear hack')
    pg.select_option('.editor select','cristal'); pg.fill('input[placeholder^="Por ejemplo"]','Hack v04'); pg.click('text=Crear y abrir'); pg.wait_for_selector('text=Hack en edición')
    # aprendizaje
    pg.click('.tabs >> text=Pokédex'); pg.fill('input[type=search]','cynda'); pg.click('.lista button'); pg.click('text=Editar movimientos')
    pg.click('text=Añadir fila'); filas=pg.locator('.filamov'); n=filas.count()
    filas.nth(n-1).locator('input').nth(0).fill('50'); filas.nth(n-1).locator('input').nth(1).fill('Llamarada')
    filas.nth(0).locator('.quitar').click()  # quita placaje
    pg.click('.editor >> text=Máquinas'); pg.fill('input[placeholder="Escribe un movimiento"]','terremoto'); pg.click('.filamov >> text=Añadir')
    pg.click('text=Guardar movimientos'); pg.wait_for_timeout(300)
    print('nivel', pg.inner_text('.movs tbody').replace('\n',' | ')[:300])
    # error nombre invalido
    pg.click('text=Editar movimientos'); pg.click('text=Añadir fila'); f=pg.locator('.filamov'); f.nth(f.count()-1).locator('input').nth(1).fill('Inventado'); pg.click('text=Guardar movimientos'); print('err', pg.inner_text('.editor .error')); pg.click('.editor >> text=Cancelar')
    # duplicar
    pg.click('text=Duplicar'); pg.wait_for_timeout(300); print('dup', pg.inner_text('.ficha header').replace('\n',' '), '| movs', pg.locator('.movs tbody tr').count())
    # nuevo pokemon
    pg.click('.tabs >> text=Pokédex'); pg.click('text=Nuevo Pokémon'); pg.fill('input[placeholder="Nombre del nuevo Pokémon"]','Fakemon'); pg.click('text=Crear Pokémon'); pg.wait_for_timeout(300)
    print('nuevo', pg.inner_text('.ficha header').replace('\n',' '))
    # nuevo movimiento y borrar otro
    pg.click('.tabs >> text=Datos'); pg.click('.seg-datos >> text=Movimientos'); pg.click('text=Nuevo movimiento'); pg.fill('input[placeholder="Nombre del nuevo movimiento"]','Golpe Fake'); pg.click('text=Crear movimiento'); pg.wait_for_timeout(300); print('mov nuevo', pg.inner_text('.ficha header').replace('\n',' '))
    pg.click('.volver'); pg.fill('input[type=search]','meteoros'); pg.click('.movs .enlace'); pg.click('.edbar >> text=Eliminar'); print('confirma', pg.inner_text('.confirma p'))
    pg.click('.confirma button.prim'); pg.wait_for_timeout(500); pg.fill('input[type=search]','meteoros'); print('tras borrar', pg.inner_text('.cuenta'))
    # borrar especie
    pg.click('.tabs >> text=Pokédex'); pg.fill('input[type=search]','quilava'); pg.click('.lista button'); pg.click('.edbar >> text=Eliminar'); print('confirma esp', pg.inner_text('.confirma p')); pg.click('.confirma button.prim'); pg.wait_for_timeout(300)
    pg.click('.tabs >> text=Paquetes'); print('paq', pg.inner_text('main section').split('Eliminados')[-1][:200].replace('\n',' | '))
    print('valid', pg.inner_text('main section:nth-of-type(2) p'))
    pg.click('text=Ver JSON'); j=json.loads(pg.input_value('.json')); print(json.dumps(j,ensure_ascii=False)[:1500])
    pg.click('main >> text=Restaurar >> nth=0'); pg.wait_for_timeout(300)
    pg.reload(); pg.wait_for_selector('text=Hack en edición'); j2=json.loads(pg.locator('text=Ver JSON').click() or pg.input_value('.json')); print('tras restaurar+recarga eliminar=', j2.get('eliminar'))
    b.close()
print('ERR',errs)
