# v1.40: Torre Batalla de Rubí/Zafiro en la UI: editar uno, bloqueo de un cambio que colgaría el juego, aleatorio, generar
from playwright.sync_api import sync_playwright
import sys
ROM=sys.argv[1] if len(sys.argv)>1 else "/home/claude/roms/rs/rubi.gba"
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
def cargar(pg, rom):
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.teselas', timeout=180000)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    cargar(pg, ROM)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Torre Batalla"))'); pg.wait_for_timeout(500)
    print('cuenta:', pg.locator('.cuenta').inner_text())
    pg.screenshot(path='/tmp/tor1.png')
    pg.locator('.fila-btn').first.click(); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/tor2.png', full_page=False)
    pg.fill('.form input[aria-label^="Pokémon de"]', 'Mewtwo') if pg.locator('.form input[aria-label^="Pokémon de"]').count() else None
    pg.fill('input[aria-label="Movimiento 1"]', 'Psíquico'); pg.fill('input[aria-label="Movimiento 2"]', 'Rayo Hielo')
    pg.fill('.form .obje input', 'Restos')
    pg.click('.form button.guardar'); pg.wait_for_timeout(500)
    print('msg:', pg.locator('.ok').all_inner_texts(), pg.locator('.error').all_inner_texts())
    print('fila:', pg.locator('.fila-btn').first.inner_text())
    pg.select_option('.filtros select', 't100'); pg.wait_for_timeout(300); print('nivel 100:', pg.locator('.cuenta').inner_text(), pg.locator('.fila-btn').all_inner_texts()[:1])
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(500)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Aleatorio"))'); pg.wait_for_timeout(500)
    for t in ['Pokémon salvajes','Entrenadores','Iniciales y regalos','Combates fijos e intercambios']:
        l=pg.locator(f'label.chk:has(span:text-is("{t}")) input, label.chk:has-text("{t}") input[type=checkbox]').first
        if l.count() and l.is_checked(): l.uncheck()
    pg.check('label.chk:has-text("Torre Batalla") input[type=checkbox]')
    pg.screenshot(path='/tmp/tor3.png', full_page=True)
    pg.click('button:has-text("Hacer aleatorio")'); pg.wait_for_timeout(3000)
    print('ale:', pg.locator('.ok, .msg').all_inner_texts()[:2], pg.locator('.error').all_inner_texts())
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Torre Batalla"))'); pg.wait_for_timeout(500)
    print('tras aleatorio:', pg.locator('.cuenta').inner_text(), pg.locator('.fila-btn').all_inner_texts()[:2])
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.gen-btn, .gen-inicio'); pg.wait_for_timeout(500); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    print('no aplicado:', pg.locator('.aviso-bloque').all_inner_texts())
    print('cambios:', [t for t in pg.locator('.resultado li').all_inner_texts() if 'Torre' in t])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v140.gba')
    print('ERR', errs); b.close()
