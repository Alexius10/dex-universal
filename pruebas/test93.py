# v1.37: Rubí/Zafiro: Hack rápido completo, código, generar, y el mismo código en otro navegador da la misma ROM
from playwright.sync_api import sync_playwright
import sys, hashlib
ROM=sys.argv[1] if len(sys.argv)>1 else "/home/claude/roms/rs/rubi.gba"
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
def cargar(pg, rom):
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.teselas', timeout=180000)
def generar(pg, out):
    pg.click('.hecho button:has-text("Generar la ROM")'); pg.wait_for_timeout(500)
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    na=pg.locator('.aviso-bloque').all_inner_texts()
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as(out); return na
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    errs=[]
    def nueva():
        ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT); return pg
    pg=nueva(); cargar(pg, ROM)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))'); pg.wait_for_timeout(500)
    fm=pg.locator('fieldset:has(legend:has-text("Mejoras del juego"))'); print('mejoras:', fm.count())
    for c in fm.locator('input[type=checkbox]').all(): c.check()  # v1.38: todas las mejoras
    for t in ['Pokémon salvajes', 'Entrenadores', 'Iniciales y regalos', 'Movimientos que aprenden', 'Habilidades']:
        l=pg.locator(f'.hr-paso label.chk:has-text("{t}") input[type=checkbox]').first
        if l.count(): l.check()
    pg.click('.perfiles button:has-text("Muy difícil")')
    pg.fill('input[aria-label="Semilla del hack rápido"]', '4321')
    pg.click('button:has-text("Aplicar todo")'); pg.wait_for_selector('.hecho', timeout=180000)
    print('hecho:', pg.locator('.hecho li').all_inner_texts()[:8])
    cod=pg.locator('.hr-cod-final code').inner_text(); print('código:', cod)
    na=generar(pg, '/tmp/v137a.gba'); print('no aplicado:', na)
    pg.click('button.volver:has-text("Secciones")') if pg.locator('button.volver:has-text("Secciones")').count() else None
    pg3=nueva(); cargar(pg3, ROM)
    pg3.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))'); pg3.wait_for_timeout(400)
    pg3.click('summary:has-text("¿Tienes un código")'); pg3.fill('#hr-cod', cod); pg3.click('button:has-text("Usar código")'); pg3.wait_for_timeout(400)
    pg3.click('button:has-text("Aplicar todo")'); pg3.wait_for_selector('.hecho', timeout=180000)
    generar(pg3, '/tmp/v137b.gba')
    h=lambda f: hashlib.sha1(open(f,'rb').read()).hexdigest()
    import subprocess; print(subprocess.run(['node','/home/claude/pruebas/leermej.mjs','/tmp/v137a.gba'],capture_output=True,text=True).stdout.strip())
    print('misma ROM con el código:', h('/tmp/v137a.gba')==h('/tmp/v137b.gba'))
    print('ERR', errs); b.close()
