# Auditoría v1.29: teselas de cada juego, abrir cada sección, buscar iconos vacíos, errores y capturas
import sys, json
from playwright.sync_api import sync_playwright
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true});"
ROMS={k:v for k,v in {'fr':'/home/claude/roms/fr/pkrofu.gba','vh':'/home/claude/roms/vh.gba','cr':'/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc','em':'/home/claude/roms/em/ind-pes.gba','ru':'/home/claude/roms/rs/rubi.gba','za':'/home/claude/roms/rs/zafiro.gba'}.items() if k in sys.argv[1:]}
VACIOS="() => [...document.querySelectorAll('svg')].filter(s => s.closest('.t-ico,.b-op-ico,.c-ico,h2,button') && !s.innerHTML.trim()).map(s => (s.closest('.tesela,button,h2')?.innerText||'').split('\\n')[0]).slice(0,10)"
res={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for j,rom in ROMS.items():
        ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.teselas', timeout=180000)
        teselas=pg.locator('.teselas:not(.seguir) .tesela b').all_inner_texts()
        vac={'inicio': pg.evaluate(VACIOS)}
        for t in teselas:
            print("abro", j, t, flush=True)
            pg.click(f'.teselas:not(.seguir) .tesela:has(b:text-is("{t}"))'); pg.wait_for_timeout(700)
            v=pg.evaluate(VACIOS)
            if v: vac[t]=v
            pg.screenshot(path=f'/tmp/aud_{j}_{t.replace("/","-").replace(" ","_")}.png', full_page=False)
            vb=pg.locator('button.volver:has-text("Secciones")')
            if vb.count(): vb.first.click()
            else: pg.locator('nav.tabs button').first.click()
            try: pg.wait_for_selector('.teselas', timeout=8000)
            except Exception:
                vac.setdefault('SIN_VOLVER',[]).append(t)
                pg.locator('nav.tabs button').first.click(); pg.wait_for_timeout(1000)
                if not pg.locator('.teselas').count(): pg.click('button.volver:has-text("Secciones")')
                pg.wait_for_selector('.teselas', timeout=20000)
        res[j]={'teselas':teselas,'vacios':vac,'errores':errs}
        ctx.close()
    b.close()
print(json.dumps(res, ensure_ascii=False, indent=1))
