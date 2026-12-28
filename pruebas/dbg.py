from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844})
    pg.goto('http://localhost:4173/#juegos'); pg.wait_for_timeout(1200)
    pg.locator('.chips-juego button', has_text='Cristal').first.click(); pg.wait_for_timeout(1200)
    pg.click('.tabs >> text=Pokédex'); pg.wait_for_timeout(1500)
    pg.locator('main button').filter(has_text='Typhlosion').first.click(); pg.wait_for_timeout(2500)
    print(pg.evaluate("""(()=>{const p=document.querySelector('.plataforma'); if(!p) return 'no hay'; const r=p.getBoundingClientRect(); const cs=getComputedStyle(p); return [r.x,r.y,r.width,r.height,cs.display,cs.zIndex,cs.backgroundImage.slice(0,80)]})()"""))
    print(pg.evaluate("getComputedStyle(document.querySelector('.sprite-cab')).zIndex + ' ' + getComputedStyle(document.querySelector('.sprite-cab')).position"))
    b.close()
