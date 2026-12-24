/* Écran unique de réglages, écran Imprimer et commandes de l’aperçu.
   Les listes d’origine (période, week-end…) restent la source des réglages :
   ce fichier les pilote avec des commandes plus simples. */
const DESC_MODELES={
  famille:"Fleuri, avec les fêtes et un dicton.",
  pro:"Sobre, avec une ligne par demi-heure.",
  epure:"Couleurs calmes, beaucoup de place pour les notes.",
  pop:"Motifs joyeux, beaucoup de place pour les notes."
};
const MORCEAUX={
  S:["Quel semestre",["Janvier à juin","Juillet à décembre"]],
  T:["Quel trimestre",["Janvier à mars","Avril à juin","Juillet à septembre","Octobre à décembre"]],
  M:["Quel mois",[]]   // complété par installerInterface
};
const typePeriode=p=>MORCEAUX[p[0]]&&p!=="SC"?p[0]:p;
const changer=(id,valeur)=>{ el(id).value=valeur; el(id).dispatchEvent(new Event("change")); };

let LIEU="maison", ECRAN="agenda", CLE_MODELES="";
const lieuCourant=()=>O.mode==="livret"?"petit":LIEU;

/* Appelée par app.js une fois les listes remplies, avant de relire les réglages enregistrés. */
function installerInterface(){
  MORCEAUX.M[1]=MOIS;
  try{ if(localStorage.getItem("agenda-lieu")==="magasin") LIEU="magasin"; }catch(e){}
  document.querySelectorAll("[data-type]").forEach(b=>b.addEventListener("click",()=>{
    const t=b.dataset.type;
    if(t!==typePeriode(O.periode)) changer("periode",MORCEAUX[t]?t+"1":t);
  }));
  el("morceau").addEventListener("change",e=>changer("periode",e.target.value));
  document.querySelectorAll('[name="choixWeekend"]').forEach(r=>r.addEventListener("change",()=>changer("weekend",r.value)));
  el("resserrer").addEventListener("change",e=>changer("dens",e.target.checked?"ajustee":"egale"));
  document.querySelectorAll('[name="lieu"]').forEach(r=>r.addEventListener("change",()=>choisirLieu(r.value)));

  document.querySelectorAll("[data-vue]").forEach(b=>b.addEventListener("click",()=>{
    if(TOUT){ TOUT=false; rendre(); }
    voir(b.dataset.vue);
  }));
  el("allerA").addEventListener("change",e=>{ el("msg").textContent=""; allerPage(SECTIONS[e.target.value]); });

  const pages={personnaliser:()=>0,maSemaine:pageSemaine,mesNotes:pageSemaine,mesDates:pageSemaine,
    mesCalendriers:()=>SECTIONS.annee??SECTIONS.mois??SECTIONS.finAnnee??pageSemaine()};
  for(const [id,page] of Object.entries(pages)) el(id).addEventListener("toggle",()=>{
    if(el(id).open&&!TOUT) allerPage(page());
  });
  // Le tiroir précédent se referme : garder le titre du nouveau sous les yeux.
  document.querySelectorAll('details[name="tiroir"]').forEach(d=>d.addEventListener("toggle",()=>{
    if(d.open) setTimeout(()=>d.querySelector("summary").scrollIntoView({block:"nearest"}),280);
  }));

  el("allerImprimer").addEventListener("click",()=>{ history.pushState({ecran:"imprimer"},""); ouvrirEcran("imprimer"); });
  el("retourAgenda").addEventListener("click",()=>{ if(history.state?.ecran==="imprimer") history.back(); else ouvrirEcran("agenda"); });
  addEventListener("popstate",e=>ouvrirEcran(e.state?.ecran==="imprimer"?"imprimer":"agenda"));
  if(history.state?.ecran) history.replaceState(null,"");
  addEventListener("resize",echelleModeles);
  installerDates();
}

function ouvrirEcran(nom){
  if(nom===ECRAN) return;
  synchroniser();
  ECRAN=nom;
  document.body.dataset.ecran=nom;
  const imprimer=nom==="imprimer";
  if(imprimer&&document.body.dataset.mobile==="apercu") document.body.dataset.mobile="reglages";
  el("ecran-agenda").hidden=imprimer;
  el("ecran-imprimer").hidden=!imprimer;
  for(const [id,visible] of [["allerImprimer",!imprimer],["pdfDirect",imprimer],["imprimerTest",imprimer]]) el(id).hidden=!visible;
  document.querySelector(".options").scrollTop=0;
  montrer(BLOC,REPERE.page,REPERE.groupe);
  echelleModeles();
  el(imprimer?"titreImprimer":"titreAgenda").focus({preventScroll:true});
}

