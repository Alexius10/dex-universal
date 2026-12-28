from playwright.sync_api import sync_playwright
exec(open('auditar.py').read().split('ROMS=')[0])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844}); errs=[]; logs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: logs.append(m.type+': '+m.text[:200]) if m.type in ('error','warning') else None); pg.add_init_script(INIT)
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', '/home/claude/roms/fr/pkrofu.gba'); pg.wait_for_selector('.teselas', timeout=180000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Pokémon"))'); pg.wait_for_timeout(800)
    print('url', pg.url)
    pg.locator('nav.tabs button').first.click(); pg.wait_for_timeout(1500)
    print('url2', pg.url, 'teselas', pg.locator('.teselas').count(), 'hack', pg.locator('.hack').count())
    pg.screenshot(path='/tmp/dbg2.png')
    print('ERR', errs); print('\n'.join(logs[:10]))
    b.close()
