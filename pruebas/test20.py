from playwright.sync_api import sync_playwright
import navhack
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844})
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://localhost:4173/#pokedex'); pg.wait_for_timeout(2500)
    pg.locator('main button').filter(has_text='Bulbasaur').first.click(); pg.wait_for_timeout(500)
    print('ficha:', pg.locator('h1').first.inner_text())
    pg.go_back(); pg.wait_for_timeout(500)
    print('tras atrás, hay volver?', pg.locator('button.volver').count(), 'url', pg.url)
    pg.goto('http://localhost:4173/#juegos'); pg.wait_for_timeout(1500)
    print(pg.locator('h3').all_inner_texts()[:8])
    b.close()
print('ERR', errs)
