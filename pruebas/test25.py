from playwright.sync_api import sync_playwright
import navhack
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844})
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    for juego in ['Cristal','Negro y Blanco','Platino','Escarlata']:
        pg.goto('http://localhost:4173/#juegos'); pg.wait_for_timeout(1200)
        pg.evaluate("document.querySelector('details.consulta').open=true"); pg.locator('.chips-juego button', has_text=juego).first.click(); pg.wait_for_timeout(1500)
        pg.click('.tabs >> text=Pokédex'); pg.wait_for_timeout(3500)
        ok=pg.evaluate("[...document.querySelectorAll('.lista img')].filter(i=>i.complete&&i.naturalWidth>0).map(i=>i.src.split('/sprites/pokemon/')[1]).slice(0,3)")
        print(juego, 'cargadas:', pg.evaluate("[...document.querySelectorAll('.lista img')].filter(i=>i.complete&&i.naturalWidth>0).length"), ok)
        pg.screenshot(path=f'/tmp/w-{juego[:4]}.png')
        pg.locator('main button').filter(has_text='Charizard').first.click(); pg.wait_for_timeout(2500)
        print('  ficha:', pg.evaluate("(()=>{const i=document.querySelector('.sprite-cab img');return i?i.src.split('/sprites/pokemon/')[1]+' '+i.naturalWidth:null})()"))
        pg.screenshot(path=f'/tmp/wf-{juego[:4]}.png')
    b.close()
print('ERR', errs)
