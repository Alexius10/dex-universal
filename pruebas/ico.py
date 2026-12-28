from playwright.sync_api import sync_playwright
exec(open('test78.py').read().split('with sync_playwright')[0].replace('ROM=sys.argv[1]','ROM="/home/claude/roms/fr/pkrofu.gba"'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1100,'height':1400}); pg.add_init_script(INIT); cargar(pg, ROM)
    t=pg.locator('.tesela:has(b:text-is("MT y tutores"))').first; t.scroll_into_view_if_needed(); pg.screenshot(path='/tmp/ico1.png', clip={**t.bounding_box()})
    t=pg.locator('.tesela:has(b:text-is("Mejoras del juego"))').first; t.scroll_into_view_if_needed(); pg.screenshot(path='/tmp/ico2.png', clip={**t.bounding_box()})
    b.close()
