# v1.82: Pokédex sin formas repetidas y ficha siempre con imagen (formas sin dibujo propio en PokeAPI)
import os,json,glob
from playwright.sync_api import sync_playwright
mal=0; URL=os.environ.get('URL','http://localhost:4173'); A='/home/claude/dex-universal/app/public/paquetes/'
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
FALTA={'escarlata-purpura':['koraidon','miraidon','minior','pikachu-original-cap'],'rubiomega-zafiroalfa':['pikachu-belle','pikachu-libre','pikachu-cosplay'],'lets-go':['eevee-starter','pikachu-starter'],'sol-luna':['zygarde-10-power-construct','zygarde-10','raichu-alola']}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for J,ids in FALTA.items():
        pg=b.new_context(viewport={'width':1300,'height':800},service_workers='block').new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(URL+'/#pokedex'); pg.wait_for_timeout(1200); pg.evaluate("j=>localStorage.setItem('dex-paquete',j)",J); pg.goto(URL+'/?x#pokedex'); pg.wait_for_selector('ul.lista button'); pg.wait_for_timeout(1500)
        for vuelta in (1,2):
            for i in ids:
                pg.fill('input[type=search]',i); pg.wait_for_timeout(700); pg.locator('ul.lista button').first.click()
                r=False
                for _ in range(45):
                    pg.wait_for_timeout(200)
                    if pg.evaluate("(()=>{const x=document.querySelector('.sprite-cab img');return !!x&&x.complete&&x.naturalWidth>0})()"): r=True; break
                pg.wait_for_timeout(400); r=r and pg.evaluate("(()=>{const x=document.querySelector('.sprite-cab img');return !!x&&x.complete&&x.naturalWidth>0})()")
                ok(r,f'{J}: ficha de {i} con imagen (vuelta {vuelta})'); pg.keyboard.press('Escape')
        if J=='escarlata-purpura':
            for q,n in (('koraidon',1),('miraidon',1),('minior',8)): pg.fill('input[type=search]',q); pg.wait_for_timeout(500); t=pg.locator('ul.lista .nom').all_inner_texts(); ok(len(t)==n and len(set(t))==n,f'{q}: {t}')
        pg.screenshot(path=f'/tmp/t147_{J}.png'); ok(not errs,str(errs)); pg.context.close()
    b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
