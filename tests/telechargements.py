"""Téléchargements réels avec Chrome, hors ligne et sur une origine simulée."""
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlparse
import fitz
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def servir(route):
    url = urlparse(route.request.url)
    if url.scheme == "file":
        return route.continue_()
    fichier = (ROOT / url.path.lstrip("/")).resolve()
    if url.hostname == "agenda.test" and fichier.is_relative_to(ROOT) and fichier.is_file():
        return route.fulfill(path=fichier)
    return route.abort()


def verifier():
    with sync_playwright() as pw, TemporaryDirectory() as tmp:
        browser = pw.chromium.launch(channel="chrome")
        for local in (True, False):
            p = browser.new_page()
            erreurs = []
            p.on("pageerror", lambda e: erreurs.append(str(e)))
            p.route("**/*", servir)
            p.goto((ROOT/"index.html").as_uri() if local else "http://agenda.test/index.html")
            for largeur in [1440, 390, 320]:
                p.set_viewport_size(dict(width=largeur, height=850))
                if largeur <= 390:
                    p.locator('[data-mob="reglages"]').click()
                for onglet in ["contenu","impression","style"]:
                    p.locator("#tab-"+onglet).click()
                    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"), (largeur,onglet)
            p.click("#tab-impression")
            p.click("#exportRapide summary")
            p.locator("#memphis").click()
            if local:
                p.evaluate('appliquer({couv:"folk",formatLivret:"A5",contraste:true}); rendre()')
            else:
                p.select_option("#decoupe","4")
                p.check("#saisons")
            if local:
                p.set_viewport_size(dict(width=1440,height=900))
            avant = p.evaluate('localStorage.getItem("agenda-options-v2")')
            with p.expect_download(timeout=300000) as transfert:
                p.click("#pdfDirect" if local else "#mobPrint")
            p.click("#fermerPDF")
            assert not p.is_visible("#mobAidePrint")
            chemin = Path(tmp)/"sortie.pdf"
            transfert.value.save_as(chemin)
            assert p.evaluate('localStorage.getItem("agenda-options-v2")') == avant
            assert not erreurs, erreurs
            with fitz.open(chemin) as doc:
                assert len(doc)==(18 if local else 72)
                assert all(abs(q.rect.width*25.4/72-(297 if local else 420))<0.1 for q in doc)
                for i,q in enumerate(doc):
                    infos=q.get_image_info()
                    assert len(infos)==2
                    for info in infos:
                        cadre=fitz.Rect(info["bbox"])
                        assert abs(info["width"]*72/cadre.width-300)<1
                        assert abs(info["height"]*72/cadre.height-300)<1
                    assert abs(infos[0]["bbox"][2]-infos[1]["bbox"][0])<0.01
                    ratio,_ = q.get_pixmap(matrix=fitz.Matrix(.25,.25)).color_topusage()
                    if i%18==0:
                        assert ratio < .97, ("couverture vide",i)
                    if i%18==1:
                        assert ratio > .99, ("verso de couverture",i)
                print("OK",len(doc),"faces téléchargées", "hors ligne" if local else "en collection")
            p.close()
        browser.close()


if __name__=="__main__":
    verifier()
