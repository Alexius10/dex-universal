from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1366,'height':900})
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    pg.click('.tesela:has(b:text-is("Hack rápido"))'); pg.wait_for_timeout(400)
    print(pg.evaluate("() => { const f = document.querySelector('.hr-paso'); const par = f.parentElement; const cs = getComputedStyle(par); const fs = getComputedStyle(f); return [par.className, par.getBoundingClientRect().width, fs.display, fs.float, fs.width, fs.position, fs.cssFloat, fs.maxWidth, fs.inlineSize, fs.gridTemplateColumns] }"))
    pg.screenshot(path='/tmp/rap_pc.png')
    b.close()
