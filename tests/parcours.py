"""Parcours guidé en profil vierge, sans réseau ni imprimante."""
from pathlib import Path
from playwright.sync_api import sync_playwright

def verifier():
    with sync_playwright() as pw:
        navigateur = pw.chromium.launch(channel="chrome")
        for largeur, hauteur in [(320,568),(390,844),(1440,900)]:
            p = navigateur.new_page(viewport=dict(width=largeur, height=hauteur))
            p.route("**/*",lambda r: r.continue_() if r.request.url.startswith("file:") else r.abort())
            p.goto((Path(__file__).resolve().parents[1]/"index.html").as_uri())
            p.set_default_timeout(6000)
            assert p.is_checked("#coin")
            if largeur==390:
                p.evaluate("""localStorage.setItem("agenda-options-v2",JSON.stringify({coin:false,annee:2029}))""")
                p.reload()
                assert p.is_checked("#coin") and p.input_value("#annee")=="2029"
                p.evaluate('document.getElementById("coin").click()')
                p.reload()
                assert not p.is_checked("#coin") and not p.locator("#scene .coin").count()
                p.evaluate('document.getElementById("coin").click()')
            p.click('[data-profil="pop"]')
            assert p.locator("#scene .gauche .coin").count()==p.locator("#scene .droite .coin").count()>0
            assert p.is_visible('#scene .page[data-i="0"]')
            p.click("#etapeSuivante")
            p.select_option("#weekend","colonnes")
            assert p.is_visible('#scene [data-jour="6"]')
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            if largeur<900:
                page=p.locator("#scene .p-vue").bounding_box()
                assert page["y"]>=0 and page["y"]+page["height"]<=p.locator(".reglages").bounding_box()["y"]+1
            p.click("#etapeSuivante")
            assert p.is_visible("#mode")
            p.click("#etapeSuivante")
            if largeur<900:
                assert not p.is_visible(".reglages")
                p.click('[data-mob="reglages"]')
            p.click("#tab-contenu")
            assert p.input_value("#weekend")=="colonnes"
            if largeur==390:
                p.uncheck("#afficherWeekend")
                p.reload()
                p.click("#etapeSuivante")
                p.check("#afficherWeekend")
                assert p.input_value("#weekend")=="colonnes"
            p.close()
            print("OK parcours",largeur,flush=True)
        navigateur.close()

if __name__=="__main__":
    verifier()
