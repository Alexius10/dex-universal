from playwright.sync_api import sync_playwright
import navhack
ROM='/mnt/user-data/uploads/5585_-_Pokemon_-_Black_Version_full_Español.nds'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,color_scheme='dark')
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#partida'); pg.wait_for_selector('.archivos')
    pg.set_input_files('.archivo:nth-child(1) input[type=file]', ROM); pg.click('text=Leer datos'); pg.wait_for_selector('.msg', timeout=60000)
    pg.click('.tabs >> text=Pokédex'); pg.wait_for_timeout(800)
    pg.screenshot(path='/tmp/s1.png')
    pg.locator('main button').filter(has_text='Charizard').first.click(); pg.wait_for_timeout(800)
    pg.screenshot(path='/tmp/s2.png')
    b.close()
