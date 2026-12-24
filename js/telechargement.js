// Export autonome. La voie d'impression native reste vectorielle.
// Chaque face est convertie séparément pour limiter le pic mémoire du canevas.
function documentPDF(images,largeur,hauteur){
  const pt=mm=>(mm*72/25.4).toFixed(4);
  const w=pt(largeur),h=pt(hauteur);
  const morceaux=[], positions=[0];
  let taille=0;
  function ajouter(valeur){
    const bloc=typeof valeur==="string"?new TextEncoder().encode(valeur):valeur;
    morceaux.push(bloc);
    taille+=bloc.size??bloc.byteLength;
  }
  function objet(texte,flux){
    const numero=positions.length;
    positions.push(taille);
    ajouter(numero+" 0 obj\n<< "+texte);
    if(flux){
      ajouter(" /Length "+(flux.size??flux.length)+" >>\nstream\n");
      ajouter(flux);
      ajouter("\nendstream");
    }else ajouter(" >>");
    ajouter("\nendobj\n");
  }
  ajouter("%PDF-1.4\n");
  objet("/Type /Catalog /Pages 2 0 R");
  // Chaque face contient une ou deux pages rendues séparément à 300 ppp.
  let numero=3;
  const enfants=images.map(face=>{
    const ref=numero+" 0 R";
    numero+=2+face.length;
    return ref;
  });
  objet("/Type /Pages /Count "+images.length+" /Kids ["+enfants.join(" ")+"]");
  for(const face of images){
    const id=positions.length, l=pt(largeur/face.length);
    const refs=face.map((_,i)=>`/F${i} ${id+2+i} 0 R`).join(" ");
    objet(`/Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << ${refs} >> >> /Contents ${id+1} 0 R`);
    objet("",face.map((_,i)=>`q ${l} 0 0 ${h} ${i*l} 0 cm /F${i} Do Q`).join("\n"));
    for(const image of face) objet(`/Type /XObject /Subtype /Image /Width ${image.w} /Height ${image.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,image.blob);
  }
  const depart=taille;
  ajouter("xref\n0 "+positions.length+"\n0000000000 65535 f \n");
  for(const pos of positions.slice(1)) ajouter(String(pos).padStart(10,"0")+" 00000 n \n");
  ajouter(`trailer\n<< /Size ${positions.length} /Root 1 0 R >>\nstartxref\n${depart}\n%%EOF\n`);
  return new Blob(morceaux,{type:"application/pdf"});
}

function cahiersPDF(options,n,saisons){
  if(n===1) return [options];
  // L’année scolaire ne suit pas les trimestres civils : carnets de septembre à août.
  const scolaire=options.periode==="SC", an=options.annee;
  const decoupes=scolaire?{
      2:[["R1",an],["R3",an+1]],
      4:[["R1",an],["T1",an+1],["T2",an+1],["R2",an+1]],
      12:Array.from({length:12},(_,i)=>["M"+((i+8)%12+1),i<4?an:an+1])
    }[n]:Array.from({length:n},(_,i)=>[{2:"S",4:"T",12:"M"}[n]+(i+1),an]);
  const couvertures=scolaire?["foret","memphis","fleurs70","olivier"]:["memphis","fleurs70","olivier","foret"];
  return decoupes.map(([periode,annee],i)=>({
    ...options,periode,annee,anneeCour:"aucune",anneeSuiv:"aucune",
    debut:"mois3",fin:"aucune",objectifs:"aucune",garde:true,carton:"oui",imprime:"tout",
    origineCycle:new Date(an,scolaire?8:0,1),
    couv:saisons?couvertures[Math.floor(i*4/n)]:options.couv
  }));
}

// Le moteur de mise en page est synchrone. Ne jamais modifier les contrôles ni
// le stockage pendant la génération de cahiers à partir d'un instantané.
function planPDF(options){
  const etat=[O,SECTIONS,SEG,NB,DEPART,DECOR_SLOT,renvoisDates,bilanDates];
  try{
    O={...options};
    const pages=construire();
    const livret=O.mode==="livret";
    let faces=livret?imposerLivretA3(pages).map(f=>[f.gauche,f.droite]):pages.map(page=>[page]);
    if(O.carton==="oui"&&O.imprime!=="tout"){
      const couverture=O.imprime==="couv";
      faces=faces.filter((_,i)=>(i<2||(!livret&&i>=faces.length-2))===couverture);
    }
    const fond=O.papier==="creme"?"#fdfcf8":"#fff";
    const style=`--marge:${O.marge};--gouttiere:${O.gouttiere};--papier-nu:${fond};--papier:${fond};`+
        habillage(O.couv,O.theme)+fondPages(O.couv);
    return {faces,style};
  }finally{
    [O,SECTIONS,SEG,NB,DEPART,DECOR_SLOT,renvoisDates,bilanDates]=etat;
  }
}

// En ouvrant index.html par double-clic, Chrome isole chaque fichier.
// Charger les mêmes ressources dans un script classique, seulement à la demande.
async function stylesExport(){
  let feuille=el("styleAgenda").sheet;
  if(location.protocol==="file:"){
    if(!window.ressourcesAgenda) await new Promise((ok,ko)=>{
      const script=document.createElement("script");
      script.src="js/ressources-locales.js";
      script.onload=ok;
      script.onerror=ko;
      document.head.append(script);
    });
    feuille=new CSSStyleSheet();
    feuille.replaceSync(window.ressourcesAgenda.styles);
  }
  return Array.from(feuille.cssRules).filter(r=>r.type===1).map(r=>r.cssText).join("\n");
}

async function imageLocale(img){
  if(img.src.startsWith("data:image/")) return;
  if(location.protocol==="file:"){
    const src=window.ressourcesAgenda.images[img.getAttribute("src")];
    if(!src) throw Error("Illustration absente");
    img.src=src;
    return;
  }
  const reponse=await fetch(img.src);
  if(!reponse.ok) throw Error("Illustration inaccessible");
  const fichier=await reponse.blob();
  img.src=await new Promise((ok,ko)=>{
    const r=new FileReader();
    r.onload=()=>ok(r.result);
    r.onerror=ko;
    r.readAsDataURL(fichier);
  });
}

async function dessinerPage(html,style,css,petit,canvas){
  const largeur=210*96/25.4, hauteur=297*96/25.4;
  const racine=document.createElement("main");
  racine.className="scene";
  if(petit) racine.dataset.a5="";
  racine.style.cssText=style+";padding:0;display:flex;flex-direction:row;align-items:start;gap:0;font-family:var(--sans);color:var(--encre)";
  racine.innerHTML=html;
  const feuille=document.createElement("style");
  feuille.textContent=css+" .page{flex:none} .page *{animation:none!important}";
  racine.prepend(feuille);
  for(const img of racine.querySelectorAll("img")) await imageLocale(img);
  const source=new XMLSerializer().serializeToString(racine);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${largeur} ${hauteur}"><foreignObject width="100%" height="100%">${source}</foreignObject></svg>`;
  const image=new Image();
  image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
  await image.decode();
  const ctx=canvas.getContext("2d",{alpha:false});
  ctx.fillStyle="#fff"; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,0,0);
  image.removeAttribute("src");
  const blob=await new Promise(ok=>canvas.toBlob(ok,"image/jpeg",.94));
  if(!blob||blob.type!=="image/jpeg") throw Error("Image indisponible");
  return {blob,w:canvas.width,h:canvas.height};
}

function texteExport(){
  const multi=el("decoupe").value!=="1";
  el("ligneSaison").hidden=!multi;
  el("libellePDF").textContent=multi?"Télécharger les "+el("decoupe").value+" carnets (PDF)":"Télécharger le PDF";
  el("resumeFormat").hidden=multi;
  el("detailExport").textContent=multi?
    "Un seul PDF contient tous les carnets de l’année, l’un après l’autre. Chacun a sa couverture. Une semaine à cheval sur deux carnets figure dans les deux.":
    "Le PDF contient la période choisie, en un seul carnet.";
  majImpression();
}
el("decoupe").onchange=texteExport;
texteExport();
proposerCarnets();
let arretPDF=false;
el("annulerPDF").onclick=()=>{arretPDF=true;};
const fenetrePDF=el("mobAidePrint");
el("fermerPDF").onclick=()=>fenetrePDF.close();
fenetrePDF.oncancel=e=>{if(el("pdfDirect").disabled){e.preventDefault();arretPDF=true;}};
el("pdfDirect").onclick=async()=>{
  synchroniser();
  track("pdf",{mode:O.mode,periode:O.periode,couv:O.couv,cahiers:el("decoupe").value});
  const n=+el("decoupe").value, sortie=el("progres"), petit=petitLivret(), livret=O.mode==="livret";
  const plans=cahiersPDF({...O},n,el("saisons").checked);
  texteExport();
  const barre=el("avancementPDF");
  barre.removeAttribute("value");
  barre.hidden=false;
  el("fermerPDF").hidden=true;
  el("mobPrintLancer").hidden=true;
  sortie.textContent="Préparation des pages…";
  el("annulerPDF").hidden=false;
  fenetrePDF.showModal();
  try{
    if(plans.some(p=>p.couv==="perso"&&(lecturePhoto||!IMAGE_PERSO)&&!(p.carton==="oui"&&p.imprime==="interieur"))){
      sortie.textContent="Chargez votre photo avant le téléchargement."; return;
    }
    arretPDF=false;
    el("pdfDirect").disabled=true;
    const instantanes=plans.map(planPDF);
    barre.max=instantanes.reduce((total,c)=>total+c.faces.length,0);
    const css=await stylesExport();
    const largeur=livret?(petit?297:420):210, hauteur=petit?210:297;
    const canvas=document.createElement("canvas");
    canvas.width=Math.round(largeur/(livret?2:1)*300/25.4);
    canvas.height=Math.round(hauteur*300/25.4);
    const images=[],limites=[];

    for(const [k,{faces,style}] of instantanes.entries()){
      const debut=images.length+1;
      for(const [i,html] of faces.entries()){
        if(arretPDF) break;
        barre.value=images.length;
        sortie.textContent=(n>1?`Carnet ${k+1} sur ${n} · `:"")+`page ${i+1} sur ${faces.length}`;
        const face=[];
        for(const page of html){
          if(arretPDF) break;
          face.push(await dessinerPage(page,style,css,petit,canvas));
        }
        images.push(face);
      }
      if(arretPDF){sortie.textContent="Téléchargement annulé."; return;}
      limites.push(debut+"–"+images.length);
    }
    canvas.width=canvas.height=0;
    const a=document.createElement("a");
    a.href=URL.createObjectURL(documentPDF(images,largeur,hauteur));
    a.download="agenda-"+plans[0].annee+"-"+(n===1?plans[0].periode:n+"-cahiers")+"-"+largeur+"mm.pdf";
    a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    sortie.textContent="PDF créé · "+images.length+" pages."+(n>1?" Pages de chaque carnet : "+limites.join(", "):"");
  }catch(e){
    el("mobPrintLancer").hidden=n!==1;
    sortie.textContent="Création du PDF impossible. Essayez dans Chrome." ;
  }finally{
    barre.hidden=true;
    el("fermerPDF").hidden=false;
    el("fermerPDF").focus();
    el("pdfDirect").disabled=false;
    el("annulerPDF").hidden=true;
  }
};
