import sys
from playwright.sync_api import sync_playwright
pref=sys.argv[1]; esquema=sys.argv[2] if len(sys.argv)>2 else 'light'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,color_scheme=esquema)
    for h in ['hack','pokedex','movimientos','tipos','partida','juegos']:
        pg.goto(f'http://localhost:4173/#{h}'); pg.wait_for_timeout(1800)
        pg.screenshot(path=f'/tmp/{pref}-{h}.png')
    pg.goto('http://localhost:4173/#pokedex'); pg.wait_for_timeout(1500)
    pg.locator('main button').filter(has_text='Charizard').first.click(); pg.wait_for_timeout(600)
    pg.screenshot(path=f'/tmp/{pref}-ficha.png', full_page=False)
    b.close()
