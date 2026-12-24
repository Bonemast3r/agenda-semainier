"""Recrée la copie des ressources pour l'export image en file:// (sans serveur)."""
from base64 import b64encode
import json
from pathlib import Path
import re

racine = Path(__file__).resolve().parents[1]
styles = (racine/'styles/app.css').read_text(encoding="utf-8")
app = (racine/'js/app.js').read_text(encoding="utf-8")
sources = sorted(set(re.findall(r'"(couvertures/[a-z0-9-]+\.webp)"', app)))
images = {src: 'data:image/webp;base64,' + b64encode((racine/src).read_bytes()).decode('ascii') for src in sources}
contenu = json.dumps(dict(styles=styles, images=images),ensure_ascii=False)
(racine/'js/ressources-locales.js').write_text(
    '// Généré par outils/hors_ligne.py\nwindow.ressourcesAgenda = '+contenu+';\n',encoding='utf-8')
