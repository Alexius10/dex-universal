# v1.45: qué ve el usuario cuando elige un archivo equivocado
import sys,os,time
from playwright.sync_api import sync_playwright
D='/tmp/malos/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for f in sorted(os.listdir(D)):
        ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input')
        t=time.time(); pg.set_input_files('.hack input[type=file]',D+f)
        r='TIEMPO'
        for _ in range(240):
            pg.wait_for_timeout(250)
            e=pg.locator('.error,.aviso.mal,[role=alert]'); 
            if e.count() and e.first.is_visible(): r='ERROR: '+e.first.inner_text(); break
            if pg.locator('.teselas,.bienv').count(): r='ABIERTO'; break
        print(f'{f:16} {time.time()-t:4.1f}s {r} {errs}',flush=True); ctx.close()
    b.close()
