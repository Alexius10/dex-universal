# Abrir cada apartado y cada editor sin tocar nada (y enfocar/desenfocar los campos) no puede crear cambios
import sys, os
from playwright.sync_api import sync_playwright
R='/home/claude/roms/'; ROMS={'am':R+'am/'+os.listdir(R+'am')[0],'cr':R+'cr/Pokemon - Edicion Cristal (Spain).gbc','or':R+'gs/oro.gbc','fr':R+'fr/pkrofu.gba','em':R+'em/ind-pes.gba','ru':R+'rs/rubi.gba','pt':R+'pt/platino_nointro.nds','di':R+'dp/diamante.nds','pe':R+'dp/perla.nds','hg':'/home/claude/roms/ds/hgss.nds','bw':'/home/claude/roms/ds/bw.nds','b2':'/home/claude/roms/ds/b2w2.nds'}
INIT="new MutationObserver(()=>{const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
mal=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for j in sys.argv[1].split(','):
        if not os.path.exists(ROMS[j]): print('sin ROM',j); continue
        pg=b.new_context(viewport={'width':1100,'height':900}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script(INIT)
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',ROMS[j]); pg.wait_for_selector('.teselas',timeout=120000); pg.wait_for_timeout(500)
        n=lambda: pg.evaluate("()=>{const m=document.body.innerText.match(/(\\d+)\\s*cambios?\\b/); return m?+m[1]:-1}")
        ini=n(); ts=pg.locator('.teselas:not(.seguir) .tesela b').all_text_contents(); visto=[]
        for t in ts:
            pg.click(f'.teselas:not(.seguir) .tesela:has(b:text-is("{t}"))'); pg.wait_for_timeout(500)
            for k in range(3): # abrir editores: «Equipo», «Editar» o la fila; y pasar por sus campos
                e=pg.locator('.hack button:text-is("Equipo"), .hack button:text-is("Editar"), .hack .lista button, .hack .movs button, .hack .zona summary, .hack .cab-zona button')
                if e.count()>k*3 and e.nth(k*3).is_visible():
                    try: e.nth(k*3).click(timeout=1500)
                    except Exception: pass
                    pg.wait_for_timeout(250)
                pg.evaluate("()=>{for(const i of [...document.querySelectorAll('.hack input:not([type=file]):not([type=checkbox]):not([type=radio]), .hack select')].slice(0,60)){i.focus();i.dispatchEvent(new Event('change',{bubbles:true}));i.blur();}}"); pg.wait_for_timeout(200)
                if not pg.locator('button.volver:has-text("Secciones")').count(): break
            pg.wait_for_timeout(1500)
            v=pg.locator('button.volver:has-text("Secciones")')
            if v.count(): v.first.click()
            else: pg.goto('http://localhost:4173/#hack')
            try: pg.wait_for_selector('.teselas',timeout=5000)
            except Exception:
                v=pg.locator('button.volver'); (v.first.click() if v.count() else pg.evaluate("history.back()")); pg.wait_for_timeout(600)
                if pg.locator('button.volver:has-text("Secciones")').count(): pg.click('button.volver:has-text("Secciones")')
                pg.wait_for_selector('.teselas',timeout=8000)
            pg.wait_for_timeout(300); c=n(); visto.append(t)
            if c not in (0,): mal+=1; print('FALLO',j,t,'deja',c,'cambios'); pg.screenshot(path=f'/tmp/solo_{j}.png'); break
        print('·',j,'inicio',ini,'apartados',len(visto),'errores',errs[:2]); mal+=len(errs); pg.close()
    b.close()
print('FALLOS',mal); sys.exit(1 if mal else 0)
