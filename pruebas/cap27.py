import sys
from playwright.sync_api import sync_playwright
ROM='/mnt/user-data/uploads/5585_-_Pokemon_-_Black_Version_full_Español.nds'; SAV='/mnt/user-data/uploads/0648052b-5585_-_Pokemon_-_Black_Version_full_Espa_ol.sav'
esq=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844},color_scheme=esq)
    pg.on('dialog', lambda d: d.accept())
    pg.goto('http://localhost:4173/#juegos'); pg.wait_for_timeout(1200)
    pg.locator('.chips-juego button', has_text='Cristal').first.click(); pg.wait_for_timeout(1200)
    pg.screenshot(path=f'/tmp/g1-{esq}.png')
    pg.click('.tabs >> text=Pokédex'); pg.wait_for_timeout(2500)
    pg.locator('.lista button').nth(3).hover(); pg.wait_for_timeout(300)
    pg.screenshot(path=f'/tmp/g2-{esq}.png')
    pg.locator('main button').filter(has_text='Typhlosion').first.click(); pg.wait_for_timeout(2500)
    pg.screenshot(path=f'/tmp/g3-{esq}.png')
    pg.goto('http://localhost:4173/#partida'); pg.wait_for_selector('.archivos')
    pg.set_input_files('.archivo:nth-child(1) input[type=file]', ROM); pg.fill('input[aria-label="Nombre del hack"]','Blaze Black'); pg.click('text=Leer datos'); pg.wait_for_selector('.msg', timeout=60000)
    pg.set_input_files('.archivo:nth-child(2) input[type=file]', SAV); pg.wait_for_selector('.pkcard'); pg.wait_for_timeout(800)
    pg.locator('.tarjeta-ent').scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/g4-{esq}.png')
    pg.locator('.pkcard').first.click(); pg.wait_for_timeout(1200); pg.screenshot(path=f'/tmp/g5-{esq}.png')
    b.close()
