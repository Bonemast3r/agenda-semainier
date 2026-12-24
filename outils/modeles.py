"""Construit les vignettes et les PDF publics avec un profil Chrome vierge."""
from pathlib import Path
import fitz
from PIL import Image, ImageOps
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def image(page, largeur):
    pix = page.get_pixmap(matrix=fitz.Matrix(largeur/page.rect.width, largeur/page.rect.width))
    return Image.frombytes("RGB", (pix.width, pix.height), pix.samples)


def modeles():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        p = browser.new_page()
        p.route('**/*', lambda r: r.continue_() if r.request.url.startswith(('file:', 'https://fonts.', 'data:')) else r.abort())
        p.goto((ROOT/'index.html').as_uri())
        p.emulate_media(media="print")
        for nom in ['pro','epure','pop','famille']:
            p.evaluate("""async nom=>{
              appliquer({...PROFILS[nom],annee:2027,periode:"A",mode:"spirale",carton:"non",imprime:"tout",titre:"Agenda",collection:"",datesPerso:""});
              rendre();
              await document.fonts.ready;
              rendre();
              await Promise.all([...document.images].filter(x=>x.closest(".page")).map(x=>x.decode()));
            }""",nom)
            start = p.evaluate('SECTIONS.semaine + 4')
            pdf = ROOT/'exemples'/(nom+'.pdf')
            p.pdf(path=pdf,prefer_css_page_size=True,print_background=True)
            with fitz.open(pdf) as doc:
                assert len(doc)==p.evaluate("NB")
                vignette=Image.new("RGB",(540,260),"#e9e5db")
                for i,x in [(0,13),(start,190),(start+1,359)]:
                    vignette.paste(ImageOps.expand(image(doc[i],165),1,"#d4cfc5"),(x,12))
                vignette.save(ROOT/'captures'/(nom+'.jpg'),quality=92)
                if nom=='pop':
                    with fitz.open() as extrait:
                        for a,b in [(0,0),(start,start+1),(len(doc)-1,len(doc)-1)]:
                            extrait.insert_pdf(doc,from_page=a,to_page=b)
                        extrait.save(ROOT/'exemples/semaine.pdf',garbage=4,deflate=True)
                print(nom,len(doc),flush=True)
        browser.close()


if __name__=="__main__":
    modeles()
