from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844})
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=180000)
    pg.click('.tesela:has(b:text-is("Hack rápido"))'); pg.wait_for_timeout(500)
    pg.evaluate("() => window.scrollTo(0, document.body.scrollHeight)"); pg.wait_for_timeout(400)
    pg.screenshot(path='/tmp/fondo.png')
    print(pg.evaluate("() => { const bt=[...document.querySelectorAll('button')].find(b => b.textContent.includes('Aplicar todo')).getBoundingClientRect(); const nav=document.querySelector('nav, .nav-movil, .abajo'); return [bt.top, bt.bottom, innerHeight, nav && nav.getBoundingClientRect().top] }"))
    b.close()
