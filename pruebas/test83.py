# v1.30: Hack rápido en Esmeralda (y el de test72 con otra ROM): aplicar, código, generar y releer
from playwright.sync_api import sync_playwright
import sys
ROM=sys.argv[1] if len(sys.argv)>1 else '/home/claude/roms/em/ind-pes.gba'
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
def cargar(pg, rom):
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.teselas', timeout=180000)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    cargar(pg, ROM)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))'); pg.wait_for_timeout(500)
    print('mejoras visibles:', pg.locator('legend:has-text("Mejoras del juego")').count())
    for t in ('Pokémon salvajes','Entrenadores','Iniciales y regalos'): pg.check(f'.hr-paso label:has-text("{t}") input >> nth=0')
    pg.fill('input[aria-label="Semilla del hack rápido"]', '1234')
    pg.click('button:has-text("Aplicar todo")'); pg.wait_for_selector('.hecho', timeout=180000)
    print('hecho:', pg.locator('.hecho li').all_inner_texts())
    cod=pg.locator('.hr-cod-final code').inner_text(); print('código:', cod); hecho1=pg.locator('.hecho li').all_inner_texts()
    pg.click('.hecho button:has-text("Generar la ROM")'); pg.wait_for_timeout(500)
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    print('no aplicado:', pg.locator('.aviso-bloque').all_inner_texts())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v130.gba')
    # el mismo código en otro hack da la misma receta
    ctx2=b.new_context(viewport={'width':390,'height':844}); pg2=ctx2.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e))); pg2.add_init_script(INIT)
    cargar(pg2, ROM)
    pg2.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))'); pg2.wait_for_timeout(400)
    pg2.click('summary:has-text("¿Tienes un código")'); pg2.fill('#hr-cod', cod); pg2.click('button:has-text("Usar código")'); pg2.wait_for_timeout(400)
    pg2.click('button:has-text("Aplicar todo")'); pg2.wait_for_selector('.hecho', timeout=180000)
    print('mismo código:', pg2.locator('.hr-cod-final code').inner_text() == cod, pg2.locator('.hecho li').all_inner_texts() == hecho1)
    print('ERR', errs); b.close()
