"""Contrôles PDF et interface hors ligne avec Chrome et PyMuPDF."""
import sys
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import fitz

def verifier():
    projet=Path(__file__).resolve().parents[1]
    chrome = os.getenv('CHROME') or shutil.which('google-chrome') or shutil.which('chromium') or '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    echecs = []
    with tempfile.TemporaryDirectory(prefix='test-agenda-') as tmp:
        racine = Path(tmp).resolve()
        source = racine/'index.html'
        shutil.copyfile(projet/'index.html', source)
        for dossier in ['couvertures','js','styles','data']:
            shutil.copytree(projet/dossier, racine/dossier)
        app=racine/'js/app.js'
        code=app.read_text(encoding="utf-8")
        if code.count('\nchargerVacances();')!=1:
            raise ValueError("Vérifier le point de chargement des vacances")
        app.write_text(code.replace('\nchargerVacances();',''),encoding="utf-8")
        page = source.read_text(encoding="utf-8")
        page = re.sub(r'^<(?:link [^>]+fonts\.|script defer).*$', '',page,flags=re.M)
        scenario=(projet/'tests/interface.js').read_text(encoding="utf-8")
        source.write_text(page.replace('</body>','<script>'+scenario+'</script></body>'), encoding='utf-8')
        resultat=subprocess.run([chrome,'--headless','--disable-background-networking','--no-first-run',
            '--user-data-dir='+str(racine/'interface'),'--virtual-time-budget=5000','--dump-dom',
            source.as_uri()],capture_output=True,check=True,timeout=60,text=True)
        if '>SCENARIO_OK</body>' not in resultat.stdout:
            raise SystemExit(resultat.stdout[-500:])
        print("OK Interface, photos, sauvegarde, partage et impression immédiate",flush=True)
        if '--interface' in sys.argv:
            return
        def pdf(nom, largeur=1360, tout=False, mire=False, **options):
            chemin = racine/(nom+'.html')
            script = 'TOUT='+json.dumps(tout)+';appliquer('+json.dumps(options)+');rendre();'
            if mire:
                script += "window.print=()=>{};lancerTestImpr();"
            chemin.write_text(page.replace('</body>','<script>'+script+'</script></body>'), encoding='utf-8')
            sortie = chemin.with_suffix('.pdf')
            subprocess.run([chrome,'--headless','--disable-background-networking','--no-first-run',
                            '--no-default-browser-check','--disable-sync','--user-data-dir='+str(racine/nom),
                            f'--window-size={largeur},860','--no-pdf-header-footer','--print-to-pdf='+str(sortie),
                            chemin.as_uri()],timeout=90,check=True,capture_output=True)
            return fitz.open(str(sortie))
        def test(nom, ok, description):
            print('OK' if ok else 'ÉCHEC',nom,description,flush=True)
            if not ok:
                echecs.append(nom)
        with pdf('sansphoto',couv='perso',carton='oui',imprime='couv') as d:
            texte=d[0].get_text()
            test("Sans photo", "Choisissez" not in texte and "2027" in texte, "couverture de remplacement")
        with pdf('dates',periode='T1',datesPerso='01/01 Premier rendez-vous\n01/01 Second rendez-vous') as d:
            test("Annexe",any("Premier rendez-vous" in p.get_text() and "Second rendez-vous" in p.get_text() for p in d),"deux dates le même jour")
        with pdf('livret' ,mode='livret',annee=2027) as livre:
            test('A3',len(livre)==58 and all(abs(p.rect.width*25.4/72-420)<1 and abs(p.rect.height*25.4/72-297)<1 for p in livre),f'{len(livre)} faces attendues 58')
            erreurs = []
            for i,p in enumerate(livre):
                if not i:
                    continue
                chiffres = [int(w[4]) for w in sorted(p.get_text('words')) if w[1]>819 and w[4].isdigit()]
                attendu = [i+1,116-i] if i%2 else [116-i,i+1]
                if chiffres != attendu:
                    erreurs.append(i+1)
            test('Ordre des folios intérieurs',not erreurs,str(erreurs))
        petit=dict(annee=2027,periode="T1",couv="memphis",mode="livret",formatLivret="A5",carton="oui",
                   garde=True,anneeCour="aucune",anneeSuiv="aucune",debut="mois3",fin="aucune",objectifs="aucune")
        for nom,choix,attendu in [("mini","tout",18),("miniCouv","couv",2),("miniInt","interieur",16)]:
            with pdf(nom,390,imprime=choix,**petit) as d:
                test(nom,len(d)==attendu and all(abs(p.rect.width*25.4/72-297)<1 and abs(p.rect.height*25.4/72-210)<1 for p in d),"A4 paysage à plier")
        with pdf("mire",mire=True,**petit) as d:
            regles=[x for x in d[0].get_drawings() if abs(x["rect"].width*25.4/72-100)<.3]
            test("Test A5",len(d)==2 and len(regles)>=2,"deux règles de 100 mm")
        for largeur in [390,900,901,1360]:
            for choix,attendu in [('couv',4),('interieur',116)]:
                nom = choix+str(largeur)
                with pdf(nom,largeur,mode='spirale',carton='oui',imprime=choix,annee=2027) as d:
                    test(nom,len(d)==attendu and all(abs(p.rect.width*25.4/72-210)<1 and abs(p.rect.height*25.4/72-297)<1 for p in d),f'{len(d)} pages A4 attendues {attendu}')
        for modele in ['affiche','popgrille','fleurs70']:
            rendus=[]
            for tout in [False, True]:
                with pdf(modele+str(tout),tout=tout,mode='livret',couv=modele,carton='oui',imprime='couv',annee=2027) as d:
                    if len(d)!=2 or (modele=='popgrille' and not d[0].get_images()):
                        echecs.append(modele+' contenu')
                    rendus.append(hashlib.sha256(d[0].get_pixmap().samples).hexdigest())
            test(modele,rendus[0]==rendus[1],"comparaison du recto A3 avec et sans « Voir tout »")
    if echecs:
        raise SystemExit('Échecs : '+', '.join(echecs))

if __name__ == '__main__':
    verifier()
