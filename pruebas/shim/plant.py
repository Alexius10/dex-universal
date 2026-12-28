def pl(pg,k):
    c=pg.locator('.plantilla input[type=checkbox]')
    for i in range(c.count()):
        if c.nth(i).is_checked()!=(i==k): c.nth(i).click()
    pg.click('text=Aplicar plantilla Nuzlocke'); pg.wait_for_timeout(1500)
