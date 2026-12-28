from playwright.sync_api import sync_playwright
import navhack
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://localhost:4173/'); pg.wait_for_selector('.lista li')
    pg.select_option('.juego','cristal'); pg.wait_for_timeout(800)
    pg.click('.tabs >> text=Datos'); pg.click('.seg-datos >> text=Movimientos'); pg.fill('input[type=search]','lanzallamas'); pg.click('.movs .enlace'); pg.wait_for_selector('.cifras')
    print(pg.inner_text('.desc'),'||',pg.inner_text('.nota')); pg.screenshot(path='d1.png')
    pg.click('.volver'); pg.fill('input[type=search]','mordisco'); pg.click('.movs .enlace'); print(pg.inner_text('.nota'))
    pg.select_option('.juego','esmeralda'); pg.wait_for_timeout(800); pg.click('.tabs >> text=Pokédex'); pg.fill('input[type=search]','gardevoir'); pg.click('.lista button'); print(pg.inner_text('.datos'))
    # hack: editar descripcion
    pg.click('.tabs >> text=Paquetes'); pg.select_option('.editor select','cristal'); pg.fill('input[placeholder^="Por ejemplo"]','Prueba Desc'); pg.click('text=Crear y abrir'); pg.wait_for_selector('text=Hack en edición')
    pg.click('.tabs >> text=Datos'); pg.click('.seg-datos >> text=Movimientos'); pg.fill('input[type=search]','lanzallamas'); pg.click('.movs .enlace'); pg.click('text=Editar'); pg.fill('.editor textarea','Llamarada que puede quemar. Potencia 95.'); pg.click('text=Guardar'); pg.wait_for_timeout(300)
    print('hack', pg.inner_text('.desc'), pg.locator('.nota').count())
    b.close()
print('ERR',errs)
