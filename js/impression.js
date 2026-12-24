function construireTestImpr(){
  const papier=papierLivret(), echelle=petitLivret() ? .707 : 1;
  const mm=n=>(n*echelle).toLocaleString("fr-FR",{maximumFractionDigits:1})+" mm";
  const livret=O.mode==="livret", bord=livret?"bord COURT ("+papier+" paysage)":"bord LONG (A4 portrait)";
  const m=parseFloat(O.marge)||10, g=parseFloat(O.gouttiere)||0;
  /* mires claires en mm : 1 repère 5 mm, 1 cadre plein pour la marge choisie, et la zone spirale/pliure explicitement libellée */
  const miresA4=(cote)=>{
    const rx=cote==="gauche"?m:m+g, rw=210-2*m-g;
    const gx=cote==="gauche"?210-m-g:m;
    return `<svg class="test-mires" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="5" y="5" width="200" height="287" fill="none" stroke="#b8bec8" stroke-width=".25" stroke-dasharray="1.5 1.5"/>
      <text x="7" y="8.2" font-size="2.5" fill="#6b7280">5 mm du bord (zone imprimable max)</text>
      <rect x="${m}" y="${m}" width="${210-2*m}" height="${297-2*m}" fill="none" stroke="var(--c2)" stroke-width=".5"/>
      <text x="${cote==="droite"?m+g+2:m+2}" y="${m+3.2}" font-size="2.6" font-weight="700" fill="var(--c2)">Marge de sécurité (${mm(m)}) — ce cadre doit être entier</text>
      ${g?`<rect x="${gx}" y="${m}" width="${g}" height="${297-2*m}" fill="var(--teinte)" opacity=".7" stroke="var(--c1)" stroke-width=".3" stroke-dasharray="2 1.5"/>
        <text transform="translate(${gx+g/2+1} 148.5) rotate(-90)" text-anchor="middle" font-size="2.6" font-weight="600" fill="var(--c1)">ZONE RELIURE SPIRALE (${mm(g)})</text>`:""}
      ${g?`<rect x="${rx}" y="${m}" width="${rw}" height="${297-2*m}" fill="none" stroke="var(--c1)" stroke-width=".25" stroke-dasharray="1.5 2"/>`:""}
    </svg>`;
  };
  const miresA3=()=>`<svg class="test-mires" viewBox="0 0 420 297" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="5" y="5" width="410" height="287" fill="none" stroke="#b8bec8" stroke-width=".25" stroke-dasharray="1.5 1.5"/>
    <text x="7" y="8.2" font-size="2.5" fill="#6b7280">${mm(5)} du bord ${papier} (zone imprimable max)</text>
    <rect x="${m}" y="${m}" width="${420-2*m}" height="${297-2*m}" fill="none" stroke="var(--c2)" stroke-width=".5"/>
    <text x="${m+2}" y="${m+3.2}" font-size="2.6" font-weight="700" fill="var(--c2)">Marge de sécurité (${mm(m)}) — ce cadre doit être entier sur les 4 bords du ${papier}</text>
    ${g?`<rect x="${210-g}" y="${m}" width="${2*g}" height="${297-2*m}" fill="var(--teinte)" opacity=".7"/>`:""}
    <line x1="210" y1="0" x2="210" y2="297" stroke="var(--c1)" stroke-width=".45" stroke-dasharray="2.5 2"/>
    <text transform="translate(208.5 148.5) rotate(-90)" text-anchor="middle" font-size="2.8" font-weight="700" fill="var(--c1)">PLIURE &amp; AGRAFAGE DU LIVRET ${O.formatLivret}${g?` (marge ${mm(g)})`:""}</text>
  </svg>`;
  const blocMarges=`<div class="test-bloc">
    <h3>Comprendre les cadres sur cette feuille</h3>
    <p>• <b style="color:var(--c2)">Cadre plein (${mm(m)}) :</b> votre marge de sécurité. S'il est coupé sur un bord, passez à <b>13 mm</b> dans <i>Marges et qualité</i>.</p>
    <p>• <b style="color:var(--c1)">Bande ${livret?"centrale":"sur le côté"} (${mm(g)}) :</b> zone réservée ${livret?"à la pliure et aux agrafes":"aux trous de la spirale"} (aucun texte important dedans).</p>
    <p>• <b>Pointillé gris (${mm(5)}) :</b> repère proche du bord physique de la feuille.</p>
  </div>`;
  const regle10cm=`<div class="test-bloc">
    <h3>Contrôle d'échelle (règle témoin 10 cm)</h3>
    <svg class="test-regle" style="width:${100/echelle}mm;height:${11/echelle}mm" viewBox="0 0 100 11" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <line x1="0" y1="6.5" x2="100" y2="6.5" stroke="var(--c1)" stroke-width=".5"/>
      ${Array.from({length:21},(_,i)=>{const x=i*5,maj=i%2===0;return `<line x1="${x}" y1="${maj?1.8:3.8}" x2="${x}" y2="6.5" stroke="var(--c1)" stroke-width="${maj?.45:.25}"/>${maj?`<text x="${x===0?0.3:x===100?99.7:x}" y="10.2" text-anchor="${x===0?"start":x===100?"end":"middle"}" font-size="2.6" font-weight="600" fill="var(--c1)">${i/2}</text>`:""}`;}).join("")}
    </svg>
    <p>Mesurez ce trait de <b>0 à 10 cm</b> : s'il fait moins de 10 cm, décochez <b>« Ajuster à la page »</b> et forcez <b>Échelle : 100 %</b>.</p>
  </div>`;
  const pageRecto=(cote,avecMires,numLabel)=>`<section class="test-page ${cote}">${avecMires?miresA4(cote):""}
    <div class="test-fleche"><b>▲</b><div><strong>HAUT DU RECTO — ${livret?(cote==="gauche"?"Page extérieure gauche":"Page extérieure droite"):"Pages A4 (spirale)"}</strong><br><small>${livret?"Pliez la feuille "+papier+" en deux sur la ligne centrale.":"Les trous de spirale iront dans la bande « Zone reliure » à gauche."}</small></div><span class="test-num">${numLabel}</span></div>
    <div class="test-bloc">
      <h3>Réglages à cocher avant d'imprimer tout l'agenda</h3>
      <ul>
        <li><b>Navigateur conseillé :</b> Chrome ou Edge</li>
        <li><b>Format papier :</b> ${livret?papier+" paysage":"A4 portrait"} · <b>Échelle :</b> 100 % (pas « Ajuster ») · <b>Marges :</b> Aucune</li>
        <li><b>Graphiques / couleurs d'arrière-plan :</b> Activés</li>
        <li><b>Recto-verso :</b> Retourner sur le <b>${bord}</b></li>
      </ul>
    </div>
    ${regle10cm}
    ${blocMarges}
    <div class="test-bloc" style="background:var(--papier)">
      <h3>Échantillon de papier, couleur et demi-heure</h3>
      <p>Fond actif : <b>${txt(el("papier").selectedOptions[0]?.textContent||O.papier)}</b> · Marge : <b>${mm(m)}</b> · Reliure : <b>${mm(g)}</b></p>
      <div class="test-ech">
        <div class="hcol"><div class="h"><b>9</b><s>30</s></div><div class="h"><b>10</b></div></div>
        <div><div class="h premiere demi"></div><div class="h midi demi"></div></div>
      </div>
    </div>
    <div style="margin-top:auto;font-size:2.7mm;color:var(--doux);text-align:center">Feuille de test — Recto · Face ${numLabel}</div>
  </section>`;
  const pageVerso=(cote,avecMires,numLabel)=>`<section class="test-page ${cote}">${avecMires?miresA4(cote):""}
    <div class="test-fleche"><b>▲</b><div><strong>HAUT DU VERSO — Vérification recto-verso</strong><br><small>Comparez cette flèche avec celle du recto.</small></div><span class="test-num">${numLabel}</span></div>
    <div class="test-bloc">
      <h3>Comment vérifier le recto-verso ?</h3>
      <p>1. Prenez la feuille imprimée et ${livret?"pliez-la en deux sur la ligne centrale : les gros numéros doivent se suivre dans l'ordre <b>1 → 2 → 3 → 4</b>, tous avec la flèche ▲ vers le haut.":"tournez-la comme une page de livre (spirale à droite au verso)."}</p>
      <p>2. <b>La flèche ▲ ci-dessus doit pointer vers le haut</b>, dans le même sens que la flèche ▲ du recto.</p>
      <p>3. Si elle est tête en bas, inversez <b>bord court / bord long</b> dans les options recto-verso de votre imprimante.</p>
    </div>
    ${blocMarges}
    <div style="margin-top:auto;font-size:2.7mm;color:var(--doux);text-align:center">Feuille de test — Verso · Face ${numLabel}</div>
  </section>`;
  if(livret){
    const test=`<div class="test-feuille">${miresA3()}${pageRecto("gauche",false,"4")}${pageRecto("droite",false,"1")}</div><div class="test-feuille">${miresA3()}${pageVerso("gauche",false,"2")}${pageVerso("droite",false,"3")}</div>`;
    return test;
  }
  return pageRecto("droite",true,"1")+pageVerso("gauche",true,"2");
}

function imprimerAgenda(){
  synchroniser();
  if(O.couv==="perso"&&document.body.dataset.imprime!=="interieur"){
    if(lecturePhoto) return alert("Chargement de l’image en cours. Réessayez dans un instant.");
    if(!IMAGE_PERSO&&!confirm("Aucune image personnelle. Imprimer la couverture « Grand disque » ?")) return;
  }
  track("print",{mode:O.mode,periode:O.periode,couv:O.couv,carton:O.carton,garde:O.garde});
  window.print();
}
function lancerTestImpr(){
  synchroniser();
  track("print-test",{mode:O.mode});
  el("testImpr").innerHTML=construireTestImpr();
  document.body.classList.add("test-impr");
  window.print();
}
