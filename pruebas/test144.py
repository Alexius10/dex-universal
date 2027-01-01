# v1.80: en la app: aleatorio con objetos del suelo y habilidades, Hack rápido, enlaces, y formas de la Pokédex con su dibujo y su nombre
import os,sys
from playwright.sync_api import sync_playwright
mal=0; URL=os.environ.get('URL','http://localhost:4173'); ROM='/home/claude/roms/pt/platino_nointro.nds'
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    pg=b.new_context(viewport={'width':360,'height':1300}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); ped=[]; pg.on('request',lambda r:ped.append(r.url) if 'PokeAPI' in r.url else None)
    pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',ROM); pg.wait_for_selector('text=Crear con detalle',timeout=90000); pg.click('text=Crear con detalle'); pg.wait_for_selector('.tesela',timeout=20000); pg.wait_for_timeout(800)
    ir=lambda s:(pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent.startsWith(t)).click()",s),pg.wait_for_timeout(900)); volver=lambda:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700)); txt=lambda:pg.locator('section.hack').inner_text(); cabe=lambda n:ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),n+' cabe a 360 px')
    ir('Objetos'); ok('tiendas al azar' in txt(),'enlace en Objetos'); pg.click('button.enlace:has-text("Aleatorio")'); pg.wait_for_timeout(800); ok(pg.locator('.azar .opc').count()==1,'lleva a Aleatorio')
    M=lambda t:pg.locator(f'.azar .opc > label.chk:has-text("{t}") input').first
    for t in ('Pokémon salvajes','Entrenadores','Iniciales y regalos','Combates fijos'): M(t).uncheck()
    M('Objetos del suelo').check(); M('Habilidades').check(); pg.wait_for_timeout(300); ok(pg.locator('label:has-text("Cambia al evolucionar") input').is_checked(),'de serie, cambian al evolucionar'); pg.locator('label:has-text("Para bien y para mal") input').check(); cabe('aleatorio'); pg.locator('.azar').screenshot(path='/tmp/t144a.png')
    pg.click('button:has-text("Hacer aleatorio")'); pg.wait_for_timeout(2500); volver(); ir('Cambios'); s=txt(); print([l for l in s.split('\n') if 'suelo' in l][:3]); ok('objetos del suelo (cualquiera)' in s and 'cambian al evolucionar' in s,'en Cambios'); volver()
    # Repelente infinito con el suelo al azar: los Repelentes originales, a Superrepelente, sin tapar lo demás
    ir('Mejoras del juego'); pg.locator('label.op:has(b:text-is("Repelente infinito")) > input').check(); pg.wait_for_timeout(1200); print(pg.locator('p.ok').all_inner_texts()); volver()
    ir('Objetos'); pg.fill('input[aria-label="Buscar objeto del suelo"]','repel'); pg.wait_for_timeout(500); v=[x for x in pg.locator('.filas li').all_inner_texts()]; print(len(v),v[:2]); ok(len(v)>=2 and pg.evaluate("![...document.querySelectorAll('.filas li')].some(l=>(l.querySelector('input,select')?.value??'')==='Repelente')"),'ningún Repelente en el suelo'); volver()
    ir('Aleatorio'); ok(M('Objetos del suelo').is_checked() and pg.locator('label:has-text("Para bien y para mal") input').is_checked(),'se recuerda'); M('Habilidades').uncheck(); pg.locator('button:has-text("aleatorio")').filter(has_text='Actualizar').click(); pg.wait_for_timeout(2000); ok(pg.locator('[role=dialog]:visible, dialog[open]').count()==0,'actualizar no pregunta por los Repelentes'); volver()
    pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=120000); s=pg.locator('.verif').first.inner_text(); ok('cambios están' in s,s)
    pg=b.new_context(viewport={'width':360,'height':1300}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); ped=[]; pg.on('request',lambda r:ped.append(r.url) if 'PokeAPI' in r.url else None)
    pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',ROM); pg.wait_for_selector('text=Crear con detalle',timeout=90000); pg.click('text=Crear con detalle'); pg.wait_for_selector('.tesela',timeout=20000); pg.wait_for_timeout(800); ir('Hack rápido')
    for t in ('Habilidades','Objetos del suelo'): pg.locator(f'label.chk:has-text("{t}") input').first.check()
    cabe('Hack rápido'); pg.locator('button:has-text("Aplicar todo")').click(); pg.wait_for_timeout(6000); s=txt(); cod=[w for w in s.replace('\n',' ').split() if w.startswith('FR1-')]; inp=pg.locator('input[value^="FR1-"], code:has-text("FR1-")'); print(cod,inp.count()); ok('objetos del suelo' in s,'Hack rápido aplicado'); volver(); ir('Cambios'); s=txt(); k=[l for l in s.split('\n') if 'objetos del suelo' in l.lower()]; print(k); ok(any('objetos del suelo' in l and '·' in l for l in k),'el suelo sale en la receta')
    # Pokédex
    pg=b.new_context(viewport={'width':360,'height':900}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.goto(URL+'/#pokedex'); pg.wait_for_timeout(1500); pg.evaluate("localStorage.setItem('dex-paquete','escarlata-purpura')"); pg.goto(URL+'/?x#pokedex'); pg.wait_for_timeout(2500)
    q=pg.locator('input[type=search]').first; img=lambda n:pg.evaluate("n=>{const l=[...document.querySelectorAll('li,button,a')].filter(x=>x.innerText&&x.innerText.includes(n)&&x.querySelector('img')).at(-1);return l?.querySelector('img')?.src??null}",n)
    for t,n in (('Sandshrew','Sandshrew (Alola)'),('Arcanine','Arcanine (Hisui)'),('Tauros','Tauros (Paldea Ardiente)')):
        q.fill(t); pg.wait_for_timeout(3500); s=pg.locator('body').inner_text(); a,c=img(t),img(n); ok(n in s and 'Form)' not in s,n); ok(bool(c) and c!=pg.evaluate("t=>[...document.querySelectorAll('li,button,a')].find(x=>x.innerText&&x.innerText.includes(t)&&!x.innerText.includes('(')&&x.querySelector('img'))?.querySelector('img').src",t),n+': dibujo propio'); pg.screenshot(path=f'/tmp/t144_{t}.png')
    ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'cabe a 360 px'); ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
