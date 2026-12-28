# v1.39: Rubí/Zafiro: «Pokémon de la otra versión» en la interfaz (los dos modos)
from playwright.sync_api import sync_playwright
import sys
ROM=sys.argv[1] if len(sys.argv)>1 else "/home/claude/roms/rs/rubi.gba"
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    for modo in ['dos','otra']:
        ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=180000)
        pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Pokémon salvajes"))'); pg.wait_for_timeout(500)
        s=pg.locator('summary:has-text("Pokémon de ")'); print('resumen:', s.inner_text()); s.click()
        print('opciones:', pg.locator('input[name=modoExc]').count())
        pg.check(f'input[name=modoExc][value={modo}]'); pg.click('button:has-text("Poner los de")'); pg.wait_for_timeout(1500)
        print(modo, pg.locator('details:has(summary:has-text("Pokémon de ")) p').all_inner_texts()[-1:] , pg.locator('text=/Hecho: \\d+ zonas/').all_inner_texts())
        ctx.close()
    print('ERR', errs); b.close()
