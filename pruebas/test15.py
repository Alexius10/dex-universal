from playwright.sync_api import sync_playwright
import navhack
ROM="/mnt/user-data/uploads/Pokemon_Edicion_Oro_HeartGold_ESP.nds"
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.goto('http://localhost:4173/'); pg.wait_for_selector('.hack')
    pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('text=Basado en', timeout=180000)
    pg.screenshot(path='/home/claude/pruebas/k0.png', full_page=True)
    pg.click('.tabs >> text=Pokédex'); pg.wait_for_selector('.lista li'); pg.screenshot(path='/home/claude/pruebas/k1.png')
    pg.fill('input[type=search]','Kyogre'); pg.wait_for_timeout(300); pg.locator('.lista li').first.click(); pg.wait_for_timeout(500)
    pg.screenshot(path='/home/claude/pruebas/k2.png', full_page=True)
    b.close()
print('ERR', errs)
