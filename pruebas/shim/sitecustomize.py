# v1.47: adapta las pruebas antiguas: abre la pestaña del inicio (Rápido / A mano / Revisar) que contiene la tesela, y donde se
# pulsaba «Guardar» en un editor que ahora guarda solo, sale del campo y espera a que se guarde.
import re, sys
try:
    from playwright.sync_api import _generated as G
except Exception: G=None
if G:
    PC,LC=G.Page.click,G.Locator.click
    NB=re.compile(r'Guardar( equipo| zona| movimientos)?["\')]*$|\.guardar\b|Guardar equipo|Guardar zona|Guardar movimientos|^text=Guardar$')
    def pest(loc):
        try: loc.first.evaluate("e=>{const p=e.closest('[data-pest]'); if(p&&p.hidden) document.getElementById('pe-'+p.dataset.pest).click()}",timeout=3000)
        except Exception: pass
    def solo(page):
        page.evaluate("document.activeElement?.blur()"); page.wait_for_timeout(1300)
        l=page.locator('.eq button:text-is("Listo"), .zona button:text-is("Listo"), .editor button:text-is("Listo")')
        if l.count() and l.first.is_visible(): LC(l.first); page.wait_for_timeout(300)
    def pc(self,sel,*a,**k):
        sel=sel.replace('"Plantillas"','"Nuzlocke"')
        if 'Cancelar' in sel and not self.locator(sel).count(): sel=sel.replace('Cancelar','Listo')
        if 'tesela' in sel or 'receta-ini' in sel:
            if 'receta-ini' in sel: sel=sel.replace('.receta-ini','.tesela:has(b:text-is("Receta del hack"))')
            pest(self.locator(sel))
        if NB.search(sel) and not self.locator(sel).count(): return solo(self)
        return PC(self,sel,*a,**k)
    def lc(self,*a,**k):
        s=str(self)
        if 'tesela' in s: pest(self)
        if re.search(r'Guardar|\.guardar',s) and not self.count(): return solo(self.page)
        return LC(self,*a,**k)
    G.Page.click,G.Locator.click=pc,lc

    WS=G.Page.wait_for_selector
    def ws(self,sel,*a,**k):
        return WS(self,re.sub(r'\.teselas(?![:\w\[-])','.teselas:not([hidden])',sel),*a,**k)
    G.Page.wait_for_selector=ws

    CK=G.Page.check
    def ck(self,sel,*a,**k):
        try: self.locator(sel).first.evaluate("e=>{const d=e.closest('details'); if(d) d.open=true}",timeout=3000)
        except Exception: pass
        return CK(self,sel,*a,**k)
    G.Page.check=ck
