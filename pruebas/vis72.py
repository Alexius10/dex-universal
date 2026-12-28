import sys
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
modo=sys.argv[1] if len(sys.argv)>1 else 'claro'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    vp={'width':390,'height':844} if modo!='pc' else {'width':1280,'height':900}
    pg=b.new_page(viewport=vp, color_scheme='dark' if modo!='claro' else 'light'); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.bienv', timeout=120000)
    pg.screenshot(path=f'v72_bienv_{modo}.png')
    pg.click('.b-op:not(.oscura)'); pg.wait_for_selector('.inicio')
    pg.screenshot(path=f'v72_ini0_{modo}.png')
    pg.click('.cifras button:has-text("dificultad")'); pg.wait_for_timeout(400)
    pg.click('button:has-text("Difícil")'); pg.wait_for_timeout(300)
    pg.click('button:has-text("Aplicar")'); pg.wait_for_timeout(2500)
    pg.click('.volver'); pg.wait_for_timeout(300)
    pg.click('.cifras button:has-text("mejora")'); pg.wait_for_timeout(300)
    for t in ['Límite de nivel','Correr con B']:
        pg.click(f'label:has-text("{t}") input'); pg.wait_for_timeout(500)
    pg.click('.volver'); pg.wait_for_timeout(500)
    pg.screenshot(path=f'v72_ini_{modo}.png', full_page=True)
    pg.click('.gen-inicio'); pg.wait_for_timeout(600)
    pg.screenshot(path=f'v72_gen_{modo}.png', full_page=True)
    pg.click('button.gen-grande'); pg.wait_for_timeout(150); pg.screenshot(path=f'v72_prog_{modo}.png')
    pg.wait_for_selector('.resultado', timeout=120000)
    print('ultima:', pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('fragua-ultima'))"), errs)
    b.close()