/* ---- aperçu ---- */
// Une semaine entière de la période : la première est souvent à cheval sur le mois d’avant.
function pageSemaine(){
  if(REPERE.partie==="semaine") return REPERE.page;
  const semaines=SEG.filter(([,nom])=>nom==="semaine").map(([i])=>i);
  return semaines[Math.min(2,semaines.length-1)]??0;
}
const voir=vue=>allerPage(vue==="couv"?0:pageSemaine());
function majNavigation(partie){
  document.querySelectorAll("[data-vue]").forEach(b=>b.setAttribute("aria-pressed",String(!TOUT&&b.dataset.vue===partie)));
  const liste=el("allerA");
  liste.replaceChildren(...Object.keys(NOMS).filter(p=>SECTIONS[p]!==undefined).map(p=>new Option(NOMS[p],p)));
  liste.value=partie;
}

/* ---- synchronisation après chaque rendu ---- */
function majInterface(){
  const type=typePeriode(O.periode), morceaux=MORCEAUX[type];
  document.querySelectorAll("[data-type]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.type===type)));
  el("ligneMorceau").hidden=!morceaux;
  if(morceaux){
    el("lblMorceau").textContent=morceaux[0];
    el("morceau").replaceChildren(...morceaux[1].map((nom,i)=>new Option(nom,type+(i+1))));
    el("morceau").value=O.periode;
  }
  el("lblAnnee").textContent=type==="SC"?"Quelle année scolaire":"Quelle année";
  document.querySelectorAll('[name="choixWeekend"]').forEach(r=>{ r.checked=r.value===O.weekend; });
  el("resserrer").checked=O.dens==="ajustee";
  const modele=document.querySelector('[data-profil][aria-pressed="true"]')?.dataset.profil;
  el("descModele").textContent=modele?DESC_MODELES[modele]:"Votre version personnalisée.";
  el("rCouverture").textContent=el("couv").selectedOptions[0].textContent.replace("…","");
  el("resumeHeures").textContent=O.rythme==="standard"?`${O.h1} h à ${O.h2} h`:el("rythme").selectedOptions[0].textContent;
  el("rNotes").textContent=el("fond").selectedOptions[0].textContent;
  majDates();
  dessinerModeles();
  majImpression();
}
function dessinerModeles(){
  const cle=[O.annee,O.periode,O.titre,O.collection,document.fonts.status,[...IMAGES_ABSENTES].join()].join("|");
  if(cle!==CLE_MODELES){
    CLE_MODELES=cle;
    const original=O;
    try{
      document.querySelectorAll("[data-profil]").forEach(b=>{
        const p=PROFILS[b.dataset.profil], vue=b.querySelector(".mini-couv");
        O={...original,couv:p.couv,theme:p.theme,papier:p.papier,rappels:p.rappels};
        vue.style.cssText=habillage(p.couv,p.theme)+fondPages(p.couv);
        vue.innerHTML=couverture(1);
      });
    }finally{ O=original; }
  }
  echelleModeles();
}
function echelleModeles(){
  const vue=document.querySelector(".mini-couv"), l=vue.clientWidth;
  if(l) vue.closest(".modeles").style.setProperty("--echelle",(l/(210*96/25.4)).toFixed(4));
}

/* ---- dates importantes ---- */
const DATE_LIGNE=/^\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\s+(.+)$/;
function installerDates(){
  for(let j=1;j<=31;j++) el("dateJour").add(new Option(j,j));
  MOIS.forEach((nom,i)=>el("dateMois").add(new Option(nom,i+1)));
  el("dateAnnee").add(new Option("Tous les ans",""));
  for(let a=2026;a<=2041;a++) el("dateAnnee").add(new Option(a,a));
  el("dateAjouter").addEventListener("click",ajouterDate);
  el("dateQuoi").addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); ajouterDate(); } });
  el("listeDates").addEventListener("click",e=>{
    const i=e.target.dataset.ligne; if(i===undefined) return;
    const lignes=el("datesPerso").value.split("\n");
    lignes.splice(+i,1);
    ecrireDates(lignes.join("\n"));
    el("dateMessage").textContent="Date retirée.";
    el("dateQuoi").focus({preventScroll:true});
  });
}
function ecrireDates(texte){
  el("datesPerso").value=texte;
  el("datesPerso").dispatchEvent(new Event("input"));
}
function ajouterDate(){
  const quoi=el("dateQuoi").value.trim(), j=+el("dateJour").value, m=+el("dateMois").value, a=el("dateAnnee").value;
  const refus=!quoi?"Écrivez d’abord de quoi il s’agit."
    :new Date(+a||2028,m-1,j).getMonth()!==m-1?`Le ${j} ${MOIS[m-1].toLowerCase()}${a?" "+a:""} n’existe pas.`:"";
  el("dateMessage").textContent=refus;
  if(refus){ el(quoi?"dateJour":"dateQuoi").focus(); return; }
  const deux=n=>String(n).padStart(2,"0"), avant=el("datesPerso").value.replace(/\s+$/,"");
  const texte=(avant?avant+"\n":"")+`${deux(j)}/${deux(m)}${a?"/"+a:""} ${quoi}`;
  if(texte.length>el("datesPerso").maxLength){ el("dateMessage").textContent="La liste est pleine."; return; }
  ecrireDates(texte);
  el("dateQuoi").value="";
  el("dateMessage").textContent="Date ajoutée.";
}
function majDates(){
  const lignes=O.datesPerso.split("\n").map((l,i)=>[l,i]).filter(([l])=>l.trim());
  el("rDates").textContent=lignes.length?`${lignes.length} date${lignes.length>1?"s":""}`:"";
  el("listeDates").replaceChildren(...lignes.map(([ligne,i])=>{
    const d=ligne.match(DATE_LIGNE), li=document.createElement("li"), span=document.createElement("span"), b=document.createElement("button");
    const nomMois=d&&MOIS[d[2]-1];
    span.textContent=nomMois?`${+d[1]}${d[1]==1?"er":""} ${nomMois.toLowerCase()}${d[3]?" "+d[3]:""} : ${d[4]}`:ligne;
    b.type="button"; b.dataset.ligne=i; b.textContent="Retirer"; b.setAttribute("aria-label","Retirer "+span.textContent);
    li.append(span,b);
    return li;
  }));
}

