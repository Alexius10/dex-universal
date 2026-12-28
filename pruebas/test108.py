# v1.56: Platino en la app: combates fijos, errantes con su nivel, intercambios y salvajes con condiciones; generar y releer
from playwright.sync_api import sync_playwright
mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    def nueva(rom,sec):
        pg=b.new_context(viewport={'width':390,'height':1300},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.teselas', timeout=90000); pg.wait_for_timeout(500); ir(pg,sec); return pg
    def ir(pg,sec): pg.click(f'.teselas:not(.seguir) .tesela:has(b:text-is("{sec}"))'); pg.wait_for_timeout(900)
    volver=lambda pg:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_selector('.teselas'))
    def pon(pg,et,v): x=pg.locator(f'[aria-label="{et}"]'); x.fill(v); x.press('Tab'); pg.wait_for_timeout(1200)
    E='Combates fijos e intercambios'
    pg=nueva('/home/claude/roms/pt/platino_nointro.nds',E); ok(pg.locator('.hack h3').all_inner_texts()[:4]==['Combates fijos','Eventos','Errantes','Intercambios con personajes'],str(pg.locator('.hack h3').all_inner_texts()))
    ok(pg.locator('ul.reg > li').count()==26,'26 fichas'); M='Mundo Distorsión'; Mo='Aparece en la Caverna Veraz y huye'; Cr='Aparece en la Isla Plenilunio y huye'
    pon(pg,f'Pokémon de {M}','Snorlax'); pon(pg,f'Pokémon de {Mo}','Bidoof'); n=pg.locator(f'input[aria-label="Nivel de {Mo}"]'); n.fill('33'); n.press('Tab'); pg.wait_for_timeout(1200)
    ok(pg.locator(f'input[aria-label="Nivel de {Cr}"]').input_value()=='50','cada errante, su nivel')
    pon(pg,f'Pokémon de {Cr}','Bidoof'); ok('ya hay otro errante' in ' '.join(pg.locator('p.error').all_inner_texts()),'errante repetido avisa'); pg.locator('p.error').first.scroll_into_view_if_needed(); pg.screenshot(path='/tmp/t108a.png'); pon(pg,f'Pokémon de {Cr}','Cresselia'); ok(pg.locator('p.error').count()==0,'arreglado')
    pon(pg,'Pokémon que piden en Amanda, en Ciudad Pirita','Starly'); pg.locator('h3:has-text("Intercambios")').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/t108b.png')
    volver(pg); ir(pg,'Pokémon salvajes')
    def zona(pg,t): pg.locator('.hack input[type=search], .hack input[placeholder*="uscar"]').first.fill(t); pg.wait_for_timeout(700); pg.locator(f'ul.ents li:has(b:text-is("{t}")) button.mini').first.click(); pg.wait_for_timeout(700)
    zona(pg,'Árboles de miel'); pg.screenshot(path='/tmp/t108c.png'); pg.locator('[aria-label="Pokémon de la ranura 1"]').first.fill('Lucario'); pg.locator('[aria-label="Pokémon de la ranura 1"]').first.press('Tab'); pg.wait_for_timeout(1300); ok(pg.locator('.zona .p').first.inner_text()=='40 %',pg.locator('.zona .p').first.inner_text()); pg.locator('.zona button.prim').click()
    zona(pg,'Ruta 206'); o=pg.locator('.zona select option').all_inner_texts(); print(o); ok(any('Enjambre' in x for x in o),'enjambre en la Ruta 206'); pg.locator('.zona select').select_option(label=next(x for x in o if 'Enjambre' in x)); pg.wait_for_timeout(400); pg.screenshot(path='/tmp/t108d.png')
    volver(pg); pg.click('.gen-inicio'); pg.wait_for_timeout(600); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('a:has-text("Descargar ROM")',timeout=90000)
    with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
    d.value.save_as('/tmp/t108.nds'); pg.close(); pg=nueva('/tmp/t108.nds',E); v=[pg.locator(f'[aria-label="{x}"]').input_value() for x in (f'Pokémon de {M}',f'Pokémon de {Mo}','Pokémon que piden en Amanda, en Ciudad Pirita')]+[pg.locator(f'input[aria-label="Nivel de {Mo}"]').input_value()]; ok(v==['Snorlax','Bidoof','Starly','33'],str(v))
    volver(pg); ir(pg,'Pokémon salvajes'); zona(pg,'Árboles de miel'); ok(pg.locator('[aria-label="Pokémon de la ranura 1"]').first.input_value()=='Lucario','miel'); ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(mal)
