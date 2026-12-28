# v1.06: Rojo Fuego: habilidades al azar en Hack rápido (y código), objetos de los salvajes, IA/curas en el editor de equipo,
# botón de dobles, generar y releer
from playwright.sync_api import sync_playwright
import subprocess
ROM='/home/claude/roms/vh.gba'
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
def cargar(pg, rom):
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.teselas', timeout=180000)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    cargar(pg, ROM)
    # Aleatorio: casillas nuevas
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Aleatorio"))'); pg.wait_for_timeout(400)
    print('aleatorio hab/objs:', pg.locator('.azar label:has-text("Habilidades")').count(), pg.locator('.azar label:has-text("Objetos de los salvajes")').count())
    pg.click('button.volver:has-text("Secciones")')
    # Hack rápido con habilidades
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))'); pg.wait_for_timeout(500)
    print('sub oculta:', pg.locator('label:has-text("Respetar Superguarda")').count())
    pg.check('.hr-paso label:has-text("Habilidades") input')
    pg.check('label:has-text("Respetar Superguarda") input')
    pg.fill('input[aria-label="Semilla del hack rápido"]', '4321')
    pg.click('button:has-text("Aplicar todo")'); pg.wait_for_selector('.hecho', timeout=180000)
    hecho=pg.locator('.hecho li').all_inner_texts(); print('hecho:', hecho)
    cod=pg.locator('.hr-cod-final code').inner_text(); print('código:', cod)
    pg.click('button.volver:has-text("Secciones")')
    # Entrenadores: botón de dobles y editor de IA/curas de Brock
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Entrenadores"))'); pg.wait_for_timeout(500)
    print('botón dobles:', pg.locator('button:has-text("Hacer dobles")').count())
    pg.fill('input[aria-label="Buscar entrenador"]','Brock'); pg.wait_for_timeout(300)
    pg.locator('ul.ents li').first.locator('button.mini').click(); pg.wait_for_timeout(300)
    print('piensa marcado:', pg.locator('.combate-ent input[type=checkbox]').is_checked())
    print('curas:', [pg.locator('.curas input').nth(i).input_value() for i in range(4)])
    pg.locator('.curas input').nth(2).fill('Revivir'); pg.click('form.eq button:has-text("Guardar equipo")'); pg.wait_for_timeout(500)
    pg.click('button.volver:has-text("Secciones")')
    # Pokémon: objetos que lleva Butterfree
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Pokémon"))'); pg.wait_for_timeout(500)
    pg.fill('input[type=search] >> nth=0', 'Butterfree'); pg.wait_for_timeout(300)
    pg.locator('.lista button').first.click(); pg.wait_for_selector('.ficha')
    print('ficha lleva:', pg.locator('.ficha div:has(h3:text-is("Lleva en estado salvaje")) p').inner_text())
    pg.click('.edbar >> text=Editar'); pg.fill('input[aria-label^="Objeto que lleva"]','Baya Zreza')
    (pg.keyboard.press('Tab'),pg.wait_for_timeout(1200)); pg.wait_for_timeout(400)
    print('ficha tras editar:', pg.locator('.ficha div:has(h3:text-is("Lleva en estado salvaje")) p').inner_text())
    # Generar
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.teselas')
    pg.click('.teselas .tesela:has(b:text-is("Cambios"))'); pg.wait_for_timeout(600)
    txt=pg.inner_text('body'); print('cambios con curas/lleva:', 'Objetos en combate' in txt, 'Lleva en estado salvaje' in txt, 'habilidades' in txt)
    pg.click('button.volver:has-text("Secciones")')
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    print('no aplicado:', [x[:200] for x in pg.locator('.aviso-bloque').all_inner_texts()])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/vh106.gba')
    # el código vuelve a dar habilidades
    ctx2=b.new_context(viewport={'width':390,'height':844}); pg2=ctx2.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e))); pg2.add_init_script(INIT)
    cargar(pg2, ROM)
    pg2.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))'); pg2.wait_for_timeout(400)
    pg2.click('summary:has-text("¿Tienes un código")'); pg2.fill('#hr-cod', cod); pg2.click('button:has-text("Usar código")'); pg2.wait_for_timeout(400)
    print('casilla hab con código:', pg2.locator('.hr-paso label:has-text("Habilidades") input').is_checked(), pg2.locator('label:has-text("Respetar Superguarda") input').is_checked())
    print('ERR', errs); b.close()
print(subprocess.run(['node','/home/claude/pruebas/v106.mjs','/tmp/vh106.gba','/home/claude/roms/vh.gba'],capture_output=True,text=True).stdout)