/* ---- écran Imprimer ---- */
const anneeEntiere=()=>O.periode==="A"||O.periode==="SC";
// Une année pliée en un seul carnet serait trop épaisse à agrafer.
function proposerCarnets(){
  const n=O.mode==="livret"&&O.formatLivret==="A5"&&anneeEntiere()?"4":"1";
  if(el("decoupe").value!==n) changer("decoupe",n);
}
function choisirLieu(lieu){
  synchroniser();
  if(lieu!=="petit"){
    LIEU=lieu;
    try{ localStorage.setItem("agenda-lieu",lieu); }catch(e){}
  }
  const petit=lieu==="petit";
  if(petit!==(O.mode==="livret")){
    // Une reliure prend de la place, un pli non. Un autre choix de marge est gardé.
    const marge=petit&&O.gouttiere==="8mm"?"0mm":!petit&&O.gouttiere==="0mm"?"8mm":O.gouttiere;
    modifie();
    appliquer({mode:petit?"livret":"spirale",gouttiere:marge,...(petit?{formatLivret:"A5"}:{})});
    rendre();
  }
  proposerCarnets();
  majImpression();
}
function majImpression(){
  if(!O.periode) return;
  const lieu=lieuCourant(), n=+el("decoupe").value, livret=O.mode==="livret";
  document.querySelectorAll('[name="lieu"]').forEach(r=>{ r.checked=r.value===lieu; });
  const feuilles=livret?0:NB/2;
  el("lieuMaison").textContent=feuilles?`${feuilles} feuilles A4, à relier`:"Des feuilles A4, à relier";
  el("lieuPetit").textContent=(livret?n>1:anneeEntiere())?`${livret?n:4} carnets à plier et agrafer`:"Un carnet à plier et agrafer";
  const plusieurs=n>1;
  const etapes={
    maison:["Téléchargez le PDF, puis ouvrez-le pour l’imprimer.","Choisissez <b>recto verso</b>, puis <b>retourner sur le bord long</b>.","Laissez la taille à <b>100&nbsp;%</b>.","Imprimez d’abord la feuille d’essai pour vérifier les bords."],
    magasin:["Téléchargez le PDF, puis envoyez-le au magasin ou mettez-le sur une clé USB.","Demandez une impression <b>A4, recto verso, à 100&nbsp;%</b>.","Demandez une <b>reliure à gauche</b> et une couverture en papier épais."],
    petit:["Téléchargez le PDF, puis ouvrez-le pour l’imprimer.",`Choisissez du papier <b>${papierLivret()}</b>, <b>recto verso</b>, puis <b>retourner sur le bord court</b>.`,"Laissez la taille à <b>100&nbsp;%</b>, sans l’option «&nbsp;Livret&nbsp;» de l’imprimante.",
      plusieurs?"Séparez les carnets : chacun commence par sa couverture.":"","Pliez les feuilles en deux, toutes ensemble, puis agrafez au milieu."]
  }[lieu].filter(Boolean);
  el("etapes").innerHTML=etapes.map(t=>`<li>${t}</li>`).join("");
  el("imprimerTest").hidden=ECRAN!=="imprimer"||lieu==="magasin";
}
