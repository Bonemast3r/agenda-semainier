"""Parcours guidé en profil vierge, sans réseau ni imprimante."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

def verifier():
    with sync_playwright() as pw:
        navigateur = pw.chromium.launch(**({"executable_path":os.environ["CHROME"]} if os.getenv("CHROME") else {"channel":"chrome"}))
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
            p.click('[data-type="SC"]')
            assert p.input_value("#periode")=="SC"
            p.click("#maSemaine>summary")
            p.click('label:has([name="choixWeekend"][value="colonnes"])')
            assert p.locator('#scene .double:not(.masque) [data-jour="6"]').first.is_visible()
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            if largeur<900:
                page=p.locator("#scene .double:not(.masque)").bounding_box()
                assert page["y"]>=0 and page["y"]+page["height"]<=p.locator(".reglages").bounding_box()["y"]+1
                p.click('[data-mob="apercu"]')
                assert not p.is_visible(".reglages")
                p.click('[data-mob="reglages"]')
            p.click("#allerImprimer")
            assert p.is_visible("#lieux") and p.is_visible("#pdfDirect") and not p.is_visible("#allerImprimer")
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            p.click('label:has([name="lieu"][value="magasin"])')
            assert not p.is_visible("#imprimerTest")
            p.go_back()
            assert p.is_visible("#ecran-agenda") and p.input_value("#weekend")=="colonnes"
            if largeur==390:
                p.reload()
                assert p.input_value("#weekend")=="colonnes" and p.input_value("#periode")=="SC"
                p.click("#allerImprimer")
                assert p.is_checked('[name="lieu"][value="magasin"]')
            p.close()
            print("OK parcours",largeur,flush=True)
        navigateur.close()

if __name__=="__main__":
    verifier()
