/* ============ Réglages ============ */
const txt = t => String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

const JOURS = ["Lundi","Mardi","Mercredi","Jeudi","Vendredi"];
const MOIS  = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
const PERIODES = {
  "T1":["Trimestre 1",0,2],"T2":["Trimestre 2",3,5],"T3":["Trimestre 3",6,8],"T4":["Trimestre 4",9,11],
  "S1":["Premier semestre",0,5],"S2":["Deuxième semestre",6,11],"A":["Année complète",0,11],
  "SC":["Année scolaire (sept. → août)",8,7]
};
const estScolaire = () => O.periode==="SC";
const anneeFin = () => O.annee + (estScolaire()?1:0);
const libAnnee = () => estScolaire() ? `${O.annee}–${O.annee+1}` : String(O.annee);
const libAnneeCourt = () => estScolaire() ? `${O.annee}–${String(O.annee+1).slice(-2)}` : String(O.annee);
function moisPeriode(){
  const [,m1,m2]=PERIODES[O.periode], r=[];
  if(estScolaire()){ for(let m=m1;m<=11;m++) r.push([O.annee,m]); for(let m=0;m<=m2;m++) r.push([O.annee+1,m]); }
  else for(let m=m1;m<=m2;m++) r.push([O.annee,m]);
  return r;
}
function listeMoisAnnee(y){
  return estScolaire()
    ? [8,9,10,11].map(m=>[y,m]).concat([0,1,2,3,4,5,6,7].map(m=>[y+1,m]))
    : Array.from({length:12},(_,m)=>[y,m]);
}
function bornesPeriode(){
  const [,m1,m2]=PERIODES[O.periode];
  return [new Date(O.annee,m1,1), new Date(anneeFin(),m2+1,0)];
}
const el = id => document.getElementById(id);
let O = {};                                   // options courantes


const saintLab = (d,e) => { const st=O.saints?saintDe(d):""; const k=cle(d); return st && st!==e.f[k] && !e.t[k]?.includes(st) ? `<em class="saint">${st}</em>` : ""; };
const saintDe = d => (SAINTS[d.getMonth()]||[])[d.getDate()-1] || "";

const zonesChoisies = () => ["A","B","C"].filter(z=>O["z"+z]);
function vacZone(d,z){
  const k=iso(d);
  for(const [zz,nom,a,b] of VACANCES) if(zz===z && k>=a && (k<b || k===a)) return {nom:nomCourt(nom,a===b),debut:k===a};
  return null;
}
/* le ruban n'existe que pour les semaines où une zone choisie est en vacances (même hauteur sur les 2 pages de la double page) */
const semaineAvecVac = l => O.vacances && (O.weekend==="aucun"?[0,1,2,3,4]:[0,1,2,3,4,5,6]).some(i=>zonesChoisies().some(z=>vacZone(plusJours(l,i),z)));
const hauteurVac = () => O.vacActif ? 4.6 : 0;   // mm
const zonesEnVac = d => zonesChoisies().filter(z=>vacZone(d,z));
const classeVac = zs => zs.length===zonesChoisies().length ? "tout" : "part";
/* « Hiver A · Printemps C » : le nom de la période suivi des zones concernées */
function libVac(d){
  const g=Object.create(null);
  zonesEnVac(d).forEach(z=>{ const n=vacZone(d,z).nom; (g[n]=g[n]||[]).push(z); });
  const lettres=O.vacLettres&&zonesChoisies().length>1;
  return Object.entries(g).map(([n,zs])=>lettres?`${n} ${zs.join(" ")}`:n).join(" · ");
}
const signVac = d => zonesEnVac(d).map(z=>z+vacZone(d,z).nom).join("|");
const vacNouveau = d => signVac(d)!==signVac(plusJours(d,-1));

/* une bande continue d'un jour à l'autre ; le libellé est écrit dedans au début de chaque période */
function vacJour(d, suite, premier){
  if(!hauteurVac()) return "";
  const zs=zonesEnVac(d);
  if(!zs.length) return '<div class="vac"></div>';
  const avant=zonesEnVac(plusJours(d,-1)).length, apres=zonesEnVac(plusJours(d,1)).length;
  const cls=[classeVac(zs), (premier||!avant)?"d":"", (!suite||!apres)?"f":"", (suite&&apres)?"lie":""].join(" ");
  return `<div class="vac"><i class="${cls}">${(premier||vacNouveau(d))?txt(libVac(d)):""}</i></div>`;
}
const vacTexte = d => O.vacances&&zonesEnVac(d).length ? `<span class="vz ${classeVac(zonesEnVac(d))}">${txt(libVac(d))}</span>` : "";
const legendeVac = () => zonesChoisies().length>1
  ? `Vacances scolaires : <span class="vz tout">toutes les zones (${zonesChoisies().join(" ")})</span> <span class="vz part">une partie des zones</span>`
  : `<span class="vz tout">Vacances scolaires, zone ${zonesChoisies()[0]||""}</span>`;
const avecOnglet = (html,m) => O.onglets==="non" ? html
  : html.replace('<div class="pied">',`<div class="onglet ${O.onglets}" style="top:${14+(estScolaire()?(m+4)%12:m)*22}mm">${["Jan","Fév","Mars","Avr","Mai","Juin","Juil","Août","Sept","Oct","Nov","Déc"][m]}</div><div class="pied">`);
const avecCoin = html => !O.coin ? html
  : html.replace('<div class="pied">',`<svg class="coin" viewBox="0 0 16 16"><path d="${html.includes('page gauche')?"M0 0L16 16":"M16 0L0 16"}"/></svg><div class="pied">`);

/* ============ Briques de page ============ */
const page = (num, extra, inner) =>
  `<section class="page ${num%2?'droite':'gauche'} ${extra||''}">${inner}<div class="pied">${num}</div></section>`;

function heures(){
  let s="";
  for(let h=O.h1;h<O.h2;h++) s+=`<div class="h${h===O.h1?' premiere':''}${O.pause&&h>=O.p1&&h<O.p2?' midi':''}${O.demi?' demi':''}"></div>`;
  return s;
}
/* hauteur relative de chaque ligne : 1 dans la journée (8 h–19 h), 0,6 tôt le matin et tard le soir */
const poidsHeures = () => { const r=[]; for(let h=O.h1;h<O.h2;h++) r.push(((O.dens==="ajustee"&&(h<8||h>19))?0.6:1)+"fr"); return r.join(" "); };
function colonneHeures(){
  const v="<div></div>";
  let s=`<div class="jour hcol" style="${lignes()}">${v}${hauteurVac()?v:""}${(avecEvt()||O.saints)?v:""}${O.rappel?v:""}`;
  for(let h=O.h1;h<O.h2;h++) s+=`<div class="h"><b>${h}</b>${O.demi?"<s>30</s>":""}</div>`;
  return s+"</div>";
}
const avecEvt = () => O.feries||O.fetes||aDatesPerso();
const hauteurInfo = () => 4.4;          // mm : une seule ligne
const lignes = () => `grid-template-rows:11mm ${hauteurVac()?hauteurVac()+'mm ':''}${(avecEvt()||O.saints)?hauteurInfo()+'mm ':''}${O.rappel?'auto ':''}${poidsHeures()}`;

const aDatesPerso = () => parseDatesPerso(O.datesPerso||"").ok>0;
function persoJour(d){
  const p=parseDatesPerso(O.datesPerso||"");
  return [...(p.fix.get(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`)||[]), ...(p.rec.get(`${d.getMonth()}-${d.getDate()}`)||[])];
}
// Garder les dates courtes dans la grille. Un renvoi remplace les textes qui
// ne tiendraient pas dans la plus petite colonne, même en mode sept jours.
function libellesPerso(d){
  const n=renvoisDates.get(iso(d));
  return n?[`voir p. ${n}`]:persoJour(d);
}
const persoLab = d => libellesPerso(d).map(x=>`<em class="perso-evt">★ ${txt(x)}</em>`).join("");

function annexesDates(premiere){
  renvoisDates=new Map();
  bilanDates="";
  const dp=parseDatesPerso(O.datesPerso);
  if(!dp.ok) return [];
  const [a,b]=bornesPeriode(), lignes=[];
  let total=0, reportees=0;
  mesure.font=`700 100px ${POLICES.sans}`;
  for(let d=a;d<=b;d=plusJours(d,1)){
    const liste=persoJour(d);
    if(!liste.length) continue;
    total+=liste.length;
    const k=cle(d),e=evenements(d.getFullYear());
    const masque=O.weekend==="aucun"&&[0,6].includes(d.getDay());
    const autre=(O.feries&&e.f[k])||(O.fetes&&e.t[k]);
    if(!masque&&!autre&&liste.length===1&&mesure.measureText("★ "+liste[0]).width*2.5/100<33) continue;
    renvoisDates.set(iso(d),premiere+Math.floor(lignes.length/30));
    reportees+=liste.length;
    const date=iso(d).split("-").reverse().join("/");
    for(const texte of liste){
      // Largeur disponible supérieure à 136 mm à 3,2 mm de corps.
      let ligne="", suite=false;
      for(const mot of texte.split(/(\s+)/)){
        if(ligne&&mesure.measureText(ligne+mot).width>3800){
          lignes.push([suite?"":date,ligne]); ligne=""; suite=true;
        }
        for(const c of mot){
          if(mesure.measureText(ligne+c).width>3800){
            lignes.push([suite?"":date,ligne]); ligne=""; suite=true;
          }
          ligne+=c;
        }
      }
      if(ligne.trim()) lignes.push([suite?"":date,ligne]);
    }
  }
  const pages=[];
  for(let i=0;i<lignes.length;i+=30){
    const contenu=lignes.slice(i,i+30).map(([date,t])=>`<div class="date-detail"><b>${date}</b><span>${txt(t)}</span></div>`).join("");
    pages.push(n=>page(n,"",`<div class="entete"><span class="sem">Dates personnelles</span><span class="mois">${libAnnee()}</span></div>${contenu}`));
  }
  bilanDates=`${total} occurrence${total===1?"":"s"} sur la période.`;
  if(reportees) bilanDates+=` Détail des dates longues, multiples ou masquées ${pages.length===1?"page "+premiere:"pages "+premiere+" à "+(premiere+pages.length-1)}.`;
  return pages;
}

function infoJour(d){
  const e=evenements(d.getFullYear()), k=cle(d), p=[];
  if(O.feries&&e.f[k]) p.push(`<span class="ferie">${e.f[k]}</span>`);
  if(O.fetes&&e.t[k]) p.push(`<span class="fete">${e.t[k].join(" · ")}</span>`);
  libellesPerso(d).forEach(x=>p.push(`<span class="perso-evt">★ ${txt(x)}</span>`));
  const st=O.saints?saintDe(d):"";
  if(st && st!==e.f[k] && !e.t[k]?.includes(st)) p.push(`<span class="saint">${st}</span>`);
  return p.join('<i>·</i>');
}

function colonneJour(d, nom, suite, premier){
  const info=(avecEvt()||O.saints)?`<div class="info">${infoJour(d)}</div>`:"";
  const rap=O.rappel?`<div class="rappel">À retenir</div>`:"";
  const m=d.getDate()===1?`<small>${MOIS[d.getMonth()].slice(0,4).toLowerCase()}.</small>`:"";
  return `<div class="jour" style="${lignes()}"><div class="tete"><span class="num">${d.getDate()}</span><span class="nom">${nom}</span>${m}</div>${vacJour(d,suite,premier)}${info}${rap}${heures()}</div>`;
}

function enteteSemaine(lundi){
  const finSem=plusJours(lundi,O.weekend==="aucun"?4:6), m1=MOIS[lundi.getMonth()], m2=MOIS[finSem.getMonth()];
  const an1=lundi.getFullYear(), an2=finSem.getFullYear();
  const mois = m1===m2 ? `${m1} ${an1}` : `${m1}${an1!==an2?" "+an1:""} — ${m2} ${an2}`;
  return `<div class="entete"><span class="sem">${O.semaine?'Semaine '+semaineISO(lundi):''}</span><span class="mois">${mois}</span></div>`;
}

/* mois d'une semaine : celui de son jeudi, sans sortir de la période (onglet et mini-calendrier concordent) */
function moisRef(lundi){
  const [debut,fin]=bornesPeriode(), j=plusJours(lundi,3);
  return j<debut?debut:j>fin?fin:j;
}
function miniMois(ref, lundi){
  const y=ref.getFullYear(), m=ref.getMonth(), fin=new Date(y,m+1,0);
  const a=+lundi, b=+plusJours(lundi,6);
  let rows="";
  for(let l=lundiDe(new Date(y,m,1)); l<=fin; l=plusJours(l,7)){
    let tr=O.semaine?`<td class="sem">${semaineISO(l)}</td>`:"";
    for(let i=0;i<7;i++){
      const d=plusJours(l,i), cls=[d.getMonth()!==m?"hors":"", +d>=a&&+d<=b?"sel":""].join(" ");
      tr+=`<td class="${cls}">${d.getDate()}</td>`;
    }
    rows+=`<tr>${tr}</tr>`;
  }
  const th=(O.semaine?"<th></th>":"")+["L","M","M","J","V","S","D"].map(x=>`<th>${x}</th>`).join("");
  return `<table class="mini"><caption>${MOIS[m]}</caption><thead><tr>${th}</tr></thead><tbody>${rows}</tbody></table>`;
}

function bas(lundi){
  const cases=O.weekend==="cases";
  if(!O.mini && !cases) return "";
  const we=[5,6].map(i=>{const d=plusJours(lundi,i);
    return `<div class="wbox"><div class="we-t"><span class="num">${d.getDate()}</span><span class="nom">${i===5?"Samedi":"Dimanche"}</span>${d.getDate()===1?`<small>${MOIS[d.getMonth()].slice(0,4).toLowerCase()}.</small>`:""}</div>${vacJour(d,i===5,i===5)}<div class="info">${infoJour(d)}</div><div class="we-l"></div></div>`;}).join("");
  return `<div class="bas">${O.mini?miniMois(moisRef(lundi),lundi):""}${cases?`<div class="wes">${we}</div>`:""}</div>`;
}

function citationSemaine(lundi){
  if(!O.phrase||O.phrase==="aucune") return "";
  const cat=O.phrase==="auto"?(PHRASE_COUV[O.couv]||"pro"):O.phrase;
  const liste=PHRASES[cat]; if(!liste) return "";
  // Continuer le cycle après une semaine 53, sans répéter la citation au Nouvel An.
  const semaine=Math.round((lundi-lundiDe(bornesPeriode()[0]))/(7*864e5));
  const raw=liste[(semaineISO(lundiDe(bornesPeriode()[0]))-1+semaine)%liste.length];
  const [texte,auteur]=raw.split("|");
  return `<div class="citation">« ${txt(texte)} »${auteur?`<b>— ${txt(auteur)}</b>`:""}</div>`;
}

const lignesNum = k => Array.from({length:k},(_,i)=>`<div class="lc"><em>${i+1}</em></div>`).join("");
const todoSemaine = () => O.todo ? `<div class="todo"><div><h5>Priorités</h5>${lignesNum(3)}</div><div><h5>À faire</h5>${lignesCase(6)}</div></div>` : "";
const pageGauche = (n,l) => { O.vacActif=semaineAvecVac(l); return page(n,"", enteteSemaine(l)+
  `<div class="jours">${colonneHeures()}${[0,1,2,3].map(i=>colonneJour(plusJours(l,i),JOURS[i],i<3,i===0)).join("")}</div>`); };
const pageDroite = (n,l) => { O.vacActif=semaineAvecVac(l); return page(n,"", enteteSemaine(l)+
  (O.weekend==="colonnes"
  ? `<div class="jours" style="grid-template-columns:7mm repeat(4,1fr)">${colonneHeures()}${colonneJour(plusJours(l,4),"Vendredi",true,true)}${colonneJour(plusJours(l,5),"Samedi",true,false)}${colonneJour(plusJours(l,6),"Dimanche",false,false)}
     <div class="notes etroit" style="grid-column:span 1"><div class="notes-tete">Notes</div><div class="points f-${O.fond}"></div>${citationSemaine(l)}</div></div>`
  : `<div class="jours">${colonneHeures()}${colonneJour(plusJours(l,4),JOURS[4],false,true)}
     <div class="notes"><div class="notes-tete">Notes</div>${todoSemaine()}<div class="points f-${O.fond}"></div>${citationSemaine(l)}${bas(l)}</div></div>`)); };
const pageNotes = n => page(n,"",
  `<div class="entete"><span class="sem">Notes</span></div><div class="jours" style="grid-template-columns:1fr"><div class="notes" style="grid-column:1">
   <div class="points f-${O.fond}" style="margin-top:0"></div></div></div>`);

/* Couvertures : dessinées ici, ou images (fichiers du dossier couvertures/, ou image choisie) */
let IMAGE_PERSO="";
const IMAGES_ABSENTES=new Set();   // couvertures personnelles dont le fichier ne se charge pas ici
const IMAGES={aqua1:"couvertures/aquarelle-lune.webp",popgrille:"couvertures/pop-grilles.webp",diagonales:"couvertures/diagonales.webp",
  folklune:"couvertures/folk-lune.webp",folk:"couvertures/folk.webp",nuit:"couvertures/nuit-doree.webp",retro:"couvertures/annees-70.webp",foret:"couvertures/foret.webp"};   // fonds illustrés avec texte dynamique (seul retro conserve 2027)
const ANNEE_IMAGE={retro:2027};
/* surimpression SVG dynamique (titre + année + légende) pour les couvertures images nettoyées de leur texte fixe */
const IMAGES_TEXTE={
  popgrille:()=>{
    const uid=++SVG_UID, mot=O.titre.toUpperCase(), chars=[...mot];
    const t=23, l=164, yT=58, ecartMax=3.6;
    mesure.font=`800 100px ${POLICES.jost}`;
    const wRaw=chars.map((_,i)=>mesure.measureText(mot.slice(0,i+1)).width-mesure.measureText(mot.slice(0,i)).width);
    const sumRaw=wRaw.reduce((a,b)=>a+b,0)||100;
    let large=sumRaw*t/100, corps=t;
    if(large>l){ corps=t*l/large*.96; large=l*.96; }
    const nb=Math.max(1,chars.length-1), esp=Math.max(0,Math.min(ecartMax,(l-large)/nb));
    const total=large+esp*nb;
    let cur=105-total/2;
    const hT=corps*.76;

    /* 1. Fond : ronds & triangles colorés nets + nuages de pois noirs légèrement adoucis et inclinés (sans lignes droites rigides) */
    const cConf=["#f43f8e","#f7d02c","#1d3a8f","#4ac495","#f0635a","#0f1118"];
    const confettis=[
      [70,11,1.5,15],[80,20,1,-25],[91,9,1.3,40],[67,26,.9,60],[98,23,1.4,-10],
      [78,31,1.1,20],[105,13,.85,75],[150,33,1.2,-20],[159,41,.95,35],[18,45,1.1,50],
      [14,61,.95,-20],[24,68,1.25,18],[184,48,1.2,-35],[193,62,.9,42],[178,72,1.1,15],
      [78,78,1.3,12],[92,86,1.15,-35],[104,76,1.4,48],[116,89,.95,-15],[73,93,.9,70],
      [84,104,1.25,22],[97,114,1,-45],[108,103,.9,-18],[76,118,1.15,55],[90,126,.85,-30],
      /* comblement naturel au-dessus de l'année (gauche & centre-gauche) */
      [56,192,1.35,18],[69,185,1,-32],[82,196,1.25,45],[95,188,.9,-12],[108,198,1.15,28],
      [40,204,1.1,-40],[64,205,.85,62],[90,207,1.3,-22],[118,191,.95,15],[30,194,1.2,36]
    ].map(([x,y,s,a],i)=>`<polygon points="0,${(-s*1.55).toFixed(2)} ${(s*1.45).toFixed(2)},${(s*1.15).toFixed(2)} ${(-s*1.45).toFixed(2)},${(s*1.15).toFixed(2)}" fill="${cConf[i%cConf.length]}" transform="translate(${x} ${y}) rotate(${a})"/>`).join("");
    const ronds=[
      [75,16,1.1],[86,14,.75],[95,29,1.35],[69,34,.8],[146,24,1.2],[156,37,.85],
      [21,53,1.3],[12,69,.75],[188,55,1.35],[182,66,.8],[195,73,1],
      [85,82,.85],[99,93,1.3],[112,81,.8],[71,100,1.2],[89,110,.75],[103,121,1.25],[82,128,.8],
      [48,196,.95],[75,193,1.25],[101,196,.8],[112,205,1.1],[60,183,.75],[34,209,.9]
    ].map(([x,y,r],i)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${cConf[(i+2)%cConf.length]}"/>`).join("");
    const poisTrame=(cx,cy,ang,rx,ry,seed)=>{
      let p="";
      const pas=4.6, r=1.18, maxR=Math.max(rx,ry)*1.25;
      // chaque point est testé entier contre une frontière en vague (jamais coupé en deux)
      for(let y=-maxR;y<=maxR;y+=pas*0.866){
        const row=Math.round(y/(pas*0.866));
        for(let x=-maxR;x<=maxR;x+=pas){
          const px=x+(row&1?pas/2:0), th=Math.atan2(y/ry,px/rx);
          const lim=.84+.18*Math.sin(th*3+seed)+.08*Math.cos(th*5-seed);
          if(Math.hypot(px/rx,y/ry)<=lim-r/Math.min(rx,ry)) p+=`<circle cx="${px.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`;
        }
      }
      return `<g transform="translate(${cx} ${cy}) rotate(${ang})">${p}</g>`;
    };
    const fondPois=`<g fill="#0f1118">${poisTrame(40,224,-24,24,19,1)}${poisTrame(158,196,18,22,18,2)}${poisTrame(150,272,-16,26,16,3)}${poisTrame(88,274,12,24,14,4)}</g>`;

    /* 2. Titre : lettres 100 % noir pur + contre-forme géométrique adaptée à CHAQUE lettre (A–Z), palette alternée si répétition */
    const PAL_L=[["#f43f8e","#f7d02c"],["#f0635a","#4ac495"],["#f7d02c","#4ac495"],["#4ac495","#1d3a8f"],["#f43f8e","#4ac495"],["#1d3a8f","#f0635a"]];
    const contreForme=(ch,cx,y,w,h,i)=>{
      const L=ch.normalize("NFD").replace(/\p{M}/gu,"");
      const [c1,c2]=PAL_L[i%PAL_L.length];
      const x0=cx-w/2, y0=y-h;
      if(L==="A") return `<polygon points="${cx-w*.36},${y+.6} ${cx},${y-h*.82} ${cx+w*.36},${y+.6}" fill="${c1}"/><polygon points="${cx+.8},${y-h*.98} ${cx+w*.48},${y+.8} ${cx+w*.24},${y+.8}" fill="${c2}"/>`;
      if(L==="V") return `<polygon points="${cx-w*.34},${y0} ${cx},${y-.08*h} ${cx+w*.34},${y0}" fill="${c1}"/><polygon points="${cx-w*.48},${y0} ${cx-.6},${y+.6} ${cx-w*.24},${y0}" fill="${c2}"/>`;
      if(L==="M") return `<polygon points="${cx-w*.36},${y+.4} ${cx-w*.16},${y-h*.68} ${cx},${y+.4}" fill="${c1}"/><polygon points="${cx},${y+.4} ${cx+w*.16},${y-h*.68} ${cx+w*.36},${y+.4}" fill="${c2}"/>`;
      if(L==="W") return `<polygon points="${cx-w*.36},${y0} ${cx-w*.16},${y-h*.2} ${cx},${y0}" fill="${c1}"/><polygon points="${cx},${y0} ${cx+w*.16},${y-h*.2} ${cx+w*.36},${y0}" fill="${c2}"/>`;
      if(L==="G") return `<path d="M${cx+w*.04} ${y-h*.78}A${h*.36} ${h*.36} 0 1 0 ${cx+w*.04} ${y-h*.18}Z" fill="${c1}"/><rect x="${cx-w*.02}" y="${y-h*.46}" width="${w*.38}" height="${h*.22}" fill="${c2}"/>`;
      if(L==="C") return `<path d="M${cx+w*.18} ${y-h*.82}A${h*.4} ${h*.4} 0 1 0 ${cx+w*.18} ${y-h*.14}Z" fill="${c1}"/><circle cx="${cx+w*.18}" cy="${y-h*.48}" r="${w*.16}" fill="${c2}"/>`;
      if(L==="D") return `<path d="M${cx-w*.12} ${y0+h*.1}A${h*.42} ${h*.42} 0 0 1 ${cx-w*.12} ${y-h*.1}Z" fill="${c1}"/><rect x="${x0-1}" y="${y0+1.2}" width="${w*.24}" height="${h*.78}" fill="${c2}"/>`;
      if(L==="O"||L==="Q") return `<circle cx="${cx}" cy="${y-h*.5}" r="${Math.min(w,h)*.34}" fill="${c1}"/><path d="M${cx} ${y-h*.82}A${h*.32} ${h*.32} 0 0 1 ${cx} ${y-h*.18}Z" fill="${c2}"/>`;
      if(L==="E") return `<rect x="${x0+w*.12}" y="${y0+h*.08}" width="${w*.66}" height="${h*.36}" fill="${c1}"/><rect x="${x0+w*.12}" y="${y-h*.42}" width="${w*.66}" height="${h*.36}" fill="${c2}"/><polygon points="${x0+w*.12},${y-h*.6} ${cx+w*.22},${y-h*.42} ${x0+w*.12},${y-h*.22}" fill="#f43f8e"/>`;
      if(L==="F") return `<rect x="${x0+w*.16}" y="${y0+h*.1}" width="${w*.66}" height="${h*.38}" fill="${c1}"/><polygon points="${x0+w*.16},${y-h*.5} ${x0+w*.7},${y-h*.5} ${x0+w*.16},${y-.05*h}" fill="${c2}"/>`;
      if(L==="N") return `<polygon points="${x0+w*.12},${y0+h*.15} ${x0+w*.12},${y} ${cx+w*.16},${y}" fill="${c1}"/><polygon points="${cx-w*.1},${y0} ${x0+w*.86},${y0} ${x0+w*.86},${y-h*.2}" fill="${c2}"/>`;
      if(L==="Z") return `<polygon points="${x0+w*.08},${y0+h*.14} ${x0+w*.78},${y0+h*.14} ${x0+w*.08},${y-h*.22}" fill="${c1}"/><polygon points="${x0+w*.9},${y-h*.14} ${x0+w*.2},${y-h*.14} ${x0+w*.9},${y-h*.78}" fill="${c2}"/>`;
      if(L==="B") return `<path d="M${cx-w*.08} ${y0+h*.08}A${h*.21} ${h*.21} 0 0 1 ${cx-w*.08} ${y-h*.5}Z" fill="${c1}"/><path d="M${cx-w*.08} ${y-h*.5}A${h*.23} ${h*.23} 0 0 1 ${cx-w*.08} ${y-h*.06}Z" fill="${c2}"/>`;
      if(L==="P"||L==="R") return `<path d="M${cx-w*.08} ${y0+h*.08}A${h*.24} ${h*.24} 0 0 1 ${cx-w*.08} ${y-h*.44}Z" fill="${c1}"/><polygon points="${cx-w*.12},${y-h*.44} ${cx+w*.32},${y} ${cx-w*.12},${y}" fill="${L==="R"?c2:"none"}"/>`;
      if(L==="S") return `<path d="M${cx+w*.12} ${y0+h*.12}A${h*.2} ${h*.2} 0 1 0 ${cx+w*.12} ${y-h*.52}Z" fill="${c1}"/><path d="M${cx-w*.12} ${y-h*.5}A${h*.22} ${h*.22} 0 1 1 ${cx-w*.12} ${y-h*.06}Z" fill="${c2}"/>`;
      if(L==="H") return `<rect x="${x0+w*.18}" y="${y0+h*.06}" width="${w*.64}" height="${h*.42}" fill="${c1}"/><rect x="${x0+w*.18}" y="${y-h*.44}" width="${w*.64}" height="${h*.42}" fill="${c2}"/>`;
      if(L==="U") return `<path d="M${cx-w*.26} ${y0+h*.08}H${cx+w*.26}V${y-h*.38}A${w*.26} ${h*.28} 0 0 1 ${cx-w*.26} ${y-h*.38}Z" fill="${c1}"/>`;
      if(L==="L") return `<rect x="${x0+w*.24}" y="${y0+h*.18}" width="${w*.62}" height="${h*.66}" fill="${c1}"/><polygon points="${x0+w*.24},${y-h*.16} ${x0+w*.86},${y-h*.16} ${x0+w*.86},${y-h*.72}" fill="${c2}"/>`;
      if(L==="T") return `<polygon points="${x0+w*.06},${y0+h*.18} ${cx-.8},${y0+h*.18} ${cx-.8},${y-h*.12}" fill="${c1}"/><polygon points="${cx+.8},${y0+h*.18} ${x0+w*.94},${y0+h*.18} ${cx+.8},${y-h*.12}" fill="${c2}"/>`;
      if(L==="J") return `<path d="M${cx-.8} ${y0+h*.12}H${cx+w*.18}V${y-h*.32}A${w*.26} ${h*.24} 0 0 1 ${cx-w*.34} ${y-h*.32}Z" fill="${c1}"/>`;
      if(L==="K") return `<polygon points="${cx-w*.1},${y-h*.5} ${x0+w*.88},${y0+h*.06} ${x0+w*.88},${y-h*.06}" fill="${c1}"/>`;
      if(L==="X") return `<polygon points="${cx-w*.32},${y0} ${cx},${y-h*.5} ${cx+w*.32},${y0}" fill="${c1}"/><polygon points="${cx-w*.32},${y} ${cx},${y-h*.5} ${cx+w*.32},${y}" fill="${c2}"/>`;
      if(L==="Y") return `<polygon points="${cx-w*.32},${y0} ${cx},${y-h*.46} ${cx+w*.32},${y0}" fill="${c1}"/><rect x="${cx+.8}" y="${y-h*.44}" width="${w*.16}" height="${h*.44}" fill="${c2}"/>`;
      if(L==="I") return `<rect x="${cx-w*.22}" y="${y0+1}" width="${w*.44}" height="${h*.92}" fill="${c1}" transform="translate(1.2 1.2)"/>`;
      return `<circle cx="${cx}" cy="${y-h*.48}" r="${Math.min(w,h)*.32}" fill="${c1}" transform="translate(1 1)"/>`;
    };
    let layerDerriere="", layerTitreNoir="";
    chars.forEach((ch,i)=>{
      const cw=wRaw[i]*corps/100, cx=cur+cw/2;
      cur+=cw+esp;
      if(!ch.trim()) return;
      const gAttr=`text-anchor="middle" font-family="${POLICES.jost}" font-weight="800" font-size="${corps.toFixed(2)}"`;
      layerDerriere+=contreForme(ch,cx,yT,Math.max(cw,corps*.44),hT,i);
      layerTitreNoir+=`<text x="${cx.toFixed(1)}" y="${yT}" ${gAttr} fill="#0f1118">${txt(ch)}</text>`;
    });

    /* 3. Année (2026–2040) : jaune + corail lumineux, hachures partielles uniquement, vrai détourage sticker blanc */
    const scol=estScolaire(), an=scol?[...`${String(O.annee).slice(-2)}/${String(O.annee+1).slice(-2)}`]:[...String(O.annee)];
    const hach=(x,y,dx,dy,n=8)=>Array.from({length:n},(_,k)=>`M${(x+k*2.7).toFixed(1)} ${y}l${dx} ${dy}`).join("");
    const decorsChiffre=(cx,y,i)=>{
      const x0=cx-24, y0=y-58;
      switch(i%4){
        case 0: return `<rect x="${x0}" y="${y0}" width="48" height="64" fill="#f7d02c"/>
          <path d="M${cx+4} ${y-16}L${x0+48} ${y-24}V${y+6}H${cx-4}Z" fill="#f0635a"/>
          <path d="${hach(cx+2,y-2,14,-14,5)}" stroke="#0f1118" stroke-width="1.25"/>`;
        case 1: return `<rect x="${x0}" y="${y0}" width="48" height="64" fill="#f0635a"/>
          <circle cx="${cx-4}" cy="${y0+18}" r="18" fill="#f7d02c"/>
          <path d="${hach(x0+2,y+4,26,-26,9)}" stroke="#0f1118" stroke-width="1.25"/>`;
        case 2: return `<rect x="${x0}" y="${y0}" width="48" height="64" fill="#f7d02c"/>
          <path d="M${x0} ${y-26}Q${cx} ${y-34} ${x0+48} ${y-18}V${y+6}H${x0}Z" fill="#f0635a"/>
          <path d="${hach(x0+2,y0+30,24,-24,8)}" stroke="#0f1118" stroke-width="1.3"/>`;
        default: return `<rect x="${x0}" y="${y0}" width="48" height="64" fill="#f0635a"/>
          <polygon points="${x0},${y0} ${x0+48},${y0} ${x0+48},${y0+26} ${x0},${y0+16}" fill="#f7d02c"/>
          <path d="${hach(cx-12,y-14,22,-22,7)}" stroke="#0f1118" stroke-width="1.25"/>`;
      }
    };
    let defs="", anSticker="", anOmbre="", anLayers="", anContour="";
    an.forEach((c,i)=>{
      const cx=scol?37+i*34:44+i*40, yA=256, fsA=scol?52:64, mId=`pg-mc-${uid}-${i}`;
      const cAttr=`x="${cx}" y="${yA}" text-anchor="middle" font-family="${POLICES.fredoka}" font-weight="700" font-size="${fsA}"`;
      defs+=`<mask id="${mId}"><text ${cAttr} fill="#fff">${c}</text></mask>`;
      anSticker+=`<text ${cAttr} fill="none" stroke="#fff" stroke-width="7.2" stroke-linejoin="round">${c}</text>`
        +`<text x="${cx+2.6}" y="${yA+2.8}" text-anchor="middle" font-family="${POLICES.fredoka}" font-weight="700" font-size="${fsA}" fill="none" stroke="#fff" stroke-width="7.2" stroke-linejoin="round">${c}</text>`;
      anOmbre+=`<text x="${cx+2.6}" y="${yA+2.8}" text-anchor="middle" font-family="${POLICES.fredoka}" font-weight="700" font-size="${fsA}" fill="#0f1118" stroke="#0f1118" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke">${c}</text>`;
      anLayers+=`<g mask="url(#${mId})">${decorsChiffre(cx,yA,i)}</g>`;
      anContour+=`<text ${cAttr} fill="none" stroke="#0f1118" stroke-width="2.5" stroke-linejoin="round">${c}</text>`;
    });

    return `<svg class="cg-forme" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>${defs}</defs>
      ${fondPois}${ronds}${confettis}
      ${layerDerriere}${layerTitreNoir}
      ${anSticker}${anOmbre}${anLayers}${anContour}
    </svg>`
    +`<div style="position:absolute;left:0;right:0;top:64mm;display:flex;justify-content:center">${legendeCouv("position:static;background:#fff;color:#1d3a8f;border:.35mm solid #0f1118;padding:.5mm 3mm;border-radius:3mm;white-space:nowrap;font-size:2.3mm;letter-spacing:.35mm"," · ")}</div>`;
  },
  aqua1:()=>`<svg class="cg-forme" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${titreSVG({x:24,y:86,l:74,t:9.2,couleur:"#262522",poids:400,famille:"sans",ecart:3.8})}
    ${anneeSVG(22,262,39,92,"#262522","cormorant",500)}
  </svg>${legendeCouv("left:max(24mm,calc(var(--gouttiere) + 7mm));top:17mm")}`,
  diagonales:()=>{
    const scol=estScolaire(), an=scol?`${O.annee}–<tspan fill="#ad3a24">${String(O.annee+1).slice(-2)}</tspan>`:`${String(O.annee).slice(0,2)}<tspan fill="#ad3a24">${String(O.annee)[2]}</tspan>${String(O.annee)[3]}`;
    return `<svg class="cg-forme" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${titreSVG({x:21,y:44,l:168,t:24,couleur:"#1d1f21",poids:800,famille:"jost",ecart:2.4,ancre:"middle"})}
      <rect x="65" y="13" width="28" height="2.4" fill="#ad3a24"/><rect x="97" y="13" width="22" height="2.4" fill="#17496b"/><rect x="123" y="13" width="22" height="2.4" fill="#d9a52c"/>
      <text x="22" y="276" font-family="${POLICES.jost}" font-weight="800" font-size="${scol?36:54}" fill="#17496b" textLength="166" lengthAdjust="spacingAndGlyphs">${an}</text>
    </svg>${legendeCouv("left:0;right:0;top:50mm;text-align:center;color:#1d1f21"," · ")}`;
  },
  folklune:()=>`<svg class="cg-forme" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g transform="translate(0.9 1.1)" opacity=".85">${titreSVG({x:42,y:73,l:126,t:21,couleur:"#c2952f",poids:900,famille:"fraunces",ecart:1.2,ancre:"middle"})}</g>
    ${titreSVG({x:42,y:73,l:126,t:21,couleur:"#f8f0dc",poids:900,famille:"fraunces",ecart:1.2,ancre:"middle"})}
    ${anneeSVG(47,116,35,116,"#f8f0dc","fraunces",900,'stroke="#c2952f" stroke-width="1.1" paint-order="stroke"')}
  </svg>${legendeCouv("left:0;right:0;top:123mm;text-align:center;color:#e6d5a8"," · ")}`,
  folk:()=>`<svg class="cg-forme" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${titreSVG({x:66,y:198,l:78,t:12.5,couleur:"#1f304a",poids:900,famille:"fraunces",ecart:1,ancre:"middle"})}
    ${anneeSVG(69,222,24,72,"#c4533a","fraunces",900)}
  </svg>${legendeCouv("left:0;right:0;top:226.5mm;text-align:center;color:#2c4a38;font-size:1.9mm;letter-spacing:.2mm"," · ")}`,
  nuit:()=>`<svg class="cg-forme" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${titreSVG({x:54,y:230,l:102,t:11,couleur:"#f4e4b8",poids:600,famille:"cormorant",ecart:4,ancre:"middle"})}
    ${anneeSVG(58,263,34,94,"#e6c97a","cormorant",700)}
  </svg>${legendeCouv("left:0;right:0;top:270mm;text-align:center;color:#c8ad68;font-size:2.1mm;letter-spacing:.5mm"," · ")}`,
  foret:()=>{
    const scol=estScolaire(), an=scol?`${O.annee}–<tspan fill="#c8962e">${String(O.annee+1).slice(-2)}</tspan>`:`${String(O.annee).slice(0,2)}<tspan fill="#c8962e">${String(O.annee)[2]}</tspan>${String(O.annee)[3]}`;
    return `<svg class="cg-forme" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="44" y="200" width="122" height="29" rx="2.5" fill="#24272e"/>
      ${titreSVG({x:48,y:222,l:114,t:21,couleur:"#f8f5ec",poids:700,famille:"etroit",ecart:2,ancre:"middle"})}
      <text x="45" y="269" font-family="${POLICES.etroit}" font-weight="700" font-size="${scol?28:42}" fill="#a2441f" textLength="120" lengthAdjust="spacingAndGlyphs">${an}</text>
    </svg>${legendeCouv("left:0;right:0;top:275mm;text-align:center;color:#24272e;font-size:2.1mm;letter-spacing:.35mm"," · ")}`;
  }
};
const STYLES=[
  ["Épuré",["galets","visage"]],
  ["Artistique & Aquarelle",["aqua1","pinceau","papiers"]],
  ["Botanique",["olivier","eucalyptus"]],
  ["Géométrique",["diagonales","affiche","primaires","bauhaus","cercles","geo3","geo2","grille","soleil"]],
  ["Pop & Rétro",["popgrille","fleurs70","collage","memphis","retro"]],
  ["Illustré",["folklune","folk","nuit","foret"]],
  ["Sobre",["sobre"]],
  ["Image personnelle",["perso"]]
];

let SVG_UID=0;
function couverture(n, lazy=false){
  const [nomRaw,m1,m2]=PERIODES[O.periode], nom=nomRaw.replace(/ \(.*\)$/,""), anTxt=libAnnee();
  const titre=`<div><div class="coll">${txt(O.collection)}</div><h1 style="font-size:${Math.min(21,230/(O.titre.length+anTxt.length+1)).toFixed(1)}mm">${txt(O.titre).toUpperCase()} ${anTxt}</h1><div class="per">${nom}</div></div>`;
  const dates=`<div class="dates">${estScolaire()?`${MOIS[m1]} ${O.annee} — ${MOIS[m2]} ${O.annee+1}`:`${MOIS[m1]} — ${MOIS[m2]}`}</div>`;
  if(IMAGES_ABSENTES.has(O.couv)) return couvGeo(n,"geo3");   // le choix reste mémorisé
  const imageFixe=O.couv in IMAGES;
  const src = imageFixe ? IMAGES[O.couv] : O.couv==="perso" ? IMAGE_PERSO : "";
  if(imageFixe || O.couv==="perso"){
    if(!src) return page(n,"couverture",`${titre}<div class="fleurs vide-img">Choisissez une image<br>dans le panneau de réglages</div>${dates}`);
    const attrImg=`${imageFixe?` data-img-couv="${O.couv}"`:""}${lazy?' loading="lazy"':""}`;
    if(imageFixe || O.imgmode==="pleine") return page(n,"couv-image",`<img src="${src}" alt=""${attrImg}>${IMAGES_TEXTE[O.couv]?IMAGES_TEXTE[O.couv]():""}`);
    return page(n,"couverture",`${titre}<div class="fleurs"><img src="${src}" alt=""${attrImg}></div>${dates}`);
  }
  if(O.couv.startsWith("geo")) return couvGeo(n,O.couv);
  if(O.couv==="grille") return couvGrille(n);
  if(O.couv==="soleil") return couvSoleil(n);
  if(O.couv==="bauhaus") return couvBauhaus(n);
  if(O.couv==="olivier") return couvOlivier(n);
  if(O.couv==="eucalyptus") return couvEucalyptus(n);
  if(O.couv==="collage") return couvCollage(n);
  if(O.couv==="memphis") return couvMemphis(n);
  if(O.couv==="cercles") return couvCercles(n);
  if(O.couv==="galets") return couvGalets(n);
  if(O.couv==="affiche") return couvAffiche(n);
  if(O.couv==="pinceau") return couvPinceau(n);
  if(O.couv==="papiers") return couvPapiers(n);
  if(O.couv==="visage") return couvVisage(n);
  if(O.couv==="primaires") return couvPrimaires(n);
  if(O.couv==="fleurs70") return couvFleurs70(n);
  if(O.couv==="sobre")
    return page(n,"couverture sobre",
      `<div class="coll">${txt(O.collection)}</div>
       <div><div class="grand"${estScolaire()?' style="font-size:34mm"':""}>${libAnneeCourt()}</div><div class="filet"></div><div class="per">${txt(O.titre)} · ${nom}</div></div>
       ${dates}`);
  return couvGeo(n,"geo3");
}
const dosCouv = n => O.rappels!=="non" ? page(n,"dos orne",`${decor(n,"grand")}<span>${txt(O.collection)}</span>`)
  : page(n,"dos",`<span>${txt(O.collection)}</span>`);

/* ============ Vue du mois, pages de fin ============ */
const COLONNES = () => `--cols:${O.semaine?"7mm ":""}repeat(7,1fr)`;
const titrePeriode = () => `${PERIODES[O.periode][0].replace(/ \(.*\)$/,"")} ${libAnnee()}`;

function pageMois(n,y,m,ong=true){
  const fin=new Date(y,m+1,0), ev=evenements(y), lundis=[];
  for(let l=lundiDe(new Date(y,m,1)); l<=fin; l=plusJours(l,7)) lundis.push(new Date(l));
  let g=`<div class="mh">${O.semaine?"<span></span>":""}${["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"].map(x=>`<span>${x}</span>`).join("")}</div>`;
  lundis.forEach(l=>{
    g+=`<div class="mrow">${O.semaine?`<div class="msem">${semaineISO(l)}</div>`:""}`;
    for(let i=0;i<7;i++){
      const d=plusJours(l,i), hors=d.getMonth()!==m, k=cle(d);
      const zs=(!hors&&O.vacances)?zonesEnVac(d):[];
      const barres=zs.length?`<div class="mv"><i class="${classeVac(zs)}">${(i===0||d.getDate()===1||vacNouveau(d))?txt(libVac(d)):""}</i></div>`:"";
      const lab=hors?"":((O.feries&&ev.f[k]?`<em class="ferie">${ev.f[k]}</em>`:"")+(O.fetes&&ev.t[k]?`<em class="fete">${ev.t[k].join(" · ")}</em>`:"")+persoLab(d)+saintLab(d,ev));
      g+=`<div class="mc${hors?" hors":""}${i>4?" we":""}"><b>${hors?"":d.getDate()}</b>${lab}${barres}</div>`;
    }
    g+="</div>";
  });
  const h=page(n,"",`<div class="mois-tete"><span class="mt-nom">${MOIS[m]}</span><span class="mt-an">${y}</span></div><div class="mgrille" style="${COLONNES()}">${g}</div>`);
  return ong ? avecOnglet(h,m) : h;   // pas d'onglets sur l'année suivante : ils se confondraient
}

const lignesCase = k => Array.from({length:k},()=>`<div class="lc"><span></span></div>`).join("");
const pageGarde = n => page(n,"garde",
  `<div class="garde-tete"><div class="coll">${txt(O.collection)}</div><h2>${txt(O.titre)} ${libAnnee()}</h2><div class="g-per">${periodeCouv()}</div><div class="g-filet"></div></div>
   <div class="garde-bloc"><h4>Cet agenda appartient à</h4>
     ${["Nom & prénom","Téléphone","E-mail","Adresse","En cas de perte"].map(l=>`<div class="garde-champ"><span>${l}</span></div>`).join("")}
   </div>
   <div class="garde-notes"><h4>Notes &amp; repères</h4><div class="points f-${O.fond}"></div></div>`);
const pageObjectifs = (n,label) => page(n,"",
  `<div class="mois-tete"><span class="mt-nom">Objectifs</span><span class="mt-an">${label||titrePeriode()}</span></div>
   <div class="obj"><div class="obj-b"><h4>Priorités</h4>${lignesCase(6)}</div>
   <div class="obj-b"><h4>À ne pas oublier</h4>${lignesCase(6)}</div>
   <div class="obj-b grand"><h4>Notes</h4><div class="points f-${O.fond}"></div></div></div>`);

/* mois restants jusqu'à la fin de l'année */
function moisSuivants(){
  if(estScolaire()) return [];
  const m2=PERIODES[O.periode][2], r=[];
  for(let m=m2+1;m<=11;m++) r.push([O.annee,m]);
  return r;
}
function pageAnnee(n,moitie,y){
  return pageMois3(n,Array.from({length:6},(_,i)=>[y,moitie*6+i]));
}

/* couvertures « Géométrique » : un quart de disque, un filet, l'année en grand */
function couvGeo(n,forme){
  const [nom,m1,m2]=PERIODES[O.periode];
  return page(n,"couv-geo",
    `<svg class="cg-forme" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
       ${forme==="geo2"
         ? `<path d="M110 18.5H193.5V113A83.5 94.5 0 0 1 110 18.5Z" fill="var(--c1)"/>
            <line x1="17" y1="32" x2="100" y2="32" stroke="var(--c1)" stroke-width=".35"/>`
         : `<path d="M105 0H210V114.5A105 114.5 0 0 1 105 0Z" fill="var(--c1)"/>
            <line x1="17" y1="32.5" x2="109" y2="32.5" stroke="var(--c1)" stroke-width=".35"/>`}</svg>
     <svg class="cg-forme" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">${titreSVG({x:16,y:21,l:86,t:4.8,poids:500,ecart:2.4,couleur:"var(--c1)"})}</svg>
     <div class="cg-periode"${estScolaire()?' style="font-size:2.85mm;letter-spacing:.2mm"':""}>${periodeCouv()}</div>
     <div class="cg-an"${estScolaire()?' style="font-size:32mm"':""}>${libAnneeCourt()}</div>
     <div class="coll cv-ligne" style="right:16mm;bottom:19mm;width:68mm;text-align:right">${txt(O.collection)}</div>`);
}

/* titre ajusté à la place disponible : on écarte les lettres (sans excès) ou on réduit le corps, jamais de déformation */
const mesure=document.createElement("canvas").getContext("2d");
const POLICES={sans:"'Hanken Grotesk',system-ui,sans-serif",serif:"'Bodoni Moda','Didot',Georgia,serif",
  cormorant:"'Cormorant Garamond',Georgia,serif",fraunces:"'Fraunces',Georgia,serif",pop:"'Shrikhand','Fraunces',Georgia,serif",etroit:"'Oswald','Arial Narrow',sans-serif",
  jost:"'Jost','Hanken Grotesk',sans-serif",fredoka:"'Fredoka','Hanken Grotesk',sans-serif"};
/* chaque couverture donne à tout l'agenda : couleur principale (foncée), accent, teinte de fond, police des grands textes.
   Les couleurs restent assez soutenues pour être lues sur papier. */
const HABILLAGE={
  aqua1:["#34455c","#a0553c","#ece6d8","cormorant"],popgrille:["#1d3a8f","#b8392f","#fff0bd","sans"],diagonales:["#17496b","#ad3a24","#efe6c8","etroit"],
  affiche:["#22407a","#b5432a","#e9e4c9","etroit"],pinceau:["#34455c","#a0553c","#ece6d8","cormorant"],
  papiers:["#34455c","#9c4a33","#eee2d7","cormorant"],folklune:["#14234a","#a4472f","#f1e3c4","fraunces"],
  galets:["#3f5247","#a4543a","#f0ede2","cormorant"],visage:["#2f4a48","#8a6414","#f8f0da","cormorant"],
  primaires:["#111a3d","#c2431f","#fdeee4","sans"],fleurs70:["#16409c","#c41f68","#fff0d2","fraunces"],
  geo3:["#16283f","#a9523d","#edf0f4","serif"],geo2:["#16283f","#a9523d","#edf0f4","serif"],grille:["#1f2a37","#a94f3a","#f2eeea","serif"],
  soleil:["#1846a8","#8f6200","#fdf3d9","sans"],bauhaus:["#1d3f6e","#b8432a","#f4efdc","sans"],cercles:["#1546ad","#8f6200","#fdf3d9","sans"],
  olivier:["#3f5f58","#94654f","#f1eae3","cormorant"],eucalyptus:["#3d5a66","#94654f","#f1eae3","cormorant"],
  collage:["#1f2f47","#b3440f","#f8efe2","fraunces"],memphis:["#1f1a42","#b3306a","#eeebf8","sans"],sobre:["#16283f","#a9523d","#edf0f4","serif"],
  folk:["#2c4a38","#a4432a","#f8efdf","fraunces"],nuit:["#141c33","#846320","#f4efe0","cormorant"],
  retro:["#3b2316","#b0471c","#f8eeda","fraunces"],foret:["#24272e","#a2441f","#f2eee2","fraunces"],
  perso:["#16283f","#a9523d","#edf0f4","serif"]};
const COULEURS={marine:["#16283f","#b5604a","#edf0f4"],sauge:["#2f4a3d","#b5604a","#eef2ec"],
  terracotta:["#9c4a38","#2f4a5c","#f6ece7"],prune:["#5e3450","#4f7a6b","#f3ecf1"]};
function habillage(couv,theme){
  const [a1,a2,at,police]=HABILLAGE[IMAGES_ABSENTES.has(couv)?"geo3":couv];
  const [c1,c2,teinte]=COULEURS[theme]||[a1,a2,at];
  return `--c1:${c1};--c2:${c2};--teinte:${teinte};--serif:${POLICES[police]}`;
}
function titreSVG({x,y,l,t,couleur,poids=500,famille="sans",ecart=t*.6,ancre="start"}){
  const mot=O.titre.toUpperCase(), nb=Math.max(1,[...mot].length-1);
  mesure.font=`${poids} 100px ${POLICES[famille]}`;
  let large=mesure.measureText(mot).width*t/100, corps=t;
  if(large>l){ corps=t*l/large*.97; large=l*.97; }
  const esp=Math.max(0,Math.min(ecart,(l-large)/nb)), total=large+esp*nb;
  const gauche=ancre==="end"?x+l-total:ancre==="middle"?x+(l-total)/2:x;
  return `<text class="cg-titre" x="${gauche}" y="${y}" font-family="${POLICES[famille].replace(/"/g,"'")}" font-weight="${poids}" font-size="${corps}" letter-spacing="${esp}" fill="${couleur}">${txt(mot)}</text>`;
}
const periodeCouv=()=>{ const [nom,m1,m2]=PERIODES[O.periode], n=nom.replace(/ \(.*\)$/,""); return estScolaire()?`${n} · ${MOIS[m1]} ${O.annee} — ${MOIS[m2]} ${O.annee+1}`:`${n} · ${MOIS[m1]} — ${MOIS[m2]}`; };
const anneeSVG=(x,y,t,l,couleur,famille,poids,extra="")=>
  `<text x="${x}" y="${y}" font-family="${POLICES[famille]}" font-weight="${poids}" font-size="${estScolaire()?(t*0.62).toFixed(1):t}" fill="${couleur}" textLength="${l}" lengthAdjust="spacingAndGlyphs" ${extra}>${libAnneeCourt()}</text>`;
/* page de couverture dessinée : un SVG plein format, puis les petites lignes de texte */
const formeSVG=(n,dessin,textes,boite="0 0 210 297")=>page(n,"couv-forme",
  `<svg class="cg-forme" viewBox="${boite}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">${dessin}</svg>${textes}`);
const legendeCouv=(style,sep="<br>")=>`<div class="cv-ligne" style="${style}">${periodeCouv()}${O.collection?`${sep}<span class="coll">${txt(O.collection)}</span>`:""}</div>`;

function couvGrille(n){
  return formeSVG(n,
    `<path d="M0 148.5H105M0 223H196M0 278.5H105M34.5 148.5V297M61.5 148.5V297M105 148.5V297" stroke="var(--doux)" stroke-width=".2" fill="none"/>
     <rect x="34.5" y="148.5" width="27" height="130" fill="var(--c2)"/>
     <line x1="14" y1="240.5" x2="196" y2="240.5" stroke="var(--encre)" stroke-width=".55"/>
     ${titreSVG({x:107,y:236,l:89,t:13,couleur:"var(--c2)",ancre:"end",ecart:7})}
     ${anneeSVG(106,278.5,47,90,"var(--encre)","serif",700)}`,
    legendeCouv("left:max(17mm,calc(var(--gouttiere) + 7mm));top:17mm"));
}
function couvSoleil(n){
  return formeSVG(n,
    `<path d="M78.5 77A57 57 0 0 1 192.5 77Z" fill="#f4b728"/>
     <rect x="78.5" y="82.5" width="114" height="10.3" fill="#1846a8"/>
     ${titreSVG({x:18,y:227,l:93,t:15,couleur:"#1846a8",poids:800,ecart:7})}
     ${anneeSVG(17.5,277,62,94,"#1846a8","sans",800)}`,
    legendeCouv("left:max(17mm,calc(var(--gouttiere) + 7mm));top:17mm"));
}

/* ---- les dessins suivants sont tracés sur une grille de 864 × 1216 ---- */
const GRILLE="0 0 864 1216";
const fond=c=>`<rect width="864" height="1216" fill="${c}"/>`;

/* feuille : de sa base à sa pointe, avec une tache de couleur décalée sous le trait */
function feuilleTrait(x1,y1,x2,y2,w,couleur,ronde){
  const L=Math.hypot(x2-x1,y2-y1), a=Math.atan2(y2-y1,x2-x1)*180/Math.PI;
  const d=ronde
    ? `M0 0C${L*.08} ${-w*.75} ${L*.85} ${-w*.85} ${L} ${-w*.12}Q${L*.9} 0 ${L} ${w*.12}C${L*.85} ${w*.85} ${L*.08} ${w*.75} 0 0Z`
    : `M0 0C${L*.12} ${-w*.8} ${L*.62} ${-w*.72} ${L} 0C${L*.8} ${w*.55} ${L*.28} ${w*.85} 0 0Z`;
  return `<g transform="translate(${x1} ${y1}) rotate(${a.toFixed(1)})">
    <path d="${d}" fill="${couleur}" opacity=".88" transform="translate(-5 7) scale(1.07)"/>
    <path d="${d}M0 0Q${L*.4} ${-w*.1} ${L*.72} 0" fill="none" stroke="#33332f" stroke-width="2.2" stroke-linecap="round"/></g>`;
}
function branche(n,{cadre,tiges,feuilles,ronde,titre}){
  const sauge="#c9d8c4", bleu="#b4c9d1", menthe="#c4e4d6", t=[sauge,bleu,menthe];
  return formeSVG(n,
    `<rect x="${cadre[0]}" y="${cadre[1]}" width="${cadre[2]}" height="${cadre[3]}" fill="#eaddd1"/>
     <path d="${tiges}" fill="none" stroke="#33332f" stroke-width="2.4" stroke-linecap="round"/>
     ${feuilles.map(([x1,y1,x2,y2,w,c])=>feuilleTrait(x1,y1,x2,y2,w,t[c],ronde)).join("")}
     ${titreSVG({x:titre[0],y:titre[1],l:228,t:34,couleur:"#33332f",poids:400,ecart:15})}
     ${anneeSVG(titre[0]-3,titre[1]+105,122,222,"#33332f","cormorant",500)}`,
    legendeCouv("left:0;right:0;bottom:6mm;text-align:center"," · "),GRILLE);
}
const couvOlivier=n=>branche(n,{cadre:[179,219,508,801],titre:[214,880],
  tiges:"M557 1079C530 1010 500 900 500 800C505 720 520 640 535 560C550 480 590 380 648 262M505 700C495 620 470 575 414 537M501 800C520 730 570 680 634 632M567 690Q585 682 598 684M580 668V652M556 497V462M605 365L640 335M578 445L605 428M588 378L587 362M448 578L440 575M444 555V535M618 318L620 294",
  feuilles:[[646,262,724,150,58,2],[620,294,594,186,55,0],[587,362,520,278,56,0],[640,335,742,286,56,1],[556,462,494,370,58,1],[605,428,712,398,54,2],
    [414,537,308,478,62,0],[444,535,463,423,62,2],[440,575,361,639,52,2],[580,652,588,542,55,0],[634,632,738,564,62,2],[598,684,714,710,56,1]]});
const couvEucalyptus=n=>branche(n,{cadre:[156,187,553,865],ronde:true,titre:[198,897],
  tiges:"M555 1105C600 1010 615 920 615 830C615 700 590 590 520 470C470 370 380 300 240 245L150 225M585 600C560 520 500 440 432 447M550 535Q515 498 472 495M613 740Q600 695 560 682M618 710C645 640 670 590 690 528M647 645Q662 590 652 566M632 690Q645 645 665 636M514 460Q500 420 487 335M500 440Q510 400 508 372M455 362Q420 340 372 342M355 295Q310 270 268 297M342 285L343 258M262 250Q245 215 232 208M215 240L188 240",
  feuilles:[[150,225,92,196,44,0],[188,240,128,256,40,0],[232,208,200,130,58,0],[343,258,340,172,62,1],[268,297,200,306,52,0],[487,335,472,240,72,2],[508,372,562,324,54,2],
    [372,342,296,358,62,1],[432,447,352,424,62,2],[472,495,402,516,52,0],[690,528,724,428,74,1],[652,566,608,484,64,1],[665,636,736,608,66,1],[560,682,474,624,72,0]]});

/* bandes en diagonale, rognées par un cadre */
const bandes=(x,y,w,h,liste)=>`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${liste.map(([c1,c2,c])=>`<path d="M${c1} 0H${c2}L${c2-h} ${h}H${c1-h}Z" fill="${c}"/>`).join("")}</svg>`;
function couvBauhaus(n){
  const B="#1d3f6e",J="#e3bd58",R="#cf4f32",V="#22414b",K="#262725";
  let points="";
  for(let y=800;y<=1170;y+=17) for(let x=300+((y-800)/17%2)*8.5;x<=826;x+=17){
    if(Math.hypot(x-635,y-981)<190 && !(x>635&&y>981) && x+y<1617+180) points+=`<circle cx="${x}" cy="${y}" r="3.4"/>`;
    else if(x>300&&x<450&&y>1040&&x+y>1470) points+=`<circle cx="${x}" cy="${y}" r="3.4"/>`;
  }
  let carres="";
  for(let y=797;y<970;y+=13) for(let x=636;x<760;x+=13) if(x+y<1685) carres+=`<rect x="${x}" y="${y}" width="9" height="9"/>`;
  return formeSVG(n,
    `${fond("#f1eedb")}
     <path d="M231 41A192 191.5 0 0 0 231 424Z" fill="${B}"/><path d="M231 41C342 41 433 126 433 232H231Z" fill="${J}"/>
     <path d="M433 232C433 126 524 41 635 41V232Z" fill="${R}"/><path d="M445 232L635 41V232Z" fill="${V}"/>
     <path d="M635 41H826V232H635Z" fill="${R}"/><path d="M826 41V232H635Z" fill="${J}"/><path d="M731 41H826L731 136Z" fill="${K}"/><path d="M673 168H730V232H673Z" fill="${K}"/>
     <path d="M635 232H731A96 96 0 0 1 635 328Z" fill="${J}"/>
     <path d="M231 232H635L443 424C326 424 231 338 231 232Z" fill="${R}"/><path d="M635 232V328L539 424H443Z" fill="${J}"/>
     <path d="M250 424L313 361V424Z" fill="${V}"/><path d="M39 424L102 368V424Z" fill="${R}"/>
     ${bandes(39,424,163,186,[[0,48,R],[48,92,J],[92,136,V],[136,186,R]])}
     ${bandes(231,424,205,92,[[0,34,R],[34,68,K],[68,102,R],[102,136,K],[136,170,R],[170,206,K]])}
     <path d="M39 790L150 679L178 707L95 790Z" fill="${K}"/><path d="M95 790L178 707L231 707V742L183 790Z" fill="${J}"/><circle cx="241" cy="618" r="133" fill="${V}"/>
     <path d="M39 790H231V981H39Z" fill="${R}"/>${bandes(39,790,192,191,[[55,88,V],[100,135,J],[150,195,K]])}
     <path d="M231 790A192 191 0 0 1 423 981H231Z" fill="${B}"/><path d="M423 981A192 192 0 0 1 231 1173V981Z" fill="${K}"/>
     <path d="M231 1173A192 192 0 0 1 39 981H231Z" fill="${V}"/><path d="M108 981H143V1160Q124 1150 108 1136Z" fill="${J}"/>
     <path d="M108 981V915C115 850 165 808 231 790V862C180 870 143 920 143 981Z" fill="${K}"/>
     <path d="M231 861A123 120 0 0 1 354 981H231Z" fill="${K}"/><path d="M354 981A123 123 0 0 1 231 1104V981Z" fill="${B}"/><path d="M231 1104C163 1104 143 1050 143 981H231Z" fill="${K}"/>
     <g fill="${V}">${points}${carres}</g>
     <path d="M826 792V981H637Z" fill="${B}"/><path d="M635 981V1173C590 1173 548 1156 522 1128Z" fill="${R}"/>
     <path d="M635 981H826V1173H635Z" fill="${B}"/><path d="M635 1173C635 1067 720 981 826 981C826 1087 741 1173 635 1173Z" fill="${K}"/><path d="M826 981V1173H635C741 1173 826 1087 826 981Z" fill="${J}"/>
     <path d="M232 190C245 100 330 41 432 41V112M635 41C740 41 825 126 825 232C825 355 740 450 635 457M108 975V420C108 322 160 245 228 224M578 424H634V232H826M432 232L300 365M432 477L320 590M426 767L305 890M362 650C362 760 450 860 560 862M396 692L358 740" fill="none" stroke="${V}" stroke-width="1.6"/>
     ${titreSVG({x:437,y:601,l:388,t:118,couleur:K,poids:800,ecart:3,ancre:"middle"})}
     <text x="433" y="742" font-family="${POLICES.sans}" font-weight="800" font-size="${estScolaire()?102:160}" fill="#0c0c0b" textLength="392" lengthAdjust="spacingAndGlyphs">${estScolaire()?`${O.annee}–<tspan fill="${R}">${String(O.annee+1).slice(-2)}</tspan>`:`${String(O.annee).slice(0,2)}<tspan fill="${R}">${String(O.annee)[2]}</tspan>${String(O.annee)[3]}`}</text>`,
    legendeCouv("left:107mm;top:184.5mm;width:94mm;font-size:2.2mm;letter-spacing:.3mm;line-height:1.5"),GRILLE);
}

/* collage joyeux : formes découpées */
function fronde(x,y,angle,L,c){
  let f=`<path d="M0 0Q${L*.5} ${L*.04} ${L*.93} 0" stroke="${c}" stroke-width="${L*.045}" fill="none" stroke-linecap="round"/>`;
  const folle=(px,a,l)=>`<path transform="translate(${px} 0) rotate(${a})" d="M0 0C${l*.2} ${-l*.2} ${l*.75} ${-l*.18} ${l} 0C${l*.75} ${l*.18} ${l*.2} ${l*.2} 0 0Z" fill="${c}"/>`;
  [[.2,.46],[.4,.44],[.6,.36],[.76,.26]].forEach(([p,l])=>{ f+=folle(L*p,-46,L*l)+folle(L*p,46,L*l); });
  return `<g transform="translate(${x} ${y}) rotate(${angle})">${f}${folle(L*.85,0,L*.25)}</g>`;
}
function couvCollage(n){
  const O1="#cc4e12",J="#d6961c",B="#2a55a0",V="#2c6e4d",S="#486b55",N="#1f2f47",P="#eb9a88";
  const points=(x,y,w,h,c)=>{ let p=""; for(let j=0;j<h;j+=17) for(let i=(j/17%2)*8;i<w;i+=17) p+=`<circle cx="${x+i}" cy="${y+j}" r="3.6"/>`; return `<g fill="${c}">${p}</g>`; };
  const etoile=(x,y,r,c)=>`<path d="M${x} ${y-r}Q${x} ${y} ${x+r} ${y}Q${x} ${y} ${x} ${y+r}Q${x} ${y} ${x-r} ${y}Q${x} ${y} ${x} ${y-r}Z" fill="${c}"/>`;
  const lune=(x,y,r,c)=>`<path d="M${x} ${y-r}A${r} ${r} 0 1 0 ${x+r} ${y+r*.2}A${r*.82} ${r*.82} 0 0 1 ${x} ${y-r}Z" fill="${c}"/>`;
  const fleur=(x,y,r,c)=>[0,60,120,180,240,300].map(a=>`<ellipse cx="${x}" cy="${y-r*.6}" rx="${r*.3}" ry="${r*.62}" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join("")+`<circle cx="${x}" cy="${y}" r="${r*.3}" fill="${O1}"/>`;
  const an=String(O.annee);
  return formeSVG(n,
    `${fond("#f8f3e8")}
     <path d="M0 0H235C235 120 130 200 0 185Z" fill="${J}"/><path d="M700 0H800C760 90 840 130 864 220V260C750 230 690 120 700 0Z" fill="${P}"/>
     <path d="M415 340C425 100 755 90 765 345Z" fill="${J}"/>${points(430,355,200,140,J)}${points(500,10,150,100,J)}${points(752,335,112,220,N)}
     <path d="M218 745V400C218 175 635 175 635 400V740H560V405C560 290 303 290 303 405V745Z" fill="${O1}"/><path d="M425 742Q455 660 558 645V742Z" fill="${J}"/>
     ${fronde(405,742,-92,325,B)}${fronde(-15,35,33,330,B)}${fronde(385,40,205,150,S)}${fronde(880,175,198,235,S)}
     ${fronde(790,690,215,255,V)}${fronde(-30,790,-40,245,V)}${fronde(95,1235,-93,260,V)}${fronde(815,1235,-100,300,B)}
     <path d="M864 250L780 262L864 335Z" fill="${N}"/>${fleur(45,385,95,P)}
     <path d="M0 515C50 470 90 560 140 520S200 480 218 495M0 562C50 517 90 607 140 567S200 527 218 542" stroke="${N}" stroke-width="17" fill="none"/>
     <path d="M0 778H160M0 802H150M0 826H135M0 850H100" stroke="${P}" stroke-width="11"/>
     <path d="M864 790C790 810 745 870 735 945C790 945 830 955 864 975Z" fill="${J}"/><path d="M864 845C820 860 790 900 780 945L864 960Z" fill="${O1}"/>
     <path d="M0 910C90 930 110 1010 75 1080C150 1110 230 1100 260 1216H0Z" fill="${P}"/>
     <path d="M325 1216C340 1085 640 1085 655 1216H590C575 1150 405 1150 390 1216Z" fill="${O1}"/>
     ${points(715,640,149,150,N)}${points(270,1090,110,60,J)}
     ${etoile(340,142,22,N)}${etoile(375,335,18,N)}${etoile(182,436,17,N)}${etoile(147,322,13,N)}${etoile(128,875,17,N)}${etoile(732,715,12,O1)}${etoile(733,822,13,N)}${etoile(415,1105,10,J)}
     ${lune(185,365,26,J)}${lune(690,718,25,N)}${lune(605,1100,17,N)}
     <rect x="150" y="765" width="565" height="320" rx="30" fill="#f8f3e8"/>
     ${titreSVG({x:170,y:862,l:525,t:122,couleur:N,poids:900,famille:"fraunces",ecart:4,ancre:"middle"})}
     <text x="165" y="1062" font-family="${POLICES.fraunces}" font-weight="900" font-size="${estScolaire()?144:228}" fill="${N}" textLength="520" lengthAdjust="spacingAndGlyphs">${estScolaire()?`${O.annee}<tspan fill="${O1}">–${String(O.annee+1).slice(-2)}</tspan>`:`${an.slice(0,2)}<tspan fill="${O1}">${an.slice(2)}</tspan>`}</text>`,
    `<div style="position:absolute;left:0;right:0;bottom:4mm;display:flex;justify-content:center">${legendeCouv("position:static;background:#f8f3e8;padding:.6mm 3mm;border-radius:3mm;white-space:nowrap;font-size:2.3mm;letter-spacing:.35mm"," · ")}</div>`,GRILLE);
}

function couvCercles(n){
  const J="#f7b829", B="#1546ad", fondC="#f7f4e8";
  return formeSVG(n,
    `<rect x="0" y="-34" width="896" height="1267" fill="${fondC}"/>
     <circle cx="640" cy="254" r="175" fill="${J}"/><rect x="455" y="302" width="132" height="150" fill="${fondC}"/>
     <circle cx="456" cy="463" r="132" fill="${J}"/><rect x="587" y="242" width="90" height="358" fill="${B}"/>
     <path d="M697 600V472C766 472 821 530 821 600Z" fill="${B}"/>
     ${titreSVG({x:78,y:962,l:334,t:72,couleur:B,poids:800,ecart:5})}
     <text x="74" y="1140" font-family="${POLICES.sans}" font-weight="800" font-size="${estScolaire()?128:200}" fill="${B}" stroke="${B}" stroke-width="5" textLength="526" lengthAdjust="spacingAndGlyphs">${libAnneeCourt()}</text>`,
    legendeCouv("left:max(17mm,calc(var(--gouttiere) + 7mm));top:17mm"),"0 -34 896 1267");
}

/* pop années 80 : chaque forme est fermée, cernée de bleu nuit et doublée d'une ombre */
function couvMemphis(n){
  const N="#1f1a42", R="#fb7da6", M="#5fdcae", V="#a888d8", J="#f8e36a", F="#e8e6f1";
  const forme=(d,c)=>`<path d="${d}" fill="${N}" stroke="${N}" stroke-width="6" stroke-linejoin="round" transform="translate(7 8)"/><path d="${d}" fill="${c}" stroke="${N}" stroke-width="6" stroke-linejoin="round"/>`;
  const ruban=(d,c,e=26)=>{ const t=(coul,l,dx=0)=>`<path d="${d}" fill="none" stroke="${coul}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round" transform="translate(${dx} ${dx})"/>`; return t(N,e+11,7)+t(N,e+11)+t(c,e); };
  const gelule=(x,y,a,L,w,c1,c2)=>`<g transform="translate(${x} ${y}) rotate(${a})">${forme(`M${-L/2+w/2} ${-w/2}H${L/2-w/2}A${w/2} ${w/2} 0 0 1 ${L/2-w/2} ${w/2}H${-L/2+w/2}A${w/2} ${w/2} 0 0 1 ${-L/2+w/2} ${-w/2}Z`,c1)}<path d="M0 ${-w/2}H${L/2-w/2}A${w/2} ${w/2} 0 0 1 ${L/2-w/2} ${w/2}H0Z" fill="${c2}" stroke="${N}" stroke-width="6"/><path d="M${-L/2+w*.45} ${-w*.22}H${-w*.15}" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>`;
  const arche=(x,y,r,ep,a,c,dedans)=>{ const q=r-ep; return `<g transform="translate(${x} ${y}) rotate(${a})">${forme(`M${-r} 0A${r} ${r} 0 0 1 ${r} 0H${q}A${q} ${q} 0 0 0 ${-q} 0Z`,c)}<path d="M${-(r-ep/2)} -3A${r-ep/2} ${r-ep/2} 0 0 1 ${r-ep/2} -3" fill="none" stroke="${dedans}" stroke-width="${ep*.34}" stroke-dasharray="${dedans==="#fff"?"4 9":"none"}"/></g>`; };
  const damier=(x,y,w,h,a)=>{ let c=""; for(let j=0;j*24<h;j++) for(let i=0;i*24<w;i++) if((i+j)%2===0) c+=`<rect x="${i*24}" y="${j*24}" width="24" height="24"/>`; return `<g transform="translate(${x} ${y}) rotate(${a})"><svg width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/><g fill="${N}">${c}</g></svg><rect width="${w}" height="${h}" fill="none" stroke="${N}" stroke-width="5"/></g>`; };
  const pois=(x,y,w,h,pas,r,c)=>{ let p=""; for(let j=0;j*pas<h;j++) for(let i=0;i*pas<w;i++) p+=`<circle cx="${x+i*pas+(j%2)*pas/2}" cy="${y+j*pas}" r="${r}"/>`; return `<g fill="${c}">${p}</g>`; };
  let grille=""; for(let x=24;x<864;x+=48) grille+=`M${x} 0V1216`; for(let y=28;y<1216;y+=48) grille+=`M0 ${y}H864`;
  const confettis=[[362,186,55,N],[408,188,-60,J],[466,222,30,N],[508,262,-35,M],[532,213,15,V],[404,277,-75,J],[436,305,70,R],[457,335,-40,V],[505,336,0,V],[545,290,20,N],[568,322,-55,V],[622,333,35,R],[428,360,5,J],[450,385,-60,J],[420,440,-25,M],[392,470,-45,J],[470,482,20,R],[468,525,-60,N],[525,290,80,M],[730,474,-25,R],[795,470,-35,N],[835,445,65,"#4b4fa8"],[800,790,20,N],[828,796,35,R],[772,842,-55,J],[800,858,-30,M],[760,872,75,N],[832,852,-20,N],[52,832,50,V],[28,860,-20,R],[96,852,40,J],[385,1060,-35,N],[405,1040,60,N],[420,1093,-30,M],[655,1130,35,N],[300,955,0,"none"]]
    .map(([x,y,a,c])=>`<rect x="-17" y="-5" width="34" height="10" rx="5" fill="${c}" transform="translate(${x} ${y}) rotate(${a})"/>`).join("");
  const scol=estScolaire(), an=scol?[...`${String(O.annee).slice(-2)}/${String(O.annee+1).slice(-2)}`]:[...String(O.annee)], teintes=scol?[R,V,"#fff",M,J]:[R,V,M,J];
  const chiffres=an.map((c,i)=>{ const x=scol?176+i*102:181+i*128+(i>1?4:0), w=scol?96:120, fs=scol?176:218, t=(plein,dx)=>`<text x="${x+dx}" y="${922+dx}" font-family="${POLICES.sans}" font-weight="800" font-size="${fs}" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="${plein}" stroke="${N}" stroke-width="14" stroke-linejoin="round" paint-order="stroke">${c}</text>`; return t(N,11)+t(teintes[i],0); }).join("");
  return formeSVG(n,
    `${fond(F)}<path d="${grille}" stroke="#fff" stroke-width="3" fill="none"/>
     ${forme("M0 137A81 81 0 0 1 0 297Z",M)}${pois(14,163,60,115,40,10,"#e8e6f1")}
     ${ruban("M70 80C115 55 135 125 128 140S150 190 190 175S250 205 250 240",R)}
     <g transform="translate(265 75) rotate(-22)">${forme("M-30 -80H32V80H-30Z",M)}<path d="M-30 -80H32L-30 -22Z" fill="${V}" stroke="${N}" stroke-width="5"/><path d="M-22 70L24 24M-22 40L8 10M-2 76L24 50" stroke="#fff" stroke-width="7"/></g>
     ${gelule(442,87,-62,112,45,J,V)}${forme("M537 100L580 143L518 158Z",M)}${gelule(618,60,-24,58,25,V,V)}
     ${ruban("M662 100C690 130 705 75 735 90S785 100 808 60",J,18)}${forme("M745 145L810 124L818 150L753 171Z",J)}
     ${pois(655,155,200,150,52,16,R)}${pois(680,195,150,110,56,22,M)}
     ${ruban("M590 178L608 220L630 190L650 238L668 215L702 244",M,17)}${ruban("M728 322C750 290 765 360 800 325S790 262 852 262",V,25)}
     ${forme("M368 232L380 312L300 290Z",R)}${gelule(335,266,-45,90,38,J,M)}
     ${ruban("M45 400L90 405L78 345L130 360L122 305L180 295",M,19)}${ruban("M675 372L712 370L700 395L730 392L722 422",V,13)}${gelule(822,382,-75,45,20,M,M)}
     ${arche(258,485,92,50,-14,V,M)}${arche(562,463,93,54,12,V,J)}
     ${gelule(318,520,25,50,32,J,J)}${ruban("M133 570C140 540 165 540 183 552",M,20)}${gelule(227,547,-50,40,20,M,M)}
     ${damier(-30,505,72,96,-42)}<g transform="translate(95 515) rotate(-42)">${forme("M-48 -16H48V16H-48Z",M)}</g>
     ${pois(8,585,110,150,42,13,R)}<circle cx="137" cy="628" r="15" fill="${R}" stroke="${N}" stroke-width="4"/>
     ${gelule(62,757,-45,115,52,M,R)}
     ${ruban("M590 523L612 548L637 515L660 548L686 515L710 548L735 515L752 545L775 518",J,17)}
     ${arche(828,545,92,50,188,"#fff",M)}
     <g transform="translate(795 725)">${forme("M-26 -37L40 0L-26 38Z",V)}<path d="M-26 -37L40 0L-4 0Z" fill="${J}"/><path d="M-26 38L40 0L-4 0Z" fill="${M}"/></g>
     ${forme("M62 868L115 905L57 932Z",M)}
     ${ruban("M-10 965L25 945L45 978",R,18)}${ruban("M-10 1035L22 995L55 1030L85 1012L125 1045",M,24)}
     ${ruban("M195 1052C235 1020 285 1015 276 1048",J,18)}
     ${forme("M165 1070L228 1045C245 1090 235 1140 190 1160L135 1140Z","#fff")}${pois(168,1080,55,70,13,3,N)}
     ${gelule(132,1085,-52,150,68,J,V)}${forme("M62 1155L112 1175L72 1195Z",V)}
     ${ruban("M240 1222C262 1180 270 1215 292 1180S300 1135 335 1132",M,24)}${forme("M318 1112L356 1108L350 1148Z",M)}
     ${damier(585,995,170,68,-4)}<g transform="translate(790 975)">${arche(0,20,82,40,-30,R,R)}</g>${damier(752,1005,105,55,-24)}
     ${forme("M590 1075L722 1035L735 1118L597 1128Z",V)}${forme("M722 1035L802 1138L720 1157Z",J)}${pois(730,1085,40,65,14,3.4,"#fff")}
     ${forme("M525 1180L590 1108C615 1130 635 1180 640 1222H540Z",M)}${pois(550,1150,70,75,17,3.5,J)}${gelule(508,1152,-24,180,58,V,V)}
     ${gelule(362,1070,40,28,20,R,R)}${gelule(483,1038,-35,62,18,R,R)}
     ${confettis}
     <g transform="translate(12 7)" opacity=".9">${titreSVG({x:175,y:722,l:515,t:116,couleur:M,poids:800,ecart:4,ancre:"middle"})}</g>
     ${titreSVG({x:175,y:722,l:515,t:116,couleur:N,poids:800,ecart:4,ancre:"middle"})}
     ${chiffres}`,
    `<div style="position:absolute;left:0;right:0;top:233mm;display:flex;justify-content:center">${legendeCouv("position:static;background:#fff;color:#1f1a42;padding:.5mm 3mm;border-radius:3mm;white-space:nowrap;font-size:2.3mm;letter-spacing:.35mm"," · ")}</div>`,GRILLE);
}

/* trois mois côte à côte, une ligne par jour : pour écrire une réunion, surligner… */
/* ---- couvertures épurées et pop : toujours des formes fermées ---- */
const feuilleFine=([x1,y1,x2,y2])=>{ const L=Math.hypot(x2-x1,y2-y1), a=Math.atan2(y2-y1,x2-x1)*180/Math.PI;
  return `<path transform="translate(${x1} ${y1}) rotate(${a.toFixed(1)})" d="M0 0Q${L*.45} ${-L*.2} ${L} 0Q${L*.45} ${L*.2} 0 0ZM0 0H${L*.7}"/>`; };
const titreEpure=(x,y)=>titreSVG({x,y,l:248,t:44,couleur:"#262522",poids:400,ecart:15})+anneeSVG(x-2,y+106,128,248,"#262522","cormorant",500);
function couvGalets(n){
  const f=[[722,447,723,408],[736,422,741,390],[737,420,757,386],[739,423,763,401],[726,442,755,426],[699,487,737,470],
    [672,497,658,473],[674,480,666,446],[677,463,687,440],[676,482,691,461],[677,466,677,442],
    [690,559,703,531],[706,550,733,533],[664,573,699,570],[711,547,732,548],
    [575,628,554,596],[576,580,557,553],[575,566,567,545],[576,578,590,550],[575,556,577,533],
    [596,706,631,707],[611,699,628,663],[621,693,646,670],[625,690,650,688]];
  return formeSVG(n,
    `<rect width="864" height="1216" fill="#f9f7f1"/>
     <path d="M304 866C300 835 340 790 380 768C410 750 440 743 465 744C525 748 580 790 600 830V905C550 906 480 908 430 907C380 906 345 900 325 893C310 886 304 878 304 866Z" fill="#ca8161"/>
     <path d="M482 906C482 880 495 862 525 840C570 812 620 782 675 780C730 782 772 825 772 875C770 915 740 940 700 946C650 954 590 952 560 954C515 952 482 935 482 906Z" fill="#a4ac98"/>
     <g fill="none" stroke="#242320" stroke-width="2" stroke-linecap="round">
     <path d="M534 838C536 800 540 775 546 760C560 710 580 665 610 620C640 578 670 530 690 495C705 468 722 447 739 422M568 692C575 660 579 620 576 590V535M550 748C565 725 580 712 598 706C615 699 622 693 630 690M608 622C630 595 660 575 692 559L712 547M657 546C668 520 672 500 675 480L677 462"/>
     ${f.map(feuilleFine).join("")}</g>
     ${titreEpure(86,1024)}`,
    legendeCouv("left:max(17mm,calc(var(--gouttiere) + 7mm));top:17mm"),GRILLE);
}
function couvVisage(n){
  return formeSVG(n,
    `<rect width="864" height="1216" fill="#f7f6f0"/>
     <path d="M203 727V485C203 357 306 254 432 254S662 357 662 485V727Z" fill="#e6c17b"/>
     <path d="M251 742C251 712 300 692 375 673C440 657 520 630 575 631C600 632 613 642 613 665C612 700 590 745 550 782C510 815 460 828 410 828C320 828 251 785 251 742Z" fill="#405958"/>
     <g fill="none" stroke="#1d1c1a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
     <path d="M378 871C377 815 398 742 450 686C500 635 562 540 562 462C560 405 528 377 493 377C461 378 437 408 434 450C432 485 450 515 441 526C437 530 433 521 429 527C422 536 405 522 394 509C368 482 330 478 300 453C303 482 322 525 350 553C374 576 390 561 404 553C413 548 418 556 425 550C436 546 452 562 468 572C455 581 410 569 401 576C410 580 430 577 440 576"/>
     <path d="M463 581C440 606 394 603 391 588C393 579 406 578 420 579"/>
     <path d="M424 549C430 566 420 568 419 556C418 535 424 530 422 515C418 480 400 445 405 400C412 345 462 312 481 252C486 230 492 229 498 235C532 270 560 345 566 415C567 429 560 428 556 417C546 395 535 385 520 379"/>
     <path d="M544 434C530 448 488 446 467 433C490 417 528 414 549 427"/></g>
     ${titreEpure(108,1000)}`,
    legendeCouv("left:max(17mm,calc(var(--gouttiere) + 7mm));top:17mm"),GRILLE);
}
function couvPrimaires(n){
  const C="#ff6e48";
  return formeSVG(n,
    `<rect x="0" y="-34" width="896" height="1267" fill="#f5f3ec"/>
     <path d="M448 75C365 78 298 150 298 248C298 335 360 405 448 425Z" fill="${C}"/>
     <path d="M463 189C490 158 530 140 572 140C690 142 783 235 783 345C783 378 772 406 754 430Z" fill="${C}"/>
     <path d="M368 612L567 381" stroke="#215ce0" stroke-width="122" stroke-linecap="round"/>
     <circle cx="705" cy="554" r="122" fill="#fcd02c"/>
     ${titreSVG({x:70,y:968,l:424,t:92,couleur:"#060a1f",poids:800,ecart:3})}
     ${anneeSVG(66,1127,172,428,"#060a1f","sans",800)}`,
    legendeCouv("left:max(17mm,calc(var(--gouttiere) + 7mm));top:17mm"),"0 -34 896 1267");
}
const etoile4=(x,y,r,c)=>`<path d="M${x} ${y-r}Q${x+r*.18} ${y-r*.18} ${x+r} ${y}Q${x+r*.18} ${y+r*.18} ${x} ${y+r}Q${x-r*.18} ${y+r*.18} ${x-r} ${y}Q${x-r*.18} ${y-r*.18} ${x} ${y-r}Z" fill="${c}"/>`;
const ronds=(x,y,liste)=>liste.map(([r,c])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join("");
function couvFleurs70(n){
  const O1="#fb6a0d", B="#1450c8", P="#f42a86", J="#ffd60a", V="#10a85c", N="#171648";
  const petales=(d,r,c)=>[0,1,2,3,4,5].map(i=>{const a=(i*60-90)*Math.PI/180; return `<circle cx="${(290+d*Math.cos(a)).toFixed(1)}" cy="${(385+d*Math.sin(a)).toFixed(1)}" r="${r}" fill="${c}"/>`;}).join("");
  const bulle=(x,y,r,sens)=>`<path d="M${x+sens*r*.7} ${y-r*.7}A${r} ${r} 0 1 ${sens>0?0:1} ${x+sens*r*.95} ${y+r*.3}L${x+sens*r*1.8} ${y+r*.45}Z" fill="${B}"/><circle cx="${x-r*.35}" cy="${y-r*.35}" r="${r*.18}" fill="#fff" stroke="none"/>`;
  const vague=(y,c)=>{ const d=`M352 ${y}C410 ${y-52} 460 ${y+34} 530 ${y-8}S640 ${y-44} 690 ${y-14}`; return `<path d="${d}" fill="none" stroke="${N}" stroke-width="36" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="29" stroke-linecap="round"/>`; };
  const bras="M582 124V318M486 222H680M514 154L650 290M650 154L514 290";
  let large; mesure.font=`400 100px ${POLICES.pop}`; large=mesure.measureText(O.titre.toUpperCase()).width;
  const corps=Math.min(158,100*630/large);
  const idArc="arc70-"+(++SVG_UID);
  const mot=(c,dx,dy,trait)=>`<text font-family="${POLICES.pop.replace(/"/g,"'")}" font-size="${corps}" fill="${c}" stroke="${trait}" stroke-width="6" paint-order="stroke" text-anchor="middle" transform="translate(${dx} ${dy})"><textPath href="#${idArc}" startOffset="50%">${txt(O.titre.toUpperCase())}</textPath></text>`;
  const an=(dx,dy,fill,trait,w)=>anneeSVG(130+dx,1168+dy,205,590,fill,"pop",400,`stroke="${trait}" stroke-width="${w}" paint-order="stroke" stroke-linejoin="round"`);
  return formeSVG(n,
    `<defs><path id="${idArc}" d="M40 982Q424 887 808 982"/></defs>
     <rect x="-23" y="0" width="894" height="1264" fill="#fbfaf3"/>
     <g stroke="${N}" stroke-width="3.5" stroke-linejoin="round">
     ${ronds(805,45,[[175,P],[143,V],[115,J],[85,P]])}
     ${ronds(642,545,[[132,P],[110,V],[84,O1]])}
     ${ronds(245,195,[[72,O1]])}${ronds(340,190,[[82,O1]])}
     ${ronds(485,335,[[112,J]])}${ronds(575,405,[[78,V]])}${ronds(655,370,[[56,O1]])}
     <path d="M270 400H560Q590 400 590 430V672H270Z" fill="${J}"/>
     ${ronds(215,665,[[150,O1],[122,B],[96,V],[78,J],[50,P]])}
     <path d="M330 672C380 610 480 600 560 590C650 575 712 630 665 678C695 718 645 745 610 722C575 690 550 668 490 672Z" fill="${B}"/>
     <path d="M270 672H530A130 130 0 0 1 270 672Z" fill="${O1}"/><path d="M325 672H475A75 75 0 0 1 325 672Z" fill="${P}"/>
     <circle cx="455" cy="530" r="85" fill="${V}"/>
     ${vague(590,P)}${vague(630,J)}
     ${ronds(590,490,[[62,P],[38,O1]])}${ronds(668,500,[[44,O1]])}${ronds(722,354,[[38,J]])}
     ${petales(95,86,B)}${petales(82,60,O1)}${petales(58,40,P)}${ronds(290,385,[[36,J]])}
     <g fill="none" stroke-linecap="round"><path d="${bras}" stroke="${N}" stroke-width="40"/><path d="${bras}" stroke="${O1}" stroke-width="33"/><path d="${bras}" stroke="${J}" stroke-width="22"/></g>
     ${bulle(467,76,37,-1)}${bulle(98,247,31,1)}${bulle(610,757,28,-1)}${bulle(505,482,24,-1)}
     ${[[105,128,24,P],[160,103,17,O1],[155,160,28,J],[760,282,25,V],[120,525,28,J],[470,745,28,J],[697,740,28,O1],[750,702,19,P],[745,788,22,V]].map(e=>etoile4(...e)).join("")}
     ${[[399,98,11,J],[463,148,10,B],[447,175,6,P],[135,210,10,V],[91,369,9,P],[133,425,13,B],[100,437,7,P],[305,567,13,V],[345,567,11,P],[310,605,9,O1],[458,427,13,P],[540,760,13,V],[322,812,9,V],[513,790,6,O1]].map(([x,y,r,c])=>ronds(x,y,[[r,c]])).join("")}
     </g>
     ${mot(B,7,9,B)}${mot(O1,0,0,B)}
     ${an(8,9,B,B,14)}${an(0,0,P,J,12)}`,
    legendeCouv("left:max(18mm,calc(var(--gouttiere) + 7mm));bottom:5mm"),"-23 0 894 1264");
}

/* contour irrégulier, comme déchiré ou peint : chaque côté est redécoupé avec un écart reproductible */
function rugueux(pts,amp,c,extra=""){
  let d="", k=0;
  pts.forEach(([x,y],i)=>{ const [u,v]=pts[(i+1)%pts.length], L=Math.hypot(u-x,v-y), nb=Math.max(1,Math.round(L/9));
    for(let j=0;j<nb;j++){ k++; const t=j/nb, bruit=(Math.sin(k*12.9898)*43758.5453%1)*amp*(j?1:.3);
      d+=`${d?"L":"M"}${(x+(u-x)*t-(v-y)/L*bruit).toFixed(1)} ${(y+(v-y)*t+(u-x)/L*bruit).toFixed(1)}`; } });
  return `<path d="${d}Z" fill="${c}" ${extra}/>`;
}
const etoileTrait=(x,y,r)=>`M${x} ${y-r}V${y+r}M${x-r*.87} ${y-r/2}L${x+r*.87} ${y+r/2}M${x+r*.87} ${y-r/2}L${x-r*.87} ${y+r/2}`;
/* ce que les deux compositions peintes ont en commun : herbe au crayon, lune, étoiles, griffonnages et titres */
function croquis(){
  const f=[[578,560,527,452],[592,470,643,399],[590,440,541,343],[595,402,630,335],[590,345,565,290],[594,332,621,261],[586,300,550,238],[580,262,574,186],[584,525,613,468]];
  return `<g fill="none" stroke="#2b2a28" stroke-width="2" stroke-linecap="round">
    <path d="M555 712C565 650 580 610 578 560C575 520 590 470 592 420C596 360 580 300 576 232"/>${f.map(feuilleFine).join("")}
    <path d="M690 183C736 176 740 250 675 242C712 232 718 198 690 183Z${etoileTrait(644,199,10)}${etoileTrait(775,198,11)}${etoileTrait(694,324,13)}"/>
    <path d="M750 252L754 262H765L756 269L760 279L750 273L740 279L744 269L735 262H746Z"/>
    <path d="M421 490L433 505M431 478L449 513M446 430L469 494M716 566L806 478M732 558L812 482M728 546L780 500M440 662L500 598M446 684L512 626M456 690L496 630M450 640L488 612"/>
    <path d="M512 1120C524 1085 532 1068 522 1105C534 1075 546 1076 538 1103C550 1082 562 1084 555 1108C564 1092 574 1096 579 1108"/>
    <circle cx="243" cy="768" r="7"/><circle cx="216" cy="785" r="4"/><path d="M200 758Q208 754 216 757"/></g>
  <g fill="#2b2a28">${[[750,161,4],[482,313,7],[510,262,2.5],[520,323,2.5],[231,726,2.5],[262,757,2.5],[266,776,3],[255,793,2],[770,545,3],[800,541,4]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>
  <path d="M747 815L744 835M741 842L740 850M762 846L752 872M760 886L758 894M778 862L770 880M776 884L752 972M741 886L739 902" stroke="#2b2a28" stroke-width="4" stroke-linecap="round"/>
  ${titreSVG({x:100,y:357,l:236,t:38,couleur:"#2b2a28",poids:400,ecart:14})}
  ${anneeSVG(96,1112,180,376,"#262522","cormorant",500)}`;
}
const peinte=(n,fondC,dessin)=>formeSVG(n,`<rect x="0" y="0" width="864" height="1232" fill="${fondC}"/>${dessin}${croquis()}`,legendeCouv("left:24mm;top:17mm"),"0 5 864 1222");
function couvPinceau(n){
  const N="#3a4a60";
  return peinte(n,"#f5f2e9",
    rugueux([[246,760],[268,690],[310,640],[385,628],[470,628],[545,655],[605,705],[650,775],[668,860],[650,950],[590,1015],[500,1047],[415,1042],[335,1005],[280,940],[248,850]],4,"#c0816a")
    +rugueux([[490,790],[548,766],[590,730],[650,678],[722,625],[762,606],[772,620],[800,606],[815,624],[800,652],[808,672],[795,704],[806,714],[762,774],[690,826],[640,820],[598,826],[560,848],[506,846],[532,828],[496,824],[520,810]],9,N,'opacity=".95"')
    +rugueux([[864,316],[822,320],[782,342],[760,372],[742,380],[746,402],[714,424],[712,468],[736,492],[764,496],[784,518],[826,522],[864,512]],10,"#9dab94")
    +rugueux([[570,944],[598,912],[640,892],[678,900],[694,926],[718,946],[712,972],[722,990],[702,1004],[700,1024],[668,1048],[620,1044],[586,1030],[580,1004],[562,982]],10,"#bd8a37",'opacity=".95"')
    +`<g stroke="#2b2a28" stroke-width="2" fill="none" stroke-linecap="round"><path d="M143 807L170 815L158 832ZM158 832L206 904M170 815L220 892M164 824L213 898M147 811L152 812"/></g>`);
}
function couvPapiers(n){
  return peinte(n,"#f5f0e7",
    rugueux([[0,368],[42,372],[78,400],[118,425],[152,446],[158,482],[165,510],[148,545],[62,576],[0,566]],9,"#9dab94")
    +rugueux([[64,562],[100,520],[142,511],[188,524],[216,536],[256,566],[252,604],[232,646],[210,678],[170,694],[134,697],[96,680],[72,648],[70,610],[56,584]],10,"#bd8a37",'opacity=".95"')
    +rugueux([[864,286],[802,306],[744,362],[716,436],[684,520],[622,588],[520,642],[546,652],[520,682],[520,716],[558,722],[578,768],[645,780],[720,758],[782,700],[838,636],[864,590]],9,"#394b63")
    +rugueux([[264,1240],[261,1032],[294,985],[312,915],[330,839],[386,828],[432,812],[468,818],[546,861],[592,855],[642,864],[700,855],[752,861],[797,871],[816,925],[818,990],[801,1062],[816,1240]],7,"#b4674c")
    +`<g fill="none" stroke="#2b2a28" stroke-width="1.8" stroke-linecap="round"><path d="M633 1055C592 975 556 895 547 838C540 780 546 735 535 692C515 645 482 612 458 586C428 556 394 532 334 500M578 560C582 650 560 705 548 790M404 540L402 519M398 574L394 592"/>
      ${[[366,535,345,538],[410,545,403,516],[424,578,386,583],[482,610,455,575],[484,616,452,606],[362,514,352,502]].map(feuilleFine).join("")}
      <circle cx="405" cy="518" r="4"/><circle cx="410" cy="537" r="4"/><circle cx="396" cy="592" r="4"/><circle cx="388" cy="583" r="3"/><circle cx="333" cy="499" r="3"/></g>`);
}
function couvAffiche(n){
  const R="#c24a30", J="#d6a02e", B="#1f3d73", V="#3b573b", N="#221d1b", M='style="mix-blend-mode:multiply"';
  let hach="", quad="", bandesV="";
  for(let k=0;k<17;k++) hach+=`M578 ${360+k*22}L792 ${146+k*22}`;
  for(let k=0;k<=9;k++) quad+=`M${578+k*15.5} 585V745M578 ${585+k*17.8}H718`;
  for(let k=0;k<9;k++){ const x=73+k*40; bandesV+=`M${x-190} 1150L${x+160} 800`; }
  const idAff=++SVG_UID;
  return formeSVG(n,
    `<rect x="0" y="0" width="864" height="1232" fill="#f3f1e0"/>
     <defs><clipPath id="aff-h-${idAff}"><path d="M578 580L792 322V580Z"/></clipPath><clipPath id="aff-v-${idAff}"><path d="M73 800H251V990L92 1150H73Z"/></clipPath></defs>
     <path d="${hach}" stroke="${N}" stroke-width="2.4" clip-path="url(#aff-h-${idAff})"/>
     <path d="${quad}" stroke="${N}" stroke-width="1.8"/>
     <path d="M433 828H519V745H610V663H703V580H792V914H433Z" fill="${V}"/>
     <path d="${bandesV}" stroke="${V}" stroke-width="19" clip-path="url(#aff-v-${idAff})"/>
     <path d="M251 800C262 855 300 890 368 906C318 918 296 945 298 975C300 1012 322 1030 352 1036C398 1048 412 1095 412 1150H312C272 1122 251 1095 251 1045Z" fill="${J}"/>
     <path d="M328 626L792 126V275C755 295 722 325 692 360L420 722Z" fill="${B}"/>
     <path d="M73 799V537C73 400 185 289 325 289S578 400 578 537V828H433V537C433 478 383 428 322 428S210 478 210 537V799Z" fill="${R}" ${M}/>
     <circle cx="581" cy="364" r="114" fill="#14306b" opacity=".9"/>
     <path d="M196 277C128 270 73 318 73 380C73 440 128 478 208 470C162 455 132 422 132 376C132 332 158 296 196 277Z" fill="${J}" ${M}/>
     <path d="M121 684C152 641 207 615 268 615C357 615 428 687 428 775C428 830 401 878 360 906Z" fill="${R}" ${M}/>
     <circle cx="644" cy="172" r="51" fill="${J}"/><circle cx="322" cy="517" r="38" fill="${J}"/>
     ${titreSVG({x:76,y:241,l:440,t:196,couleur:N,poids:700,famille:"etroit",ecart:4})}
     ${anneeSVG(432,1150,262,360,N,"etroit",700)}`,
    legendeCouv("left:19mm;bottom:5mm"),"0 5 864 1222");
}

/* ============ Rappels du thème : quelques pièces tirées de la couverture, dix arrangements ============ */
const fondTheme=couv=>({aqua1:"#f5efe6",popgrille:"#ffffff",diagonales:"#f5f6ee",
  galets:"#f9f7f1",visage:"#f7f6f0",primaires:"#f5f3ec",fleurs70:"#fbfaf3",affiche:"#f3f1e0",pinceau:"#f5f2e9",papiers:"#f5f0e7",
  bauhaus:"#f1eedb",cercles:"#f7f4e8",collage:"#f8f3e8",memphis:"#e8e6f1",soleil:"#fffaee",olivier:"#fcf8f4",eucalyptus:"#f8f9f7",
  folklune:"#f8f0dc",folk:"#fcf5e1",nuit:"#f8f2e2",retro:"#f9edd1",foret:"#f8f5ec"})[IMAGES_ABSENTES.has(couv)?"geo3":couv]||"#fbfaf6";
/* déclarations CSS du fond choisi (vide pour blanc et crème) : le grisé et les lignes sont recalculés d'après ce papier */
function fondPages(couv){
  const choisi=O.papier;
  if(choisi!=="theme"&&choisi!=="soutenu"&&choisi!=="perso") return "";
  const f=choisi==="perso" ? O.fondCouleur : choisi==="soutenu" ? `color-mix(in srgb,var(--c2) 11%,${fondTheme(couv)})` : fondTheme(couv);
  const teinte=HABILLAGE[IMAGES_ABSENTES.has(couv)?"geo3":couv][2];
  const grise = choisi==="theme" && O.theme==="auto" && clarte(fondTheme(couv))-clarte(teinte)>.025 ? teinte   // la teinte de la couverture, si elle se détache
    : `color-mix(in srgb,var(--c2) ${choisi==="soutenu"?22:11}%,${f})`;
  return `;--papier:${f};--teinte:${grise};--ligne:color-mix(in srgb,var(--c1) 18%,${f})`;
}
const clarte=hex=>{ const [r,v,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255); return .2126*r+.7152*v+.0722*b; };
/* chaque pièce tient dans un carré de -5 à 5 ; c = couleur principale, c2 = accent secondaire, k = trait d'encre */
const trait=(d,c,w=.8)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const plein=(d,c,op="")=>`<path d="${d}" fill="${c}"${op?` opacity="${op}"`:""}/>`;
/* helper Memphis : forme fermée cernée d'encre avec ombre portée décalée */
const mForme=(d,c,k="#1f1a42")=>`<path d="${d}" fill="${k}" stroke="${k}" stroke-width=".55" stroke-linejoin="round" transform="translate(.6 .7)"/><path d="${d}" fill="${c}" stroke="${k}" stroke-width=".55" stroke-linejoin="round"/>`;
const PIECES={
  /* --- Botanique & Forêt (18) --- */
  feuille:(c,c2)=>plein("M-4.6 3Q-2.6 -3.8 4.8 -3.6Q2.8 3.8 -4.6 3Z",c)+trait("M-4.4 2.8Q0 .2 3.2 -2.2",c2||"#33332f",.35),
  euca:(c,c2)=>`<circle cx=".3" cy="-.2" r="3.6" fill="${c}"/>`+trait("M-4.2 3.2Q-.4 .6 2.2 -1.8",c2||"#33332f",.35),
  olive:(c,c2)=>trait("M-4.4 2.6Q-.4 -.6 4.4 -2.2M-1 .4L-2.4 2.8M1.6 -.8L2.6 1.8",c2||c,.5)+`<ellipse cx="-2.4" cy="3" rx="1.6" ry="1.1" transform="rotate(-25 -2.4 3)" fill="${c}"/><ellipse cx="2.7" cy="2" rx="1.5" ry="1" transform="rotate(20 2.7 2)" fill="${c}"/>`,
  tige:c=>trait("M-4.6 3.8Q0 1.4 4.6 -3.8M-2.2 2.4Q-3.2 0 -1.8 -1.4M.2 .6Q2.6 1.6 3.8 .6M1.8 -1Q.8 -3 2.4 -4.2",c,.55),
  herbe:c=>trait("M-2 4.6Q0 0 2.8 -4.6M-.8 2Q-2.8 .8 -3.8 -1M.4 -.4Q2.8 0 3.8 -1.6M1.4 -2.4Q0 -3.8 0 -4.6",c,.52),
  fougere:c=>trait("M0 4.6V-4.2M0 2.6L-3.2 1.2M0 2.6L3.2 1.2M0 .4L-2.8 -.8M0 .4L2.8 -.8M0 -1.6L-2.1 -2.6M0 -1.6L2.1 -2.6M0 -3.2L-1.2 -3.9M0 -3.2L1.2 -3.9",c,.65),
  sapin:c=>plein("M0 -4.8L2.6 -1.2H1.1L3.5 1.4H1.6L4.2 3.6H-4.2L-1.6 1.4H-3.5L-1.1 -1.2H-2.6Z",c)+trait("M0 3.5V4.8",c,.9),
  sapinFin:c=>plein("M0 -4.8L1.8 -1.6H.8L2.6 1H1.2L3.2 3.5H-3.2L-1.2 1H-2.6L-.8 -1.6H-1.8Z",c)+trait("M0 3.4V4.8",c,.8),
  oiseau:c=>plein("M-4.6 -.8Q-2 -3.6 0 -.8Q2 -3.6 4.6 -.8Q2.2 -1.2 0 1Q-2.2 -1.2 -4.6 -.8Z",c),
  oiseauV:c=>trait("M-4.2 .4Q-2 -2.6 0 .4Q2 -2.6 4.2 .4",c,.75),
  rameau:c=>trait("M-4.4 2.2Q0 0 4.4 -2.2",c,.5)+plein("M-2.2 1.1Q-3.2 -1.2 -1.2 -1.6Q-.6 .2 -2.2 1.1ZM.4 -.2Q-.4 -2.6 1.6 -3Q2.2 -1 .4 -.2ZM-.4 .2Q1.6 1.6 1.2 3.4Q-.8 2.6 -.4 .2ZM2.4 -1.2Q4.2 -.2 4.2 1.6Q2.4 1 2.4 -1.2Z",c),
  baies:(c,c2)=>trait("M-3 3.6Q-.4 .8 2.4 -2M-.2 .6L2.2 1.4M-1 1.6L-2.2 -1.2",c2||c,.5)+`<circle cx="2.6" cy="-2.2" r="1.4" fill="${c}"/><circle cx="2.6" cy="1.6" r="1.3" fill="${c}"/><circle cx="-2.4" cy="-1.4" r="1.3" fill="${c}"/>`,
  champi:(c,c2)=>plein("M-1.1 .4H1.1L1.5 4.4H-1.5Z",c2||"#e8dcc4")+plein("M-4.4 .8C-4.4 -3.2 -2 -4.6 0 -4.6S4.4 -3.2 4.4 .8Z",c)+`<circle cx="-1.8" cy="-1.6" r=".7" fill="#fff" opacity=".85"/><circle cx="1.5" cy="-2.2" r=".6" fill="#fff" opacity=".85"/><circle cx=".2" cy="-.5" r=".55" fill="#fff" opacity=".85"/>`,
  champiFin:(c,c2)=>trait("M0 .4Q.4 2.6 -.4 4.5",c2||c,1.3)+plein("M-3.6 .8C-3.4 -2.6 -1.4 -4.4 0 -4.4S3.4 -2.6 3.6 .8Z",c)+trait("M-3 .8H3",c2||"#fff",.35),
  tulipe:(c,c2)=>plein("M-3.6 -3.4C-3.8 1 -1.8 2.6 0 2.6S3.8 1 3.6 -3.4L1.6 -1.2L0 -4L-1.6 -1.2Z",c)+plein("M0 -2.4L1 .2L0 1.5L-1 .2Z",c2||"#ffd23a")+trait("M0 2.6V4.6",c,.65),
  clochette:(c,c2)=>trait("M-2.2 -4.2Q.6 -4.2 .6 -1.6",c2||c,.55)+plein("M.6 -2.2C-2 -2.2 -3.2 .4 -3.6 3H4.6C4.2 .4 3.2 -2.2 .6 -2.2Z",c)+`<circle cx=".6" cy="3.6" r=".9" fill="${c2||c}"/>`,
  feuilleDent:c=>plein("M-4.4 2.4Q-2.6 -1.6 -1 -1Q0 -3.8 2 -2.2Q3.8 -3.8 4.6 -1.4Q3.2 1.2 1.6 .8Q0 3.4 -2 2.2Z",c),
  bourgeon:c=>plein("M0 -4.6C2.4 -1.6 2.8 1.2 0 4.4C-2.8 1.2 -2.4 -1.6 0 -4.6Z",c),
  /* --- Fleurs & Folk (8) --- */
  fleur:(c,c2)=>[0,1,2,3,4,5].map(i=>`<circle cx="${(2.8*Math.cos(i*1.047)).toFixed(2)}" cy="${(2.8*Math.sin(i*1.047)).toFixed(2)}" r="1.9" fill="${c}"/>`).join("")+`<circle r="1.6" fill="${c2||"#ffd23a"}"/>`,
  marguerite:(c,c2)=>[0,1,2,3,4,5,6,7].map(i=>`<ellipse cx="0" cy="-2.8" rx=".95" ry="2.1" transform="rotate(${i*45})" fill="${c}"/>`).join("")+`<circle r="1.5" fill="${c2||"#f2b732"}"/>`,
  rosette:(c,c2)=>[0,45,90,135,180,225,270,315].map(a=>`<path d="M0 0L-.9 -2.8L0 -4.6L.9 -2.8Z" fill="${c}" transform="rotate(${a})"/>`).join("")+`<circle r="1.4" fill="${c2||"#fff"}"/>`,
  coeur:(c,c2)=>plein("M0 4.2C-4.8 1.2 -4.8 -3.4 -2.2 -4C-.8 -4.3 0 -3 0 -2C0 -3 .8 -4.3 2.2 -4C4.8 -3.4 4.8 1.2 0 4.2Z",c)+`<circle cy="-.4" r="1.1" fill="${c2||"#fff"}" opacity=".85"/>`,
  fleurTrait:c=>[0,60,120,180,240,300].map(a=>`<ellipse cx="0" cy="-2.5" rx="1.1" ry="2" fill="none" stroke="${c}" stroke-width=".55" transform="rotate(${a})"/>`).join("")+`<circle r="1" fill="${c}"/>`,
  palme:c=>trait("M0 4.4V-1.4M0 .2L-4 -2.4M0 .2L4 -2.4M0 -.4L-2.6 -4M0 -.4L2.6 -4M0 -.8V-4.6",c,.75),
  rinceau:c=>trait("M-4.4 2.4C-2.4 2.4 -1.6 -2.4 1 -2.4C2.8 -2.4 3.6 -.4 2.4 .8C1.4 1.6 .2 .6 .8 -.6",c,.65)+`<circle cx="-3.6" cy="-1.2" r=".8" fill="${c}"/>`,
  trefle:(c,c2)=>[0,90,180,270].map(a=>`<ellipse cx="0" cy="-2.4" rx="1.4" ry="2" fill="${c}" transform="rotate(${a})"/>`).join("")+`<circle r="1.1" fill="${c2||"#fff"}"/>`,
  /* --- Céleste & Nuit dorée (12) --- */
  lune:c=>plein("M1 -4.6A4.6 4.6 0 1 0 4.6 2.8A3.6 3.6 0 0 1 1 -4.6Z",c),
  luneTrait:c=>trait("M1 -4.4A4.4 4.4 0 1 0 4.4 2.6A3.4 3.4 0 0 1 1 -4.4Z",c,.65),
  phases:c=>`<circle r="2.2" fill="${c}"/>`+plein("M-3.6 -1.8A1.8 1.8 0 1 0 -3.6 1.8A1.4 1.4 0 0 1 -3.6 -1.8ZM3.6 -1.8A1.8 1.8 0 1 1 3.6 1.8A1.4 1.4 0 0 0 3.6 -1.8Z",c),
  soleil:c=>`<circle r="2.1" fill="${c}"/>`+[0,30,60,90,120,150,180,210,240,270,300,330].map(a=>`<line x1="0" y1="-2.9" x2="0" y2="${a%60?"-4.1":"-4.8"}" stroke="${c}" stroke-width=".55" stroke-linecap="round" transform="rotate(${a})"/>`).join(""),
  soleilOndo:(c,c2)=>`<circle r="2.2" fill="${c}"/>`+plein("M.6 -1.8A1.8 1.8 0 1 0 .6 1.8A1.3 1.3 0 0 1 .6 -1.8Z",c2||"#fff","0.8")+[0,45,90,135,180,225,270,315].map(a=>`<path d="M0 -2.7Q.6 -3.5 0 -4.7" fill="none" stroke="${c}" stroke-width=".55" stroke-linecap="round" transform="rotate(${a})"/>`).join(""),
  soleilDemi:(c,c2)=>plein("M-4.2 1.4A4.2 4.2 0 0 1 4.2 1.4Z",c)+trait("M-4.8 2.8H4.8",c2||c,.85),
  etoile:c=>etoile4(0,0,4.8,c),
  etoile5:c=>plein("M0 -4.6L1.3 -1.4L4.7 -1.2L2 1L2.9 4.4L0 2.4L-2.9 4.4L-2 1L-4.7 -1.2L-1.3 -1.4Z",c),
  etoile8:c=>etoile4(0,0,4.8,c)+`<g transform="rotate(45)">${etoile4(0,0,3.2,c)}</g>`,
  aster:c=>trait("M0 -4.2V4.2M-3.6 -2.1L3.6 2.1M3.6 -2.1L-3.6 2.1",c,.55),
  planete:(c,c2)=>`<circle r="2.2" fill="${c}"/><ellipse rx="4.6" ry="1.5" fill="none" stroke="${c2||c}" stroke-width=".6" transform="rotate(-24)"/>`,
  constell:c=>trait("M-4.2 1.6L-.6 -2.2L4 .8",c,.4)+`<circle cx="-4.2" cy="1.6" r="1.1" fill="${c}"/><circle cx="-.6" cy="-2.2" r="1.3" fill="${c}"/><circle cx="4" cy=".8" r="1" fill="${c}"/>`,
  /* --- Aquarelle, Pinceau & Organique (12) --- */
  tache:c=>plein("M-4.4 -1L-2.8 -3.6L.2 -3L2.8 -3.8L4.6 -1.2L3.6 1.2L4.2 3L.8 4L-1.8 3.2L-4 3.8L-3.6 1.2Z",c,".72"),
  lavis:(c,c2)=>plein("M-4.6 .6C-4.8 -2.4 -1.6 -4 1 -3.4C3.6 -2.8 4.8 -.8 4.4 1.6C4 3.6 .6 4.2 -2.2 3.4C-3.8 3 -4.5 2 -4.6 .6Z",c,".58")+plein("M-2.2 -1.2C-.4 -3.2 2.8 -2.4 3.6 -.2C4.2 1.6 1.8 3.2 -.6 2.4C-2.6 1.8 -3.2 0 -2.2 -1.2Z",c2||c,".45"),
  pinceau:c=>plein("M-4.8 1.6C-2.2 -.8 1.6 -2.4 4.8 -2C4.2 -.2 1.4 2 -3.8 3.4Z",c,".85")+trait("M-4.2 2.4Q.2 -.2 4.4 -1.2",c,.45),
  pinceauDoub:(c,c2)=>trait("M-4.4 2.4Q0 -1.2 4.4 -2.2",c,1.7)+trait("M-3.6 3.6Q.6 .6 4.6 -.2",c2||c,1.1),
  eclats:(c,c2)=>`<circle cx="-3.2" cy="-1.2" r="1.2" fill="${c}" opacity=".8"/><circle cx=".4" cy="-2.6" r=".8" fill="${c}"/><circle cx="2.6" cy="-.2" r="1.4" fill="${c2||c}" opacity=".75"/><circle cx="-1" cy="2.2" r=".9" fill="${c}" opacity=".7"/><circle cx="3.8" cy="2.4" r=".6" fill="${c2||c}"/>`,
  goutte:c=>plein("M0 -4.4C2.4 -1.2 3.2 1.2 2.8 2.4A2.8 2.4 0 0 1 -2.8 2.4C-3.2 1.2 -2.4 -1.2 0 -4.4Z",c,".78"),
  griffon:c=>trait("M-4.4 2.4L-2.6 -2.6L-1.4 2.4L.2 -2.8L1.4 2.2L3 -2.2L4.2 1.8",c,.48),
  papier:c=>plein("M-4.4 -2.6L-1.6 -3.4L1.4 -2.8L4.4 -3.2L4 0L4.5 2.8L1.2 3.4L-1.8 2.6L-4.4 3.2L-3.8 .2Z",c),
  galet:c=>plein("M-4.8 1.8C-4.8 -1 -1.8 -3.8 1 -3.8S4.8 -1 4.8 1.8Q4.8 3.8 0 3.8T-4.8 1.8Z",c),
  galetCreux:c=>trait("M-4.4 1.6C-4.4 -1 -1.6 -3.4 1 -3.4S4.4 -1 4.4 1.6Q4.4 3.4 0 3.4T-4.4 1.6Z",c,.65),
  oeil:c=>trait("M-4.8 0Q0 3.8 4.8 0M-4.8 0Q0 -3.4 4.8 0",c,.58)+`<circle r="1.1" fill="${c}"/>`,
  boucle:c=>trait("M-4.8 2C-2 -5.4 2 -5.4 1 -1S-1 5.4 4.8 -2",c,.58),
  /* --- Pop 70s, Memphis & Confettis (14) --- */
  zigzag:c=>trait("M-4.8 2L-2.4 -2L0 2L2.4 -2L4.8 2",c,1.15),
  zigzagDoub:(c,c2)=>trait("M-4.6 .6L-2.3 -2.4L0 .6L2.3 -2.4L4.6 .6",c,.95)+trait("M-4.6 3L-2.3 0L0 3L2.3 0L4.6 3",c2||c,.85),
  vague:c=>trait("M-4.8 0Q-2.4 -3.6 0 0T4.8 0",c,1.2),
  vagueDoub:(c,c2)=>trait("M-4.8 -1.2Q-2.4 -4.2 0 -1.2T4.8 -1.2",c,1.05)+trait("M-4.8 1.6Q-2.4 -1.4 0 1.6T4.8 1.6",c2||c,1.05),
  volute:c=>trait("M-4.4 2.4C-4.4 -2.2 -1 -4 1.8 -3.4C4.2 -2.8 4.4 .6 2.4 1.8C.6 2.8 -1.4 1.4 -.8 -.4C-.4 -1.6 1 -1.4 1.2 -.4",c,.95),
  arc:(c,c2)=>trait("M-4.4 3A4.4 4.4 0 0 1 4.4 3",c,1.1)+trait("M-2.4 3A2.4 2.4 0 0 1 2.4 3",c2||c,1),
  gelule:(c,c2)=>`<g transform="rotate(-28)">${plein("M-3.6 -1.8H0V1.8H-3.6A1.8 1.8 0 0 1 -3.6 -1.8Z",c)}${plein("M0 -1.8H3.6A1.8 1.8 0 0 1 3.6 1.8H0Z",c2||c)}${trait("M-3.6 -1.8H3.6A1.8 1.8 0 0 1 3.6 1.8H-3.6A1.8 1.8 0 0 1 -3.6 -1.8Z","#1f1a42",.55)}</g>`,
  confetti:c=>plein("M-3.8 -1.2Q0 -3.6 3.8 -1L2.6 1.6Q0 -.6 -2.8 1.4Z",c),
  serpentin:(c,c2)=>trait("M-4.4 2.4C-2.6 2.4 -2.2 -2.2 0 -2.2S2.6 2.2 4.4 2.2",c2||"#1f1a42",2.1)+trait("M-4.4 2.4C-2.6 2.4 -2.2 -2.2 0 -2.2S2.6 2.2 4.4 2.2",c,1.1),
  croix:c=>trait("M-3.2 0H3.2M0 -3.2V3.2",c,1.25),
  equerre:c=>trait("M-2.4 -3.2V2.6H3.2",c,1.35),
  fanion:(c,c2)=>plein("M-3.8 -2.8H4L1.8 0L4 2.8H-3.8Z",c)+trait("M-3.8 -2.8H4L1.8 0L4 2.8H-3.8Z",c2||"#1f1a42",.55),
  cible:(c,c2)=>`<circle r="4" fill="${c}"/><circle r="2.4" fill="${c2||"#fff"}"/><circle r="1.1" fill="${c}"/>`,
  pois:c=>`<circle cx="-2.4" cy="-1.6" r="1.1" fill="${c}"/><circle cx="1.6" cy="-2.2" r="1.1" fill="${c}"/><circle cx="-.6" cy="1.8" r="1.1" fill="${c}"/><circle cx="2.8" cy="1.4" r="1.1" fill="${c}"/>`,
  /* --- Géométrique, Bauhaus, Affiche & Sobre (16) --- */
  disque:c=>`<circle r="3.6" fill="${c}"/>`,
  anneau:c=>`<circle r="3.4" fill="none" stroke="${c}" stroke-width=".9"/>`,
  demi:c=>plein("M0 -4.4A4.4 4.4 0 0 1 0 4.4Z",c),
  demiRaye:(c,c2)=>plein("M-4.2 2A4.2 4.2 0 0 1 4.2 2Z",c)+trait("M-2.6 2L0 -1.8M-.2 2L2 -1.2M2 2L3.2 .2",c2||"#fff",.65),
  quart:c=>plein("M-3.8 3.8V-3.8A7.6 7.6 0 0 1 3.8 3.8Z",c),
  arche:c=>plein("M-3.6 4.4V-.8A3.6 3.6 0 0 1 3.6 -.8V4.4Z",c),
  pilule:c=>trait("M-2.8 2.8L2.8 -2.8",c,3.6),
  carre:c=>plein("M-3.2 -3.2H3.2V3.2H-3.2Z",c),
  carreFin:c=>`<rect x="-3.2" y="-3.2" width="6.4" height="6.4" fill="none" stroke="${c}" stroke-width=".85"/>`,
  triangle:c=>plein("M0 -4.2L4.4 3.6H-4.4Z",c),
  losange:c=>plein("M0 -4.2L3.4 0L0 4.2L-3.4 0Z",c),
  grille:c=>trait("M-3.6 -3.6V3.6M-1.2 -3.6V3.6M1.2 -3.6V3.6M3.6 -3.6V3.6M-3.6 -3.6H3.6M-3.6 -1.2H3.6M-3.6 1.2H3.6M-3.6 3.6H3.6",c,.42),
  damier:(c,c2)=>plein("M-3.6 -2.4H-1.2V0H-3.6ZM1.2 -2.4H3.6V0H1.2ZM-1.2 0H1.2V2.4H-1.2Z",c)+trait("M-3.6 -2.4H3.6V2.4H-3.6Z",c2||c,.4),
  escalier:c=>plein("M-4 3.6V1.2H-1.4V-1.2H1.4V-3.6H4V3.6Z",c),
  rayures:c=>trait("M-4.6 2L-.8 -2.8M-1.4 3L2.4 -1.8M1.8 3.8L4.6 .4",c,1.1),
  point:c=>`<circle r="1.5" fill="${c}"/>`,
  /* --- Pack dédié « Pop années 80 » (Memphis : 28 pièces fidèles cernées + ombres) --- */
  mGelule:(c,c2,k)=>`<g transform="rotate(-24)">${mForme("M-2.2 -1.7H2.2A1.7 1.7 0 0 1 2.2 1.7H-2.2A1.7 1.7 0 0 1 -2.2 -1.7Z",c,k)}<path d="M0 -1.7H2.2A1.7 1.7 0 0 1 2.2 1.7H0Z" fill="${c2}" stroke="${k}" stroke-width=".55"/>${trait("M-2.2 -.7H-.6","#fff",.55)}</g>`,
  mGeluleVert:(c,c2,k)=>`<g transform="rotate(32)">${mForme("M-2 -1.5H2A1.5 1.5 0 0 1 2 1.5H-2A1.5 1.5 0 0 1 -2 -1.5Z",c2,k)}<path d="M-1 -1.5H1V1.5H-1Z" fill="${c}" stroke="${k}" stroke-width=".5"/></g>`,
  mArche:(c,c2,k)=>mForme("M-4.2 2.4A4.2 4.2 0 0 1 4.2 2.4H2A2 2 0 0 0 -2 2.4Z",c,k)+`<path d="M-3.1 2.2A3.1 3.1 0 0 1 3.1 2.2" fill="none" stroke="#fff" stroke-width=".65" stroke-dasharray=".8 1.1"/>`,
  mArcheBi:(c,c2,k)=>mForme("M-4.2 2.6A4.2 4.2 0 0 1 4.2 2.6H2.2A2.2 2.2 0 0 0 -2.2 2.6Z",c,k)+`<path d="M-3.2 2.4A3.2 3.2 0 0 1 3.2 2.4" fill="none" stroke="${c2}" stroke-width=".85"/>`,
  mDamier:(c,c2,k)=>`<g transform="rotate(-10)"><rect x="-3.4" y="-2" width="7.2" height="4.4" fill="${k}" transform="translate(.5 .6)"/><rect x="-3.6" y="-2.2" width="7.2" height="4.4" fill="#fff" stroke="${k}" stroke-width=".55"/><path d="M-3.6 -2.2H-1.8V0H-3.6ZM0 -2.2H1.8V0H0ZM-1.8 0H0V2.2H-1.8ZM1.8 0H3.6V2.2H1.8Z" fill="${k}"/></g>`,
  mDamierDemi:(c,c2,k)=>mForme("M-4 2.2A4 4 0 0 1 4 2.2Z","#fff",k)+`<path d="M-2.2 0H0V2.2H-2.2ZM0 -1.8H2V0H0ZM2 0H3.6V2.2H2Z" fill="${c}"/><path d="M-4 2.2A4 4 0 0 1 4 2.2Z" fill="none" stroke="${k}" stroke-width=".55"/>`,
  mRuban:(c,c2,k)=>{ const d="M-4.2 1.6C-2.4 -2 -1.2 2.6 .6 -1.2S3 2.4 4.2 -1"; return `<path d="${d}" fill="none" stroke="${k}" stroke-width="2.1" stroke-linecap="round" transform="translate(.55 .6)"/><path d="${d}" fill="none" stroke="${k}" stroke-width="2.1" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="1.15" stroke-linecap="round"/>`; },
  mZigzag:(c,c2,k)=>{ const d="M-4.2 1.8L-2.1 -1.8L0 1.8L2.1 -1.8L4.2 1.8"; return `<path d="${d}" fill="none" stroke="${k}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" transform="translate(.55 .6)"/><path d="${d}" fill="none" stroke="${k}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>`; },
  mZigzagDoub:(c,c2,k)=>trait("M-4.2 .4L-2.1 -2.2L0 .4L2.1 -2.2L4.2 .4",k,1.4)+trait("M-4.2 .4L-2.1 -2.2L0 .4L2.1 -2.2L4.2 .4",c,.75)+trait("M-4.2 2.6L-2.1 0L0 2.6L2.1 0L4.2 2.6",c2,.85),
  mTriangle:(c,c2,k)=>mForme("M0 -3.8L4 3.2H-4Z",c,k),
  mTriangle3:(c,c2,k)=>mForme("M-3 -3.4L4 0L-3 3.4Z",c,k)+`<path d="M-3 -3.4L4 0L-.5 0Z" fill="${c2}"/><path d="M-3 3.4L4 0L-.5 0Z" fill="#fff" opacity=".65"/><path d="M-3 -3.4L4 0L-3 3.4Z" fill="none" stroke="${k}" stroke-width=".55" stroke-linejoin="round"/>`,
  mRectRaye:(c,c2,k)=>`<g transform="rotate(-18)">${mForme("M-2.2 -3.6H2.2V3.6H-2.2Z",c,k)}<path d="M-2.2 -3.6H2.2L-2.2 -.4Z" fill="${c2}" stroke="${k}" stroke-width=".5"/>${trait("M-1.5 2.8L1.6 -.3M-1.5 1L.3 -.8M-.1 3L1.6 1.3","#fff",.6)}</g>`,
  mDemiPois:(c,c2,k)=>mForme("M-3.8 -3.4A3.6 3.6 0 0 1 -3.8 3.4Z",c,k)+`<circle cx="-2.2" cy="-1.2" r=".6" fill="#fff"/><circle cx="-1.3" cy=".6" r=".6" fill="#fff"/><circle cx="-2.6" cy="1.8" r=".55" fill="#fff"/>`,
  mEventail:(c,c2,k)=>mForme("M-2.8 -2.8L2.8 -3.6C4 -1 3.2 2.4 .2 3.8L-3.6 2Z","#fff",k)+`<circle cx="-.6" cy="-1.2" r=".55" fill="${k}"/><circle cx="1.2" cy="-1.4" r=".55" fill="${c}"/><circle cx="-1.2" cy=".8" r=".55" fill="${c}"/><circle cx=".8" cy="1" r=".55" fill="${k}"/>`,
  mEclair:(c,c2,k)=>mForme("M.6 -4.2L-2.8 .4H-.2L-1.2 4.2L2.8 -.6H.2Z",c,k),
  mEtoilePop:(c,c2,k)=>mForme("M0 -4.2Q.9 -.9 4.2 0Q.9 .9 0 4.2Q-.9 .9 -4.2 0Q-.9 -.9 0 -4.2Z",c,k),
  mCercleOmbre:(c,c2,k)=>mForme("M3.4 0A3.4 3.4 0 1 1 -3.4 0A3.4 3.4 0 1 1 3.4 0Z",c,k)+trait("M-1.8 -1.4A2.2 2.2 0 0 1 .4 -2.2","#fff",.65),
  mAnneauPop:(c,c2,k)=>`<circle cx=".5" cy=".6" r="3" fill="none" stroke="${k}" stroke-width="1.8"/><circle r="3" fill="none" stroke="${k}" stroke-width="1.8"/><circle r="3" fill="none" stroke="${c}" stroke-width="1"/>`,
  mLosangePop:(c,c2,k)=>mForme("M0 -3.8L3.4 0L0 3.8L-3.4 0Z",c,k)+`<path d="M0 -3.8L3.4 0L0 3.8Z" fill="${c2}" opacity=".85"/><path d="M0 -3.8L3.4 0L0 3.8L-3.4 0Z" fill="none" stroke="${k}" stroke-width=".55"/>`,
  mEscalierPop:(c,c2,k)=>mForme("M-3.6 3.2V1H-1.2V-1.2H1.2V-3.4H3.6V3.2Z",c,k),
  mConfettiMix:(c,c2,k)=>`<rect x="-3.8" y="-2.2" width="2.8" height="1" rx=".5" fill="${c}" transform="rotate(-30 -2.4 -1.7)"/><rect x=".8" y="-2.8" width="2.8" height="1" rx=".5" fill="${k}" transform="rotate(28 2.2 -2.3)"/><rect x="-2.4" y="1.4" width="2.8" height="1" rx=".5" fill="${c2}" transform="rotate(42 -1 1.9)"/><rect x="1.2" y="1" width="2.6" height="1" rx=".5" fill="${c}" transform="rotate(-48 2.5 1.5)"/>`,
  mPoisPop:(c,c2,k)=>`<circle cx="-2.4" cy="-1.6" r="1.2" fill="${c}" stroke="${k}" stroke-width=".45"/><circle cx="1.6" cy="-2" r="1" fill="${c2}" stroke="${k}" stroke-width=".45"/><circle cx="-.4" cy="1.8" r="1.3" fill="${k}"/><circle cx="2.6" cy="1.4" r=".95" fill="${c}"/>`,
  mGrillePop:(c,c2,k)=>trait("M-3.2 -3.2V3.2M-1.1 -3.2V3.2M1.1 -3.2V3.2M3.2 -3.2V3.2M-3.2 -3.2H3.2M-3.2 -1.1H3.2M-3.2 1.1H3.2M-3.2 3.2H3.2",k,.42)+`<rect x=".2" y=".2" width="3.2" height="3.2" fill="${c}" stroke="${k}" stroke-width=".5"/>`,
  mVagueTri:(c,c2,k)=>trait("M-3.8 -2.2Q-1.9 -4 0 -2.2T3.8 -2.2",c,.9)+trait("M-3.8 0Q-1.9 -1.8 0 0T3.8 0",k,.9)+trait("M-3.8 2.2Q-1.9 .4 0 2.2T3.8 2.2",c2,.9),
  mCroixPop:(c,c2,k)=>{ const d="M-2.4 -2.4L2.4 2.4M2.4 -2.4L-2.4 2.4"; return `<path d="${d}" fill="none" stroke="${k}" stroke-width="2" stroke-linecap="round" transform="translate(.5 .6)"/><path d="${d}" fill="none" stroke="${k}" stroke-width="2" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="1.1" stroke-linecap="round"/>`; },
  mEquerrePop:(c,c2,k)=>mForme("M-3 -3.4H-1V1H3.2V3H-3Z",c,k),
  mDrapeauPop:(c,c2,k)=>mForme("M-3.6 -2.6H3.8L1.6 0L3.8 2.6H-3.6Z",c,k),
  mSpiralePop:(c,c2,k)=>{ const d="M-3.4 2.4C-3.4 -1.6 -.6 -3.2 1.6 -2.6C3.6 -2 3.8 .8 2 1.8C.4 2.6 -1.2 1.4 -.6 -.2C-.2 -1.2 .8 -1 1 -.2"; return `<path d="${d}" fill="none" stroke="${k}" stroke-width="1.6" stroke-linecap="round" transform="translate(.45 .5)"/><path d="${d}" fill="none" stroke="${k}" stroke-width="1.6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width=".85" stroke-linecap="round"/>`; }
};
/* pièces qui doivent rester orientées vers le haut (jamais retournées à 180°/90°) */
const DROITES=new Set(["sapin","sapinFin","champi","champiFin","tulipe","clochette","coeur","soleilDemi","escalier","arche","grille","damier","palme","oiseau","oiseauV","herbe","fougere","phases","mArche","mArcheBi","mDamierDemi","mEscalierPop","mGrillePop","mDrapeauPop","mEclair"]);
const CHARGEES=["popgrille","diagonales","fleurs70","collage","memphis","bauhaus","affiche","folklune","folk","nuit","retro","foret"];
/* chaque couverture possède son propre vocabulaire (6 à 8 pièces fidèles), sa palette et sa famille de compositions */
const MOTIFS={
  /* Aquarelles */
  aqua1:[["lavis","tige","luneTrait","aster","eclats","pinceau","etoile5","griffon"],["#bd8a37","#3a4a60","#b4674c","#8fa389"],"organique"],
  /* Pop & rétro (images) */
  popgrille:[["grille","triangle","demi","vagueDoub","zigzagDoub","fanion","rayures","anneau"],["#1d3a8f","#e8544b","#f2c938","#4ac495"],"pop"],
  diagonales:[["rayures","grille","demi","triangle","disque","escalier","pilule","carre"],["#17496b","#ad3a24","#d9a52c","#1d1f21"],"geo"],
  /* Illustré (images) */
  folklune:[["champi","lune","fougere","soleil","baies","tulipe","etoile","etoile8"],["#c9705c","#c2952f","#6f8044","#14234a"],"folk"],
  folk:[["tulipe","clochette","coeur","rosette","fleur","rameau","rinceau","baies"],["#c4533a","#3f6a49","#d99a2b","#1f304a"],"folk"],
  nuit:[["soleil","planete","phases","palme","etoile8","etoile","losange","constell"],["#b8943f","#141c33","#d4b464","#2e3a59"],"celeste"],
  retro:[["marguerite","champi","volute","vagueDoub","etoile5","feuilleDent","pois","fleur"],["#c85224","#d99a2b","#6c7c3e","#4d291a"],"pop"],
  foret:[["sapin","fougere","oiseau","soleilOndo","rameau","sapinFin","oiseauV","herbe"],["#24272e","#a2441f","#c8962e","#3d5a4a"],"folk"],
  /* Épuré & Artistique (dessinés) */
  galets:[["galet","herbe","galetCreux","feuille","boucle","point"],["#ca8161","#3b3a35","#a4ac98","#8c543e"],"epure"],
  visage:[["oeil","boucle","arche","galet","galetCreux","vague","point"],["#e6c17b","#262522","#405958","#8a6414"],"epure"],
  pinceau:[["tache","pinceau","luneTrait","aster","etoile5","tige","griffon"],["#c0816a","#3a4a60","#bd8a37","#2b2a28"],"organique"],
  papiers:[["papier","tache","herbe","baies","eclats","galetCreux","point"],["#b4674c","#394b63","#bd8a37","#9dab94"],"organique"],
  /* Botanique */
  olivier:[["feuille","olive","rameau","tige","bourgeon","point"],["#a9c3a4","#56705f","#b4c9d1","#c4a58c"],"epure"],
  eucalyptus:[["euca","rameau","tige","bourgeon","baies","point"],["#b4c9d1","#4f6b76","#c4e4d6","#c4a58c"],"epure"],
  /* Géométrique */
  affiche:[["arche","escalier","grille","rayures","disque","lune","carre"],["#c24a30","#d6a02e","#3b573b","#22407a"],"geo"],
  primaires:[["demi","pilule","disque","quart","anneau","carre"],["#ff6e48","#215ce0","#fcd02c","#111a3d"],"geo"],
  bauhaus:[["quart","demi","triangle","damier","rayures","escalier","disque","pois"],["#d04a2f","#1d3f6e","#e0b64e","#23424c"],"geo"],
  cercles:[["disque","anneau","pilule","quart","demi","point"],["#f7b829","#1546ad","#1546ad","#d4961a"],"geo"],
  soleil:[["soleilDemi","arc","disque","carre","pilule","point"],["#f4b728","#1846a8","#d89b14","#1846a8"],"geo"],
  /* Coloré */
  collage:[["fougere","arche","fleur","lune","etoile","vagueDoub","pois","quart"],["#2f6b57","#d9622b","#1f2f47","#e9b23c"],"folk"],
  memphis:[["mGelule","mGeluleVert","mArche","mArcheBi","mDamier","mDamierDemi","mRuban","mZigzag","mZigzagDoub","mTriangle","mTriangle3","mRectRaye","mDemiPois","mEventail","mEclair","mEtoilePop","mCercleOmbre","mAnneauPop","mLosangePop","mEscalierPop","mConfettiMix","mPoisPop","mGrillePop","mVagueTri","mCroixPop","mEquerrePop","mDrapeauPop","mSpiralePop"],["#fb7da6","#5fdcae","#a888d8","#f8e36a"],"pop","#1f1a42"],
  fleurs70:[["fleur","cible","etoile","vagueDoub","arc","soleil","pois"],["#f42a86","#fb6a0d","#1450c8","#10a85c"],"pop"],
  /* Minimalistes */
  geo:[["quart","disque","anneau","carreFin","losange","demi","point"],["var(--c1)","var(--c2)","var(--c1)","var(--c2)"],"epure"],
  sobre:[["losange","anneau","point","carreFin","etoile","disque"],["var(--c2)","var(--c1)","var(--c1)","var(--c2)"],"epure"]
};
/* micro-compositions aérées sur 64 × 8 (1 à 3 éléments max) : [slot, x, y, taille, angle] ; "-" = fin filet */
const COMPOS=[
  [[0,32,4,.68,0]],                                                                          // 0 : solo centré
  [["-",14,4,11],[0,32,4,.66,0],["-",39,4,11]],                                              // 1 : solo encadré de filets
  [[0,25,4,.62,-6],[1,39,4,.54,8]],                                                          // 2 : duo équilibré
  [[0,27,3.7,.66,0],[1,37,4.8,.42,14]],                                                      // 3 : héros + micro-accent bas
  [[1,22,4.4,.42,-12],[0,32,3.8,.68,0],[1,42,4.4,.42,12]],                                   // 4 : trio symétrique léger
  [[0,21,4.2,.56,-8],[1,32,3.4,.62,0],[2,43,4.3,.52,10]],                                    // 5 : trio en arche douce
  [[0,18,4,.6,0],["-",26,4,12],[1,46,4,.6,0]],                                               // 6 : duo relié par un filet
  [[0,29,4,.64,0],[1,36,2.8,.34,0],[2,40,5,.38,0]],                                          // 7 : grappe asymétrique
  [[0,22,4.8,.48,-10],[1,32,3.9,.58,0],[2,42,3.1,.48,10]],                                   // 8 : diagonale montante
  [["-",11,4,15],[0,32,4,.62,0],[1,39,2.8,.32,0],["-",44,4,9]],                              // 9 : asymétrique fileté
  [[0,24,3.4,.54,0],[1,34,4.8,.46,0],[2,43,3.5,.44,0]],                                      // 10 : rythme ondulé
  [[0,28,4,.58,-5],[1,38,4,.58,5]],                                                          // 11 : couple jumeau
  [[0,19,4.2,.52,-12],[1,30,4.5,.36,0],[2,41,3.6,.64,8]],                                    // 12 : crescendo léger
  [[0,22,3.8,.62,0],[1,35,3.2,.38,16],[2,42,4.8,.48,-12]],                                   // 13 : constellation libre
  [[0,32,4,.7,0],["-",20,4,6],["-",38,4,6]],                                                 // 14 : médaillon court
  [[0,26,4.6,.5,-8],[1,35,3.2,.62,6]]                                                        // 15 : duo décalé en hauteur
];
/* compositions un peu plus amples pour le mode généreux et le dos (96 × 8, 2 à 4 éléments très espacés) */
const COMPOS_LARGE=[
  [[0,22,4.2,.56,-6],[1,48,3.8,.66,0],[2,74,4.2,.56,6]],                                     // 0 : trio large respirant
  [["-",10,4,16],[0,36,4,.58,-6],[1,60,4,.58,6],["-",70,4,16]],                              // 1 : duo fileté ample
  [[0,18,4.3,.54,-8],[1,42,3.5,.58,6],[2,70,4.2,.62,0]],                                     // 2 : trio asymétrique
  [[0,22,4,.6,0],["-",34,4,10],[1,50,3.8,.64,0],["-",62,4,10],[2,78,4,.56,0]],               // 3 : triptyque relié
  [[0,18,4,.54,0],[1,38,4.6,.46,10],[2,58,3.5,.64,0],[3,78,4.2,.52,-8]],                     // 4 : guirlande douce 4 touches
  [[0,20,4.6,.48,-6],[1,44,3.8,.6,4],[2,72,3.6,.56,8]],                                      // 5 : vague ascendante
  [[0,26,3.8,.62,0],[1,48,4.6,.46,-8],[2,70,3.9,.6,6]],                                      // 6 : duo + écho central
  [[0,16,4,.56,-6],[1,38,4.5,.46,8],[2,60,3.6,.64,0],[3,80,4.3,.5,-8]],                      // 7 : quatre notes aérées
  [["-",14,4,14],[0,38,4,.62,-5],[1,58,4,.62,5],["-",68,4,14]],                              // 8 : couple encadré
  [[0,22,4,.56,0],[1,44,3.4,.48,8],[2,64,4.5,.5,-8],[3,80,3.9,.56,0]]                        // 9 : balancier 4 pièces
];
const FAMILLES={
  epure:[0,1,2,3,4,6,8,9,11,14,15],
  celeste:[0,1,3,4,5,6,7,9,13,14,15],
  organique:[0,2,3,5,7,8,10,12,13,15],
  folk:[1,2,3,4,5,6,8,10,12,13,14,15],
  geo:[0,1,2,4,6,8,9,11,12,14,15],
  pop:[0,2,3,5,7,8,10,11,12,13,15]
};
/* hachage déterministe 32-bit + tirage par paquets complets (deck shuffle) sans répétition proche */
const hache=(a,b=0)=>{ let x=(Math.imul(a^0x9e3779b9,2654435761)^Math.imul(b^0x85ebca6b,2246822519))>>>0; x^=x>>>16; x=Math.imul(x,2246822519)>>>0; return (x^(x>>>13))>>>0; };
let DECOR_SLOT=0;
const CACHE_DECK=new Map();
function paquetPieces(pieces,cleH,b){
  const cleD=cleH+":"+b+":"+pieces.length;
  if(CACHE_DECK.has(cleD)) return CACHE_DECK.get(cleD);
  const deck=pieces.map((p,i)=>({p,k:hache(b*131+17,cleH+i*97)})).sort((a,b)=>a.k-b.k).map(x=>x.p);
  let res=deck;
  if(b>0&&pieces.length>4){
    const m=Math.floor(pieces.length/2);
    const prev=new Set(paquetPieces(pieces,cleH,b-1).slice(-m));
    const debut=[], fin=[];
    deck.forEach(p=>(prev.has(p)?fin:debut).push(p));
    res=debut.concat(fin);
  }
  CACHE_DECK.set(cleD,res);
  return res;
}
function piocherPiece(pieces,cleH){
  const L=pieces.length, s=DECOR_SLOT++;
  return paquetPieces(pieces,cleH,Math.floor(s/L))[s%L];
}
const genereux=()=>O.rappels==="genereux" || (O.rappels==="auto" && !IMAGES_ABSENTES.has(O.couv) && CHARGEES.includes(O.couv));
/* genre : "pied" (1-3 éléments), "frise" (2-4 éléments aérés sur 96 mm), "entre" (1-2 micro-éléments), "grand" (dos) */
function decor(n,genre){
  const cle=IMAGES_ABSENTES.has(O.couv)?"geo3":O.couv;
  const cleM=MOTIFS[cle]?cle:(cle.startsWith("geo")||cle==="grille"?"geo":"sobre");
  let [pieces,couleurs,fam,encre]=MOTIFS[cleM];
  if(O.theme!=="auto"){
    couleurs=["var(--c2)","var(--c1)","color-mix(in srgb,var(--c2) 55%,#fff)","color-mix(in srgb,var(--c1) 50%,#fff)"];
    encre="var(--c1)";
  }
  const selG={pied:11,frise:23,entre:37,grand:53}[genre]||11;
  const cleH=[...cleM].reduce((s,c)=>s*31+c.charCodeAt(0),7);
  const large=genre==="frise"||genre==="grand", W=large?96:64;
  let compo;
  if(genre==="grand") compo=COMPOS_LARGE[4];
  else if(genre==="entre"){
    const minis=[0,0,2,3,11,15];   // en-têtes : 1 à 2 éléments max, très léger
    compo=COMPOS[minis[(n*5+selG)%minis.length]];
  }else if(large){
    compo=COMPOS_LARGE[(n*7+cleH)%COMPOS_LARGE.length];
  }else{
    const pool=FAMILLES[fam]||FAMILLES.epure;
    compo=COMPOS[pool[(n*7+cleH)%pool.length]];
  }
  // attribue une pièce fraîche du paquet à chaque slot distinct de la composition
  const slots={};
  compo.forEach(a=>{ if(a[0]!=="-" && !(a[0] in slots)) slots[a[0]]=piocherPiece(pieces,cleH); });
  const miroir=genre!=="grand"&&(hache(n,selG+cleH)&1);
  const echelle=genre==="entre"?.9:genre==="grand"?1.18:large?1.02:.98;
  const baseC=hache(n,selG+101)%couleurs.length;
  const dessin=compo.map((a,idx)=>{
    if(a[0]==="-"){
      const x=miroir?W-a[1]-a[3]:a[1];
      return trait(`M${x} ${a[2]}h${a[3]}`,"var(--c2)",.28);
    }
    const nom=slots[a[0]];
    const c1=couleurs[(baseC+a[0])%couleurs.length], c2=couleurs[(baseC+a[0]+1)%couleurs.length];
    const x=miroir?W-a[1]:a[1];
    const jitter=DROITES.has(nom)?0:(((hache(n*13+idx,selG)%17)-8));
    const ang=DROITES.has(nom)?0:(miroir?-a[4]:a[4])+jitter;
    const sc=(a[3]*echelle).toFixed(2);
    return `<g transform="translate(${x.toFixed(1)} ${a[2]}) rotate(${ang}) scale(${sc})">${PIECES[nom](c1,c2,encre)}</g>`;
  }).join("");
  const cls=genre==="frise"?" frise":genre==="entre"?" entre":"";
  const vb=genre==="grand"?"0 -3 96 14":`0 -2 ${W} 12`;
  return `<svg class="decor${cls}" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${dessin}</svg>`;
}
/* discrets : une petite composition en pied, et un micro-rappel en tête des pages Notes, Objectifs et Grandes cases.
   généreux : une composition aérée en pied et un seul micro-rappel par page (dans Notes à droite, dans l'en-tête sinon). */
function avecDecor(html,n){
  if(O.rappels==="non" || n===1 || /class="page \w+ (blanche|dos)/.test(html)) return html;
  const g=genereux(), libre=/<span class="sem">Notes<\/span>|<span class="mt-nom">Objectifs|<div class="mois-tete">/.test(html);
  const aNotes=g&&O.weekend!=="colonnes"&&html.includes('<div class="notes-tete">Notes');
  if(aNotes) html=html.replace('<div class="notes-tete">Notes',m=>m+decor(n,"entre"));
  else if(g||libre) html=html
    .replace(/(<div class="entete"><span class="sem">[^<]*<\/span>)/,(m,a)=>a+decor(n,"entre"))
    .replace(/(<div class="mois-tete">.*?<span class="mt-an">[^<]*<\/span>)/,(m,a)=>a+decor(n,"entre"));
  return html.replace('<div class="pied">',()=>`${decor(n,g?"frise":"pied")}<div class="pied">`);
}

function etiquetteMois(g){
  const a=g[0], b=g[g.length-1];
  return g.length===1 ? `${MOIS[a[1]]} ${a[0]}` : `${MOIS[a[1]]}${a[0]!==b[0]?" "+a[0]:""} — ${MOIS[b[1]]} ${b[0]}`;
}
function pageMois3(n,g){
  const vac=O.vacances&&g.some(([y,m])=>Array.from({length:new Date(y,m+1,0).getDate()},(_,j)=>new Date(y,m,j+1)).some(d=>zonesEnVac(d).length));
  const cols=g.map(([y,m])=>{
    const nb=new Date(y,m+1,0).getDate(), e=evenements(y);
    let lignes="";
    for(let j=1;j<=31;j++){
      if(j>nb){ lignes+='<div class="lj nul"></div>'; continue; }
      const d=new Date(y,m,j), k=cle(d), i=(d.getDay()+6)%7;
      const zs=O.vacances?zonesEnVac(d):[], barres=zs.length?`<i class="${classeVac(zs)}"></i>`:"";
      const lab=(O.feries&&e.f[k]?`<em class="ferie">${e.f[k]}</em>`:"")+(O.fetes&&e.t[k]?`<em class="fete">${e.t[k].join(" · ")}</em>`:"")+persoLab(d)+saintLab(d,e);
      lignes+=`<div class="lj${i>4?" wk":""}${O.feries&&e.f[k]?" fe":""}"><span class="lv">${barres}</span><b>${j}</b><span class="ll">${"LMMJVSD"[i]}</span><span class="lt">${zs.length&&(j===1||vacNouveau(d))?vacTexte(d):""}${lab}</span>${O.semaine&&i===0?`<span class="sm">S${semaineISO(d)}</span>`:""}</div>`;
    }
    return `<div class="lm"><div class="lm-t"><span>${MOIS[m]}</span><small>${y}</small></div>${lignes}</div>`;
  }).join("");
  return page(n,"",`<div class="entete"><span class="sem">Vue des mois</span><span class="mois">${etiquetteMois(g)}</span></div>${O.vacances&&zonesChoisies().length?`<div class="leg${vac?"":" creuse"}">${legendeVac()}</div>`:""}<div class="lms${g.length>3?" n6":""}">${cols}</div>`);
}

/* ============ Assemblage ============ */
/* une année entière, au choix : 2 pages (6 mois), 4 pages (3 mois) ou 12 pages (1 mois, grande grille) */
function vueAnnee(y,mode,c,ong=true){
  const ms=listeMoisAnnee(y);
  if(mode==="mois6") c.push(n=>pageMois3(n,ms.slice(0,6)), n=>pageMois3(n,ms.slice(6,12)));
  if(mode==="mois3") for(let i=0;i<12;i+=3) c.push(n=>pageMois3(n,ms.slice(i,i+3)));
  if(mode==="mois1") ms.forEach(([yy,m])=>c.push(n=>pageMois(n,yy,m,ong)));
}

let SECTIONS={}, SEG=[], NB=0, DEPART={};   // première page de chaque partie et tronçons successifs, pour l'aperçu ciblé
function construire(){
  const [debut,fin]=bornesPeriode();
  const c=[n=>couverture(n)];
  SECTIONS={couv:0}; SEG=[[0,"couv"]];
  const partie=nom=>{ SEG.push([c.length,nom]); if(SECTIONS[nom]===undefined) SECTIONS[nom]=c.length; };
  const carton=O.carton==="oui", blanche=n=>page(n,"blanche","");
  if(carton||O.garde){
    c.push(blanche);
    if(O.garde){ partie("garde"); c.push(n=>pageGarde(n)); }
    else c.push(n=>pageNotes(n));
  }
  const vueMois=(liste,mode,ong=true)=>{
    if(mode==="mois1") liste.forEach(([y,m])=>c.push(n=>pageMois(n,y,m,ong)));
    if(mode==="mois3") for(let i=0;i<liste.length;i+=3){ const g=liste.slice(i,i+3); c.push(n=>pageMois3(n,g)); }
  };
  if(O.anneeCour!=="aucune"){ partie("annee"); vueAnnee(O.annee,O.anneeCour,c,true); }   // toute l'année avant les mois
  DEPART.debut=c.length;
  if(O.debut!=="aucune"){
    partie("mois");
    vueMois(moisPeriode(),O.debut,true);
    if((c.length-1)%2) c.push(n=>pageNotes(n));        // garde les semaines à gauche / à droite
  }
  // une double page « objectifs + notes » : deux pages, la parité des semaines ne change pas
  const objectifs=label=>{ partie("objectifs"); c.push(n=>pageObjectifs(n,label), n=>pageNotes(n)); };
  if(O.objectifs==="une") objectifs();
  let trimestre=0;
  for(let l=lundiDe(debut); l<=fin; l=plusJours(l,7)){
    if(O.weekend==="aucun"&&plusJours(l,4)<debut) continue;
    const lu=new Date(l), ref=moisRef(lu), m=ref.getMonth(), t=Math.floor((estScolaire()?(m+4)%12:m)/3)+1;
    if(O.objectifs==="trimestre" && t!==trimestre) objectifs(`Trimestre ${t} · ${libAnnee()}`);
    trimestre=t;
    partie("semaine");
    c.push(n=>avecCoin(avecOnglet(pageGauche(n,lu),m)), n=>avecCoin(avecOnglet(pageDroite(n,lu),m)));
  }
  DEPART.fin=c.length;
  if(O.fin!=="aucune" && moisSuivants().length){ partie("finMois"); vueMois(moisSuivants(),O.fin,true); if((c.length-1)%2) c.push(n=>pageNotes(n)); }
  if(O.anneeSuiv!=="aucune"){ if((c.length+1)%2) c.push(n=>pageNotes(n)); partie("finAnnee"); vueAnnee(O.annee+1,O.anneeSuiv,c,false); }
  const annexes=annexesDates(c.length+1);
  if(annexes.length){ partie("dates"); c.push(...annexes); }
  if((c.length+(carton?2:1))%4) partie("notes");     // le complément n'appartient à aucun calendrier
  while((c.length+(carton?2:1))%4) c.push(n=>pageNotes(n));
  if(carton) c.push(blanche);
  partie("dos");
  c.push(n=>dosCouv(n));
  NB=c.length;
  DECOR_SLOT=0;
  return c.map((f,i)=>avecDecor(f(i+1),i+1));
}

/* ============ Aperçu ciblé : une double page à la fois (ou 1 page sur mobile), qui saute à ce qu'on modifie ============ */
const NOMS={couv:"Couverture",garde:"Garde",annee:"Année",mois:"Mois",objectifs:"Objectifs",semaine:"Semaines",finMois:"Mois de fin",finAnnee:"Année suivante",dates:"Dates",dos:"Dos"};
const MQ_MOB=matchMedia("(max-width:900px)");
let TOUT=false, BLOC=0, VUS=[0], REPERE={partie:"couv",decalage:0,groupe:false,page:0}, MOB_SIMPLE=true;
const estMobile=()=>MQ_MOB.matches;
const estMobileSimple=()=>estMobile()&&MOB_SIMPLE&&!TOUT;
const CALENDRIERS=["annee","mois","finMois","finAnnee"];   // montrés avec toutes leurs pages d'un coup
const blocs=()=>[...el("scene").children];
const blocDe=i=>Math.max(0,blocs().findIndex(b=>b.querySelector(`[data-i="${i}"]`)));
const partieDe=i=>SEG.filter(s=>s[0]<=i).pop()[1];
const pagesDuBloc=k=>[...blocs()[k].querySelectorAll("[data-i]")].map(p=>+p.dataset.i);
function montrer(k,i,groupe){
  const b=blocs(); BLOC=Math.max(0,Math.min(b.length-1,k));
  if(i===undefined){ const pages=pagesDuBloc(BLOC), min=Math.min(...pages); i=Math.max(...pages.filter(x=>x<min+2)); }
  i=Math.max(0,Math.min(NB-1,i));
  const simple=estMobileSimple(), p=partieDe(i);
  if(simple) BLOC=blocDe(i);
  VUS=groupe&&!TOUT&&!simple ? [...new Set([...Array(NB).keys()].filter(x=>partieDe(x)===p).map(blocDe))].sort((x,y)=>x-y) : [BLOC];
  if(groupe&&!TOUT&&!simple) BLOC=VUS[0];
  b.forEach((x,j)=>x.classList.toggle("masque",!TOUT&&!VUS.includes(j)));
  el("scene").classList.toggle("plusieurs",VUS.length>1);
  if(simple){
    document.body.dataset.mobPage="1";
    el("scene").querySelectorAll(".p-vue").forEach(x=>x.classList.remove("p-vue"));
    el("scene").querySelector(`[data-i="${i}"]`)?.classList.add("p-vue");
    el("ou").textContent=`Page ${i+1} / ${NB}`;
    el("prec").disabled=i<=0; el("suiv").disabled=i>=NB-1;
  }else{
    delete document.body.dataset.mobPage;
    const nums=VUS.flatMap(pagesDuBloc).map(x=>x+1);
    el("ou").textContent=TOUT
      ? (O.mode==="livret"?`${NB/4} feuilles A3`:`${NB} pages`)
      : `${nums.length>1?"Pages":"Page"} ${nums[0]}${nums.length>1?"–"+nums.at(-1):""} / ${NB}`;
    el("prec").disabled=TOUT||VUS[0]===0; el("suiv").disabled=TOUT||VUS[VUS.length-1]===b.length-1;
  }
  el("tout").textContent=estMobile()?(TOUT?"Aperçu":"Tout voir"):(TOUT?"Revenir à l'aperçu":"Voir tout l'agenda");
  const btnMode=el("mobPageMode");
  if(btnMode){ btnMode.textContent=MOB_SIMPLE?"Double":"1 page"; btnMode.hidden=TOUT; }
  REPERE={partie:p,decalage:Math.max(0,i-SECTIONS[p]),groupe:!!groupe,page:i};
  document.querySelectorAll("[data-partie]").forEach(x=>{
    const actif=x.dataset.partie===p;
    x.disabled=SECTIONS[x.dataset.partie]===undefined;
    if(x.dataset.partie==="dates") x.hidden=x.disabled;
    x.classList.toggle("actif",actif);
    if(actif) x.setAttribute("aria-current","page"); else x.removeAttribute("aria-current");
    if(actif&&estMobile()){
      const rail=x.parentElement, dx=x.getBoundingClientRect().left-rail.getBoundingClientRect().left;
      rail.scrollLeft+=Math.min(0,dx-3)+Math.max(0,dx+x.offsetWidth+3-rail.clientWidth);
    }
  });
  appliquerZoom();
}
function precedent(){ if(TOUT) return; if(estMobileSimple()){ if(REPERE.page>0) montrer(blocDe(REPERE.page-1),REPERE.page-1,false); } else if(VUS[0]>0) montrer(VUS[0]-1); }
function suivant(){ if(TOUT) return; if(estMobileSimple()){ if(REPERE.page<NB-1) montrer(blocDe(REPERE.page+1),REPERE.page+1,false); } else if(VUS[VUS.length-1]<blocs().length-1) montrer(VUS[VUS.length-1]+1); }
function allerPage(i){ montrer(blocDe(i),i,CALENDRIERS.includes(partieDe(i))); if(TOUT) blocs()[BLOC].scrollIntoView({block:"center"}); else window.scrollTo(0,0); }

/* calendriers : on choisit une présentation sur un dessin, la liste déroulante cachée garde la valeur */
const DESSINS=(()=>{
  const svg=d=>`<svg viewBox="0 0 30 40" aria-hidden="true">${d}</svg>`;
  const feuille='<rect x=".5" y=".5" width="29" height="39" rx="1.5"/>';
  const colonnes=n=>{ const w=24/n; let d=feuille; for(let i=0;i<n;i++){ const x=3+i*w; d+=`<path class="t" d="M${x} 6h${w-1.2}"/>`; for(let y=11;y<=35;y+=3) d+=`<path d="M${x} ${y}h${w-1.2}"/>`; } return svg(d); };
  let grille=feuille+'<path class="t" d="M3 6h14"/>';
  for(let y=12;y<=36;y+=6) grille+=`<path d="M3 ${y}h24"/>`;
  for(let x=3;x<=27;x+=4) grille+=`<path d="M${x} 12v24"/>`;
  return {aucune:svg('<rect x=".5" y=".5" width="29" height="39" rx="1.5" stroke-dasharray="2 2"/>'),mois6:colonnes(6),mois3:colonnes(3),mois1:svg(grille)};
})();
const NOM_DESSIN={aucune:"Aucun",mois6:"6 mois par page",mois3:"3 mois par page",mois1:"Grandes cases"};
const IDS_CAL=["anneeCour","debut","fin","anneeSuiv"];
function creerChoix(){
  IDS_CAL.forEach(id=>{
    const sel=el(id), d=document.createElement("div"); d.className="choix";
    d.setAttribute("role","group"); d.setAttribute("aria-labelledby",sel.parentElement.querySelector(".cal-t").id);
    const aide=sel.parentElement.querySelector(".cal-s[id]"); if(aide) d.setAttribute("aria-describedby",aide.id);
    ["aucune","mois6","mois3","mois1"].filter(v=>[...sel.options].some(o=>o.value===v)).forEach(v=>{
      const b=document.createElement("button"); b.type="button"; b.dataset.v=v;
      b.innerHTML=`${DESSINS[v]}<b>${NOM_DESSIN[v]}</b><small></small>`;
      b.addEventListener("click",e=>{ if(e.detail) b.blur(); sel.value=v; sel.dispatchEvent(new Event("change")); });
      d.append(b);
    });
    sel.after(d);
  });
}
let STATUT_VAC="Copie intégrée. Vérification des dates en cours…";
function majAvisVacances(){
  if(!O.annee) return;
  const zones=zonesChoisies(), [debut,fin]=bornesPeriode();
  const limite=zones.map(z=>VACANCES.filter(v=>v[0]===z).reduce((max,v)=>v[3]>max?v[3]:max,"")).sort()[0];
  const fm=d=>d.split("-").reverse().join("/");
  const dernierMois=estScolaire()?7:11;
  let finAffichee=plusJours(lundiDe(fin),O.weekend==="aucun"?4:6);
  if(O.anneeCour!=="aucune"||O.fin!=="aucune"||O.anneeSuiv!=="aucune"){
    const an=anneeFin()+(O.anneeSuiv==="aucune"?0:1);
    const finCalendrier=new Date(an,dernierMois+1,0);
    if(finCalendrier>finAffichee) finAffichee=finCalendrier;
  }
  let avert="";
  if(O.vacances&&zones.length&&iso(finAffichee)>limite){
    const cible=iso(debut)>limite?"Aucune date de vacances disponible pour cette période."
      :iso(fin)<=limite?"Le calendrier complémentaire est partiel.":"Les vacances ne couvrent pas toute la période.";
    avert=`${cible} Dernière date connue pour les zones choisies, le ${fm(limite)}.`;
  }
  el("avisAnnee").textContent=avert;
  el("avisAnnee").classList.toggle("alerte",!!avert);
  el("etatVac").textContent=!O.vacances?"":!zones.length?"Cochez au moins une zone pour afficher les vacances.":STATUT_VAC+" "+avert;
  el("etatVac").classList.toggle("alerte",!!avert||(O.vacances&&!zones.length));
}
function majCalendriers(){
  const [,m1,m2]=PERIODES[O.periode], scol=estScolaire();
  const anCur=libAnnee(), anNext=scol?`${O.annee+1}–${O.annee+2}`:String(O.annee+1);
  [...el("annee").options].forEach(o=>{ const a=+o.value; o.textContent=scol?`${a}–${a+1}`:String(a); });
  const plage=(a,b)=>a===b?MOIS[a]:`${MOIS[a]} → ${MOIS[b].toLowerCase()}`;
  Object.assign(NOMS,{annee:`Année ${anCur}`,mois:plage(m1,m2),finMois:m2<11?plage(m2+1,11):"Reste de l'année",finAnnee:`Année ${anNext}`});
  document.querySelectorAll("[data-partie]").forEach(b=>b.textContent=NOMS[b.dataset.partie]);
  document.querySelector('[data-partie="garde"]').hidden=!O.garde;
  el("lblCour").textContent=`Vue annuelle ${anCur}`;
  el("lblSuiv").textContent=`Vue annuelle ${anNext}`;
  const entiere=O.periode==="A"||scol, double=O.anneeCour!=="aucune";
  if(entiere&&double) NOMS.mois=`${anCur}, 2e vue`;
  document.querySelector('[data-partie="mois"]').textContent=NOMS.mois;
  el("lblDebut").textContent=!entiere?`Mois avant les semaines (${NOMS.mois})`:`Mois détaillés ${anCur} (avant les semaines)`;
  el("lblFin").textContent=`Mois après les semaines (${NOMS.finMois})`;
  const rest=moisSuivants().length;
  el("calFin").hidden=!rest;
  document.querySelector('[data-partie="finMois"]').hidden=!rest;
  el("aideDebut").textContent=!double?"Détail mois par mois juste avant les semaines":entiere?"Vue plus détaillée (utile en « Grandes cases » pour noter vos rendez-vous)."
    :O.debut!=="aucune"?"Ces mois apparaîtront aussi en détail juste avant les semaines.":"Détail mois par mois juste avant les semaines";
  el("aideFin").textContent=`Pour finir ${O.annee} en colonnes ou grandes cases après la dernière semaine`;
  majAvisVacances();
  const nb={anneeCour:12,debut:moisPeriode().length,fin:rest,anneeSuiv:12}, parPage={mois6:6,mois3:3,mois1:1};
  IDS_CAL.forEach(id=>el(id).parentElement.querySelectorAll(".choix button").forEach(b=>{
    const v=b.dataset.v, n=v==="aucune"?0:Math.ceil(nb[id]/parPage[v]);
    b.setAttribute("aria-pressed",O[id]===v);
    const notes=n&&(id==="debut"||id==="fin")&&(DEPART[id]+n-1)%2;
    b.querySelector("small").textContent=n?`${n} page${n>1?"s":""}${notes?" + Notes":""}`:"";
  }));
}

/* quelle partie montrer quand on touche un réglage, et quoi y surligner */
const VERS={annee:["couv",".couverture, .couv-geo, .couv-forme"],periode:["couv",".couverture, .couv-geo, .couv-forme"],
  couv:["couv"],imgmode:["couv"],theme:[null],papier:[null],fondCouleur:[null],titre:["couv","h1, .cg-titre"],collection:["couv",".coll"],
  mode:["couv"],carton:["couv"],imprime:["couv"],gouttiere:["semaine"],marge:["semaine"],
  debut:["mois"],anneeCour:["annee"],garde:["garde",".garde"],objectifs:["objectifs"],fin:["finMois"],anneeSuiv:["finAnnee"],
  h1:["semaine",".hcol"],h2:["semaine",".hcol"],dens:["semaine",".hcol"],demi:["semaine",".h.demi"],pause:["semaine",".h.midi"],p1:["semaine",".h.midi"],p2:["semaine",".h.midi"],
  todo:["semaine",".todo"],mini:["semaine",".mini"],weekend:["semaine",".wes, .notes"],fond:["semaine",".points"],phrase:["semaine",".citation"],rappel:["semaine",".rappel"],rappels:["semaine",".decor"],
  onglets:["semaine",".onglet"],coin:["semaine",".coin"],
  feries:["jours",".ferie"],fetes:["jours",".fete"],saints:["jours",".saint"],datesPerso:["jours",".perso-evt"],semaine:["jours",".sem, .sm, .msem"],
  vacances:["vac",".vac i, .lt .vz, .leg:not(.creuse) .vz, .mv i"],zA:["vac",".vac i, .lt .vz, .leg:not(.creuse) .vz, .mv i"],zB:["vac",".vac i, .lt .vz, .leg:not(.creuse) .vz, .mv i"],zC:["vac",".vac i, .lt .vz, .leg:not(.creuse) .vz, .mv i"],vacLettres:["vac",".vac i, .lt .vz, .leg:not(.creuse) .vz, .mv i"]};
function cibler(id){
  el("msg").textContent="";
  const v=VERS[id]; if(!v) return;
  let [partie,quoi]=v;
  const visibles=()=>blocs().filter((b,j)=>TOUT||VUS.includes(j));
  const present=()=>quoi && !TOUT && visibles().some(b=>b.querySelector(quoi));
  if(partie==="jours"||partie==="vac"){
    // on reste sur la page affichée si le réglage s'y voit, sinon première page de semaine qui le montre
    if(!present()){
      const s=SECTIONS.semaine, cible=quoi && [...el("scene").querySelectorAll("[data-i]")].filter(p=>+p.dataset.i>=s&&p.querySelector(quoi)).map(p=>+p.dataset.i).sort((a,b)=>a-b)[0];
      allerPage(cible??s);
    }
  }else if(partie){
    if(SECTIONS[partie]===undefined){ el("msg").textContent=`« ${NOMS[partie]} » : aucune page avec ce réglage.`; return; }
    else if(!(partie==="semaine"&&REPERE.partie==="semaine")) allerPage(SECTIONS[partie]);
  }
  if(estMobileSimple()&&quoi){
    // en mode 1 page mobile, bascule sur la page du bloc qui contient réellement l'élément modifié (ex. Notes/Todo/Mini à droite)
    const cur=el("scene").querySelector(`[data-i="${REPERE.page}"]`);
    if(cur&&!cur.querySelector(quoi)){
      const autre=pagesDuBloc(BLOC).find(idx=>el("scene").querySelector(`[data-i="${idx}"]`)?.querySelector(quoi));
      if(autre!==undefined) montrer(BLOC,autre,false);
    }
  }
  if(estMobile()&&document.body.dataset.mobile==="reglages") document.querySelector('[data-mob="apercu"]')?.classList.add("modif");
  const marque=visibles().flatMap(b=>quoi?[...b.querySelectorAll(quoi)]:[]);
  (marque.length?marque:TOUT?[]:visibles()).slice(0,300).forEach(x=>x.classList.add("flash"));
}

const IDS_TEXTES=["titre","collection","fondCouleur","datesPerso"];
const IDS_COCHES=["reliure","garde","semaine","feries","fetes","saints","vacances","zA","zB","zC","todo","rappel","mini","demi","pause","vacLettres","coin"];
const IDS_LISTES=["annee","periode","mode","objectifs","onglets","carton","imprime","papier","rappels","gouttiere","marge","weekend","theme","h1","h2","fond","phrase","zoom","couv","imgmode","dens","debut","fin","anneeCour","anneeSuiv","p1","p2"];

/* 420 mm = double page A4 ; 210 mm = 1 page A4 en mode mobile 1 page */
function appliquerZoom(){
  const z=el("zoom").value, mob=estMobile(), simple=estMobileSimple();
  const pw=(simple?210:420)*96/25.4, ph=297*96/25.4, ecart=mob?16:30;
  const barBas=mob?(document.querySelector(".mob-bar")?.offsetHeight||64):0;
  const W=Math.max(120,(el("scene").parentElement.clientWidth||innerWidth)-(mob?16:40));
  const H=TOUT?Infinity:Math.max(180,innerHeight-el("navvue").offsetHeight-barBas-(mob?24:60));
  const n=TOUT?1:VUS.length;
  let fit=0;
  for(let col=1;col<=Math.min(3,n);col++){
    const lig=Math.ceil(n/col);
    fit=Math.max(fit,Math.min(W/(col*pw+(col-1)*ecart),H/(lig*ph+(lig-1)*ecart)));
  }
  const zoom=z==="fit" ? Math.max(.15,Math.min(1.5,fit)) : +z;
  el("scene").style.zoom=zoom;
  el("scene").style.touchAction=mob&&zoom>fit?"pan-x pan-y pinch-zoom":"";
  if(z==="fit") el("scene").scrollLeft=0;
}
let DERNIER_MOB=estMobile();
addEventListener("resize",()=>{
  const m=estMobile();
  if(m!==DERNIER_MOB){ DERNIER_MOB=m; montrer(BLOC,REPERE.page,REPERE.groupe); }
  else if(el("zoom").value==="fit") appliquerZoom();
  if(el("galerie").open) majEchelleGalerie();
});

function lireOptions(){
  O={}; IDS_LISTES.forEach(id=>O[id]=el(id).value); IDS_COCHES.forEach(id=>O[id]=el(id).checked); IDS_TEXTES.forEach(id=>O[id]=el(id).value);
  O.annee=+O.annee; O.h1=+O.h1; O.h2=+O.h2; O.p1=+O.p1; O.p2=+O.p2;
  if(O.h2<=O.h1){ O.h2=O.h1+1; el("h2").value=O.h2; }
  if(O.p2<=O.p1){ O.p2=O.p1+1; el("p2").value=O.p2; }
}

function memoriser(){
  try{
    const {vacActif,...reglages}=O;
    localStorage.setItem("agenda-options-v2",JSON.stringify(reglages));
    el("avisStockage").textContent="";
  }catch(e){
    el("avisStockage").textContent="Enregistrement local impossible. Utilisez la sauvegarde privée dans Style → Mes réglages.";
  }
}
let AVIS_IMAGE_PERSO="";
function majFondPerso(){
  O.fondCouleur=el("fondCouleur").value;
  memoriser();
  el("habillage").textContent=`.scene,#testImpr{${habillage(O.couv,O.theme)}${fondPages(O.couv)}}`;
  el("avisFond").textContent=O.papier==="perso"&&clarte(O.fondCouleur)<.6?"Couleur foncée : ce que vous écrirez dessus se lira mal.":"";
  if(estMobile()&&document.body.dataset.mobile==="reglages") document.querySelector('[data-mob="apercu"]')?.classList.add("modif");
}

function rendre(){
  lireOptions();
  memoriser();
  document.documentElement.style.setProperty("--gouttiere",O.gouttiere);
  document.documentElement.style.setProperty("--marge",O.marge);
  el("habillage").textContent=`.scene,#testImpr{${habillage(O.couv,O.theme)}${fondPages(O.couv)}}`;
  el("zoneFond").style.display=O.papier==="perso"?"":"none";
  el("avisFond").textContent=O.papier==="perso"&&clarte(O.fondCouleur)<.6?"Couleur foncée : ce que vous écrirez dessus se lira mal.":"";
  const nu=O.papier==="creme"?"#fdfcf8":"#fff";   // « assorti » : la teinte est posée sur la scène, plus bas
  document.documentElement.style.setProperty("--papier",nu);
  document.documentElement.style.setProperty("--papier-nu",nu);
  document.body.dataset.reliure=O.reliure?O.mode:"";
  el("zoneImage").style.display = O.couv==="perso" ? "" : "none";
  const weCol=O.weekend==="colonnes";
  el("todo").disabled=weCol; el("mini").disabled=weCol;
  el("aideWe").textContent=weCol?"En mode « Colonnes », priorités/to-do et mini-calendrier sont masqués pour laisser place aux colonnes Samedi et Dimanche.":"";
  const indexerPage=(h,i)=>h.replace("<section ",`<section data-i="${i}" `);
  const p=construire().map(indexerPage), N=p.length;
  el("ouvrirGalerie").textContent=`${el("couv").selectedOptions[0].textContent} — changer…`;
  const dp=parseDatesPerso(O.datesPerso||"");
  const erreurs=dp.err?`Ligne${dp.err>1?"s":""} ${dp.erreurs.slice(0,8).join(", ")}${dp.err>8?"…":""} ignorée${dp.err>1?"s":""}. Utilisez JJ/MM ou JJ/MM/AAAA suivi du texte.`:"";
  el("avisDatesPerso").textContent=[bilanDates,erreurs].filter(Boolean).join(" ")||"Une date par ligne. JJ/MM pour chaque année, JJ/MM/AAAA pour une date unique, puis le texte.";
  el("avisDatesPerso").classList.toggle("alerte",!!dp.err);
  el("avisCouv").textContent=IMAGES_ABSENTES.has(O.couv)?"Cette image de couverture ne se charge pas ici : « Grand disque » est affichée à sa place. Votre choix est conservé."
    :O.couv in ANNEE_IMAGE?"Cette image contient déjà son texte : titre, nom et période n'y sont pas ajoutés."+((estScolaire()||ANNEE_IMAGE[O.couv]!==O.annee)?` Elle affiche « ${ANNEE_IMAGE[O.couv]} », pas ${libAnnee()}.`:"")
    :O.couv==="perso"?AVIS_IMAGE_PERSO:"";
  majCalendriers();
  let feuilles="", doubles="";
  if(O.mode==="livret"){
    for(const f of imposerLivretA3(p)){
      feuilles+=`<div class="feuille" data-face="Feuille ${f.feuille} — ${f.face}">${f.gauche}${f.droite}</div>`;
    }
    el("format-page").textContent="@page{size:A3 landscape;margin:0}";
    el("aide").textContent=`Meilleur rendu d'impression sur Chrome ou Edge : A3 paysage, échelle 100 %, sans marges, graphiques d'arrière-plan activés, recto-verso (retourner sur le bord COURT). Plier, emboîter, agrafer au pli.`
      +(N/4>16?" Attention : au-delà de 16 feuilles A3 pliées ensemble, le livret devient trop épais à agrafer — préférez un trimestre, un semestre ou le format A4 spirale.":"");
  }else{
    el("format-page").textContent="@page{size:A4 portrait;margin:0}";
    el("aide").textContent=`Meilleur rendu d'impression sur Chrome ou Edge : A4 portrait, échelle 100 %, sans marges, graphiques d'arrière-plan activés, recto-verso (bord long). La marge de reliure laisse la place de la spirale.`;
  }
  const btnTest=el("imprimerTest");
  if(btnTest){
    btnTest.classList.toggle("recommande",O.mode==="livret");
    btnTest.textContent=O.mode==="livret"?"Imprimer une feuille de test (1 feuille — conseillé en A3)":"Imprimer une feuille de test (1 feuille)";
  }
  // doubles pages telles qu'on les lit ; en livret, l'aperçu ciblé les garde et les feuilles A3 attendent l'impression à part
  if(O.mode!=="livret"||!TOUT){
    // Le livret conserve deux arbres DOM. Régénérer la couverture donne des identifiants SVG distincts.
    const apercuCouv=O.mode==="livret" ? indexerPage(couverture(1),0) : p[0];
    doubles=`<div class="double"><div class="vide"></div>${apercuCouv}</div>`;
    for(let i=1;i<N-1;i+=2) doubles+=`<div class="double">${p[i]}${p[i+1]}</div>`;
    doubles+=`<div class="double">${p[N-1]}<div class="vide"></div></div>`;
  }
  const planches=O.mode==="livret"&&!TOUT;
  el("scene").innerHTML=doubles||feuilles;
  el("planches").innerHTML=planches?feuilles:"";
  document.body.toggleAttribute("data-planches",planches);
  const sortie=el(planches?"planches":"scene");
  const carton=O.carton==="oui", choix=carton?O.imprime:"tout";
  el("zoneImprime").style.display=carton?"":"none";
  const pages=[...sortie.querySelectorAll(O.mode==="livret"?".feuille":".page")];
  if(carton){
    // les blocs « couverture » : en spirale les pages 1, 2, avant-dernière et dernière ; en livret la feuille extérieure
    const ext=O.mode==="livret"?[0,1]:[0,1,pages.length-2,pages.length-1];
    pages.forEach((b,i)=>b.classList.add(ext.includes(i)?"p-couv":"p-int"));
    el("aide").textContent+=choix==="couv"?" → Seules les couvertures sortiront : mettez le carton dans le bac, en recto-verso."
      :choix==="interieur"?" → Seul l'intérieur sortira : remettez le papier normal."
      :" Pour le carton : lancez d'abord « les couvertures seules », puis « l'intérieur seul ».";
  }
  const imprimees=carton&&choix==="couv"?pages.filter(b=>b.classList.contains("p-couv"))
    :carton&&choix==="interieur"?pages.filter(b=>b.classList.contains("p-int")):pages;
  const nbFeuilles=imprimees.length/2, format=O.mode==="livret"?"A3":"A4";
  const objet={couv:"Couvertures",interieur:"Intérieur",tout:`${N} pages`}[choix];
  el("resumeFormat").textContent=`${objet} · ${nbFeuilles} feuille${nbFeuilles>1?"s":""} ${format}${format==="A3"?" à plier":" spirale"}`;
  el("aide").textContent=el("resumeFormat").textContent+". "+el("aide").textContent;
  imprimees.at(-1)?.classList.add("p-fin");   // pas de page vide à la fin
  if(IMAGES_ABSENTES.has(O.couv)) el("aide").textContent+=" Attention : votre image de couverture ne se charge pas ici, c'est « Grand disque » qui sortira.";
  document.body.dataset.imprime=choix;
  el("avisTirage").textContent=[
    choix==="couv"?"Seules les couvertures seront imprimées.":choix==="interieur"?"Impression sans les couvertures.":"",
    choix!=="couv"&&erreurs,
    choix!=="couv"&&renvoisDates.size&&bilanDates,
    choix!=="interieur"&&el("avisCouv").textContent
  ].filter(Boolean).join(" ");
  const d=SECTIONS[REPERE.partie];
  const i=Math.min(N-1,d===undefined?REPERE.page:d+REPERE.decalage);
  montrer(blocDe(i),i,d!==undefined&&REPERE.groupe);
}

/* ============ Vacances scolaires en direct (API ouverte de l'Éducation nationale, sans clé) ============ */
const CLE_VAC="agenda-vacances-v1", TTL_VAC=7*864e5;
function vacancesValides(liste){
  const valide=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\d$/.test(x)&&iso(new Date(x+"T12:00:00"))===x;
  if(!Array.isArray(liste)||liste.length>10000||!liste.every(v=>Array.isArray(v)&&v.length===4
    &&["A","B","C"].includes(v[0])&&typeof v[1]==="string"&&v[1].trim()
    &&valide(v[2])&&valide(v[3])&&v[2]<=v[3])) return false;
  // Refuser une réponse tronquée qui ferait disparaître des périodes entières.
  return ["A","B","C"].every(z=>{
    const lignes=liste.filter(v=>v[0]===z);
    return VACANCES.filter(v=>v[0]===z&&v[3]>="2026-01-01").every(v=>
      lignes.some(x=>x[2].slice(0,7)===v[2].slice(0,7)||x[2]<=v[2]&&x[3]>=v[3]));
  });
}
async function chargerVacances(){
  let source="copie intégrée";
  try{
    const cache=JSON.parse(localStorage.getItem(CLE_VAC)||"null");
    if(cache&&Number.isFinite(cache.t)&&cache.t<=Date.now()&&vacancesValides(cache.donnees)){
      VACANCES.splice(0,VACANCES.length,...cache.donnees);
      source="copie du "+new Date(cache.t).toLocaleDateString("fr-FR");
      if(Date.now()-cache.t<TTL_VAC){
        STATUT_VAC="Éducation nationale, "+source+".";
        return;
      }
    }
  }catch(e){ /* le site reste utilisable sans stockage */ }
  const controle=new AbortController(), timer=setTimeout(()=>controle.abort(),8000);
  const out=[];
  try{
    const paris=x=>{
      if(typeof x!=="string"||!Number.isFinite(Date.parse(x))) throw new Error("date manquante");
      return new Date(x).toLocaleDateString("sv-SE",{timeZone:"Europe/Paris"});
    };
    const base="https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-calendrier-scolaire/records";
    let total;
    do{
      const r=await fetch(base+"?"+new URLSearchParams({limit:100,offset:out.length,order_by:"start_date",group_by:"description,start_date,end_date,zones",
        where:`zones in ("Zone A","Zone B","Zone C") and start_date >= date'2025-01-01'`}),{signal:controle.signal});
      if(!r.ok) throw new Error(r.status);
      const j=await r.json();
      total=j.total_count;
      if(!Number.isInteger(total)||total>10000||!Array.isArray(j.results)||!j.results.length) throw new Error("pagination");
      j.results.forEach(x=>{
        if(!["Zone A","Zone B","Zone C"].includes(x.zones)) throw new Error("zone");
        out.push([x.zones.slice(-1),x.description,paris(x.start_date),paris(x.end_date)]);
      });
    }while(out.length<total);
    if(out.length!==total||!vacancesValides(out)) throw new Error("données incomplètes");
  }catch(e){
    STATUT_VAC=`Actualisation impossible. Utilisation de la ${source}.`;
    majAvisVacances();
    return;
  }finally{clearTimeout(timer);}
  VACANCES.splice(0,VACANCES.length,...out);
  try{localStorage.setItem(CLE_VAC,JSON.stringify({t:Date.now(),donnees:out}));}catch(e){}
  STATUT_VAC="Dates actualisées depuis l’Éducation nationale.";
  rendre();
}

/* ============ Initialisation ============ */
for(let a=2026;a<=2040;a++) el("annee").add(new Option(a,a,false,a===2027));
for(const [k,v] of Object.entries(PERIODES)) el("periode").add(new Option(v[0],k,false,k==="A"));
for(let h=5;h<=11;h++) el("h1").add(new Option(h+" h",h,false,h===8));
for(let h=17;h<=23;h++) el("h2").add(new Option(h+" h",h,false,h===19));
for(let h=11;h<=13;h++) el("p1").add(new Option(h+" h",h,false,h===12));
for(let h=13;h<=15;h++) el("p2").add(new Option(h+" h",h,false,h===13));
const remplacees={marine:"geo3",geo:"geo3",fleurs:"olivier",img2026:"geo3",img2027:"geo3",aqua2:"aqua1",aqua3:"aqua1",aqua4:"aqua1",confettis:"popgrille",vagues:"retro"};   // couvertures retirées
function migrer(s){
  if(Object.hasOwn(remplacees,s.couv)) s={...s,couv:remplacees[s.couv]};
  if(s.rappels==="oui") s={...s,rappels:"auto"};
  if(s.rappels===undefined) s={...s,rappels:"auto",papier:s.papier==="creme"?"creme":"theme"};   // réglages d'avant les fonds assortis, où « Blanc » était la valeur d'office
  return s;
}
function appliquer(s){
  if(!s) return;
  s=migrer(s);
  IDS_LISTES.forEach(id=>{ if(s[id]!=null && [...el(id).options].some(o=>o.value===String(s[id]))) el(id).value=s[id]; });
  IDS_COCHES.forEach(id=>{ if(typeof s[id]==="boolean") el(id).checked=s[id]; });
  IDS_TEXTES.forEach(id=>{ if(typeof s[id]==="string") el(id).value=s[id]; });
}
try{
  const s=JSON.parse(localStorage.getItem("agenda-options-v2")||"null");
  if(s&&s.theme==="marine"&&!localStorage.getItem("agenda-maj-habillage")) s.theme="auto";   // « Marine » était la valeur d'office
  if(s&&s.onglets==="non"&&!localStorage.getItem("agenda-maj-reperes")) s.onglets="marge";   // une seule fois : un « Aucun » choisi ensuite est gardé
  appliquer(s);
  localStorage.setItem("agenda-maj-reperes","1");
  localStorage.setItem("agenda-maj-habillage","1");
}catch(e){}

/* réglages nommés */
const CLE_PRESETS="agenda-reglages-nommes";
const estObjet=x=>typeof x==="object"&&x!==null&&!Array.isArray(x);
const lirePresets=()=>{ try{ const o=JSON.parse(localStorage.getItem(CLE_PRESETS)||"{}"); return estObjet(o)?o:{}; }catch(e){ return {}; } };
function ecrirePresets(profils){
  try{
    localStorage.setItem(CLE_PRESETS,JSON.stringify(profils));
    return true;
  }catch(e){
    alert("Impossible d’enregistrer ces profils dans ce navigateur. Vérifiez l’espace disponible.");
    return false;
  }
}
function majPresets(choix){
  const l=lirePresets(), sel=el("preset");
  el("annulerProfil").hidden=true;
  sel.replaceChildren(new Option("— Aucun choisi —",""));
  Object.keys(l).forEach(n=>sel.add(new Option(n,n)));
  sel.value=choix&&Object.hasOwn(l,choix)?choix:"";
}
el("preset").addEventListener("change",e=>{ const l=lirePresets(), n=e.target.value; if(n&&Object.hasOwn(l,n)){ appliquer(l[n]); rendre(); } });
el("presSave").addEventListener("click",()=>{
  const n=(prompt("Nom de ces réglages (ex. : Agenda travail)")||"").trim();
  if(!n) return;
  const l=lirePresets();
  if(Object.hasOwn(l,n) && !confirm(`« ${n} » existe déjà. Le remplacer ?`)) return;
  if(n.length>100) return alert("Choisissez un nom de 100 caractères au maximum.");
  synchroniser(); lireOptions();
  if(ecrirePresets({...l,[n]:O})) majPresets(n);
});
el("presDel").addEventListener("click",()=>{
  const n=el("preset").value; if(!n) return alert("Choisissez d'abord des réglages dans la liste.");
  if(!confirm(`Supprimer les réglages « ${n} » ? Cette action est définitive.`)) return;
  const l=lirePresets(); delete l[n]; if(ecrirePresets(l)) majPresets();
});
const track=(nom,data)=>{ try{ window.umami?.track?.(nom,data); }catch(e){} };
const MAX_JSON=8*1024*1024;
function modelePartage(options){
  const partage={};
  for(const id of [...IDS_LISTES,...IDS_COCHES,"fondCouleur"]) if(Object.hasOwn(options,id)) partage[id]=options[id];
  if(partage.couv==="perso") partage.couv="geo3";
  // Ne jamais transmettre un tirage partiel à la personne qui ouvre le modèle.
  partage.imprime="tout";
  return partage;
}
function exporter(prive){
  synchroniser(); lireOptions();
  const fichier=prive?{version:1,type:"sauvegarde",courant:O,enregistres:lirePresets()}
    :{version:1,type:"modele",courant:modelePartage(O)};
  const blob=new Blob([JSON.stringify(fichier)],{type:"application/json"});
  if(blob.size>MAX_JSON) return alert("Fichier trop volumineux. Réduisez le nombre de profils ou la longueur des textes.");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download=prive?"agenda-sauvegarde-privee.json":"agenda-modele.json";
  a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  track("export-json",{type:fichier.type});
}
function validerReglages(s){
  const erreur=()=>{throw new Error("Un réglage est inconnu ou invalide. Vérifiez le fichier.");};
  if(!estObjet(s)||!Object.keys(s).length) erreur();
  const champs=[...IDS_LISTES,...IDS_COCHES,...IDS_TEXTES];
  if(!Object.keys(s).some(k=>champs.includes(k))) erreur();
  const propres={};
  for(const [k,v] of Object.entries(migrer(s))){
    if(k==="vacActif") continue; // ancienne information temporaire de rendu
    if(IDS_LISTES.includes(k)){
      if(!["string","number"].includes(typeof v)||![...el(k).options].some(o=>o.value===String(v))) erreur();
    }else if(IDS_COCHES.includes(k)){
      if(typeof v!=="boolean") erreur();
    }else if(IDS_TEXTES.includes(k)){
      if(typeof v!=="string"||(el(k).maxLength>=0&&v.length>el(k).maxLength)) erreur();
      if(k==="fondCouleur"&&!/^#[a-f\d]{6}$/i.test(v)) erreur();
    }else erreur();
    propres[k]=v;
  }
  return propres;
}
function preparerImport(d,locaux){
  if(!estObjet(d)||("version" in d&&d.version!==1)||("type" in d&&!["modele","sauvegarde"].includes(d.type)))
    throw new Error("Format ou version de fichier non reconnu.");
  const modele=d.type==="modele";
  let courant="courant" in d?validerReglages(d.courant):null;
  if(modele){
    if(!courant||"enregistres" in d) throw new Error("Modèle invalide.");
    courant=modelePartage(courant);
  }
  const ajouts=d.enregistres===undefined?{}:d.enregistres;
  if(!estObjet(ajouts)||(!courant&&!Object.keys(ajouts).length)) throw new Error("Ce fichier ne contient aucun réglage utilisable.");
  const fusion=Object.assign(Object.create(null),locaux);
  let copies=0;
  for(const [nom,options] of Object.entries(ajouts)){
    if(!nom.trim()||nom.length>100) throw new Error("Nom de profil invalide.");
    let cle=nom;
    for(let i=2;Object.hasOwn(fusion,cle);i++){
      const suffixe=` (${i})`;
      cle=nom.slice(0,100-suffixe.length)+suffixe;
    }
    if(cle!==nom) copies++;
    fusion[cle]=validerReglages(options);
  }
  return {courant,fusion,copies,nombre:Object.keys(ajouts).length,modele};
}
el("presShare").addEventListener("click",()=>exporter(false));
el("presExp").addEventListener("click",()=>exporter(true));
el("presImp").addEventListener("click",()=>el("presFile").click());
el("presFile").addEventListener("change",async e=>{
  const f=e.target.files[0]; if(!f) return;
  const statut=el("etatImport");
  e.target.value="";
  el("presImp").disabled=true;
  try{
    if(f.size>MAX_JSON) throw new Error("Le fichier dépasse 8 Mo.");
    const d=JSON.parse(await f.text());
    const {courant,fusion,copies,nombre,modele}=preparerImport(d,lirePresets());
    const resume=[courant&&(modele?"Appliquer la mise en page en conservant vos textes et vos dates ?":"Remplacer les réglages courants, y compris les textes et dates présents dans le fichier ?"),
      nombre&&`Profils à ajouter : ${nombre}.`,copies&&`Profils homonymes conservés sous un nouveau nom : ${copies}.`].filter(Boolean).join(" ");
    if(!confirm(resume)){statut.textContent="Import annulé.";return;}
    if(nombre&&!ecrirePresets(fusion)){statut.textContent="Import annulé.";return;}
    if(courant){appliquer(courant); rendre();}
    majPresets();
    statut.textContent=`Import terminé. ${nombre?nombre+" profil(s) ajouté(s).":""}${copies?" Les profils existants sont conservés.":""}`;
  }catch(x){statut.textContent=x instanceof SyntaxError?"JSON illisible. Vérifiez le fichier.":x.message;}
  finally{el("presImp").disabled=false;}
});
creerChoix();
majPresets();
// détection paresseuse des couvertures en images absentes (sans précharger les 14 fichiers au démarrage)
let MAJ_IMG_TIMER=0, MAJ_IMG_RENDRE=false;
function onErreurImage(e){
  const v=e.target?.dataset?.imgCouv;
  if(!v||IMAGES_ABSENTES.has(v)) return;
  IMAGES_ABSENTES.add(v);
  if(v===O.couv) MAJ_IMG_RENDRE=true;
  clearTimeout(MAJ_IMG_TIMER);
  MAJ_IMG_TIMER=setTimeout(()=>{
    const r=MAJ_IMG_RENDRE; MAJ_IMG_RENDRE=false;
    GAL_CLE="";
    if(r) rendre();
    if(el("galerie").open) remplirGalerie();
  },60);
}
["scene","planches","galContenu"].forEach(id=>el(id).addEventListener("error",onErreurImage,true));
let GAL_CLE="";
const cleGalerie=()=>[O.annee,O.periode,O.titre,O.collection,O.papier,O.fondCouleur,O.imgmode,IMAGE_PERSO.length,IMAGE_PERSO.slice(-24),[...IMAGES_ABSENTES].sort().join(",")].join("\0");
function majChoixGalerie(){
  const choisi=O.couv;
  el("galContenu").querySelectorAll(".vig").forEach(v=>{
    const b=v.querySelector("button[data-couv]"), act=b?.dataset.couv===choisi;
    v.classList.toggle("choisie",act);
    b?.setAttribute("aria-pressed",act);
  });
}
function remplirGalerie(){
  const choisi=O.couv, vise=document.activeElement?.dataset?.couv;   // le redessin ne doit pas faire perdre la place au clavier
  try{
    el("galContenu").innerHTML=STYLES.map(([style,liste])=>{
      const vignettes=liste.filter(v=>!IMAGES_ABSENTES.has(v)||v===choisi).map(v=>{
        const nom=el("couv").querySelector(`option[value="${v}"]`).textContent+(IMAGES_ABSENTES.has(v)?" (absente ici)":"");
        O.couv=v; const apercu=couverture(1,true);
        return `<div class="vig${v===choisi?" choisie":""}" style="${habillage(v,"auto")}${fondPages(v)}"><div class="gal-page" aria-hidden="true" inert>${apercu}</div><div class="nom">${txt(nom)}</div><div class="accord" aria-hidden="true"><i style="background:var(--c1)"></i><i style="background:var(--c2)"></i><i style="background:var(--teinte)"></i><b>Lundi 4</b></div>
          <button type="button" data-couv="${v}" aria-label="${txt(nom)}" aria-pressed="${v===choisi}"></button></div>`;
      });
      return vignettes.length?`<h3>${style}</h3><div class="vignettes">${vignettes.join("")}</div>`:"";
    }).join("");
  }finally{ O.couv=choisi; }
  GAL_CLE=cleGalerie();
  if(el("galerie").open) majEchelleGalerie();
  if(vise) (el("galContenu").querySelector(`[data-couv="${vise}"]`)||el("galContenu").querySelector('[aria-pressed="true"]'))?.focus({preventScroll:true});
}
function majEchelleGalerie(){
  const gp=el("galContenu").querySelector(".gal-page");
  if(!gp) return;
  const sc=gp.clientWidth/(210*96/25.4);
  if(sc>0) el("galerie").style.setProperty("--gal-sc",sc.toFixed(4));
}
function ouvrirGalerie(){
  if(GAL_CLE!==cleGalerie()||!el("galContenu").childElementCount) remplirGalerie();
  else majChoixGalerie();
  el("galerie").showModal(); majEchelleGalerie(); el("galContenu").querySelector('[aria-pressed="true"]')?.focus();
}
el("ouvrirGalerie").addEventListener("click",ouvrirGalerie);
el("fermerGalerie").addEventListener("click",()=>el("galerie").close());
el("galContenu").addEventListener("click",e=>{
  const v=e.target.dataset.couv; if(!v) return;
  track("cover-select",{couv:v});
  el("galerie").close(); el("theme").value="auto"; el("couv").value=v; el("couv").dispatchEvent(new Event("change"));
  if(v==="perso"&&!IMAGE_PERSO) el("fichier").click();
});
// les titres sont mesurés : on redessine une fois les polices arrivées
Promise.all(["400","500","800"].map(p=>document.fonts.load(`${p} 20px "Hanken Grotesk"`)).concat(["400","700","900"].map(p=>document.fonts.load(`${p} 20px "Bodoni Moda"`)),document.fonts.load('900 20px "Fraunces"'),document.fonts.load('500 20px "Cormorant Garamond"'),document.fonts.load('400 20px "Shrikhand"'),document.fonts.load('700 20px "Oswald"'),document.fonts.load('800 20px "Jost"'),document.fonts.load('700 20px "Fredoka"'))).then(()=>{ GAL_CLE=""; rendre(); if(el("galerie").open) remplirGalerie(); }).catch(()=>{});
chargerVacances();
function modifie(){
  el("preset").value="";
  el("annulerProfil").hidden=true;
}
[...IDS_LISTES,...IDS_COCHES].forEach(id=>el(id).addEventListener("change",()=>{
  modifie();
  if(id==="zoom"){lireOptions();memoriser();appliquerZoom();return;}
  rendre(); cibler(id);
}));
let DEBOUNCE_TXT=0;
function synchroniser(){
  if(!DEBOUNCE_TXT) return;
  clearTimeout(DEBOUNCE_TXT); DEBOUNCE_TXT=0;
  rendre();
}
["titre","collection","datesPerso"].forEach(id=>el(id).addEventListener("input",()=>{
  modifie(); lireOptions(); memoriser();
  clearTimeout(DEBOUNCE_TXT);
  DEBOUNCE_TXT=setTimeout(()=>{ synchroniser(); cibler(id); },160);
}));
el("fondCouleur").addEventListener("input",()=>{modifie(); majFondPerso();});
const PROFILS={
  pro:{couv:"grille",papier:"blanc",theme:"marine",rappels:"non",h1:8,h2:19,demi:true,pause:true,p1:12,p2:13,weekend:"cases",todo:true,mini:true,rappel:true,fond:"lignes",phrase:"pro",feries:true,vacances:false,fetes:false,saints:false},
  epure:{couv:"galets",papier:"theme",theme:"auto",rappels:"discrets",h1:8,h2:18,demi:false,pause:true,p1:12,p2:13,weekend:"cases",todo:true,mini:true,rappel:false,fond:"points",phrase:"calme",feries:true,vacances:true,fetes:false,saints:false},
  pop:{couv:"memphis",papier:"theme",theme:"auto",rappels:"auto",h1:8,h2:19,demi:false,pause:true,p1:12,p2:13,weekend:"cases",todo:true,mini:true,rappel:false,fond:"points",phrase:"pop",feries:true,vacances:true,fetes:true,saints:false},
  famille:{couv:"folk",papier:"theme",theme:"auto",rappels:"auto",h1:7,h2:20,demi:false,pause:true,p1:12,p2:13,weekend:"colonnes",rappel:true,fond:"lignes",phrase:"dictons",feries:true,vacances:true,fetes:true,saints:true}
};
let profilPrecedent=null;
el("annulerProfil").addEventListener("click",()=>{
  if(!profilPrecedent) return;
  appliquer(profilPrecedent); rendre(); cibler("h1");
  el("annulerProfil").hidden=true;
});
document.querySelectorAll("[data-profil]").forEach(b=>b.addEventListener("click",()=>{
  const p=PROFILS[b.dataset.profil]; if(!p) return;
  track("profil",{nom:b.dataset.profil});
  lireOptions(); profilPrecedent={...O};
  appliquer(p); majPresets(); rendre(); cibler("h1");
  el("annulerProfil").hidden=false;
}));
document.querySelectorAll("[data-mob]").forEach(b=>b.addEventListener("click",()=>{
  const v=b.dataset.mob;
  document.body.dataset.mobile=v;
  document.querySelectorAll("[data-mob]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.mob===v));
  if(v==="apercu"){
    b.classList.remove("modif");
    window.scrollTo(0,0);
    appliquerZoom();
  }
}));
function construireTestImpr(){
  const livret=O.mode==="livret", bord=livret?"bord COURT (A3 paysage)":"bord LONG (A4 portrait)";
  const m=parseFloat(O.marge)||10, g=parseFloat(O.gouttiere)||0;
  /* mires claires en mm : 1 repère 5 mm, 1 cadre plein pour la marge choisie, et la zone spirale/pliure explicitement libellée */
  const miresA4=(cote)=>{
    const rx=cote==="gauche"?m:m+g, rw=210-2*m-g;
    const gx=cote==="gauche"?210-m-g:m;
    return `<svg class="test-mires" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="5" y="5" width="200" height="287" fill="none" stroke="#b8bec8" stroke-width=".25" stroke-dasharray="1.5 1.5"/>
      <text x="7" y="8.2" font-size="2.5" fill="#6b7280">5 mm du bord (zone imprimable max)</text>
      <rect x="${m}" y="${m}" width="${210-2*m}" height="${297-2*m}" fill="none" stroke="var(--c2)" stroke-width=".5"/>
      <text x="${cote==="droite"?m+g+2:m+2}" y="${m+3.2}" font-size="2.6" font-weight="700" fill="var(--c2)">Marge de sécurité (${O.marge}) — ce cadre doit être entier</text>
      ${g?`<rect x="${gx}" y="${m}" width="${g}" height="${297-2*m}" fill="var(--teinte)" opacity=".7" stroke="var(--c1)" stroke-width=".3" stroke-dasharray="2 1.5"/>
        <text transform="translate(${gx+g/2+1} 148.5) rotate(-90)" text-anchor="middle" font-size="2.6" font-weight="600" fill="var(--c1)">ZONE RELIURE SPIRALE (${O.gouttiere})</text>`:""}
      ${g?`<rect x="${rx}" y="${m}" width="${rw}" height="${297-2*m}" fill="none" stroke="var(--c1)" stroke-width=".25" stroke-dasharray="1.5 2"/>`:""}
    </svg>`;
  };
  const miresA3=()=>`<svg class="test-mires" viewBox="0 0 420 297" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="5" y="5" width="410" height="287" fill="none" stroke="#b8bec8" stroke-width=".25" stroke-dasharray="1.5 1.5"/>
    <text x="7" y="8.2" font-size="2.5" fill="#6b7280">5 mm du bord A3 (zone imprimable max)</text>
    <rect x="${m}" y="${m}" width="${420-2*m}" height="${297-2*m}" fill="none" stroke="var(--c2)" stroke-width=".5"/>
    <text x="${m+2}" y="${m+3.2}" font-size="2.6" font-weight="700" fill="var(--c2)">Marge de sécurité (${O.marge}) — ce cadre doit être entier sur les 4 bords du A3</text>
    ${g?`<rect x="${210-g}" y="${m}" width="${2*g}" height="${297-2*m}" fill="var(--teinte)" opacity=".7"/>`:""}
    <line x1="210" y1="0" x2="210" y2="297" stroke="var(--c1)" stroke-width=".45" stroke-dasharray="2.5 2"/>
    <text transform="translate(208.5 148.5) rotate(-90)" text-anchor="middle" font-size="2.8" font-weight="700" fill="var(--c1)">PLIURE &amp; AGRAFAGE DU LIVRET A3${g?` (marge ${O.gouttiere})`:""}</text>
  </svg>`;
  const blocMarges=`<div class="test-bloc">
    <h3>Comprendre les cadres sur cette feuille</h3>
    <p>• <b style="color:var(--c2)">Cadre plein (${O.marge}) :</b> votre marge de sécurité. S'il est coupé sur un bord, passez à <b>13 mm</b> dans <i>Options avancées</i>.</p>
    <p>• <b style="color:var(--c1)">Bande ${livret?"centrale":"sur le côté"} (${O.gouttiere}) :</b> zone réservée ${livret?"à la pliure et aux agrafes":"aux trous de la spirale"} (aucun texte important dedans).</p>
    <p>• <b>Pointillé gris (5 mm) :</b> repère proche du bord physique de la feuille.</p>
  </div>`;
  const regle10cm=`<div class="test-bloc">
    <h3>Contrôle d'échelle (règle témoin 10 cm)</h3>
    <svg class="test-regle" viewBox="0 0 100 11" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <line x1="0" y1="6.5" x2="100" y2="6.5" stroke="var(--c1)" stroke-width=".5"/>
      ${Array.from({length:21},(_,i)=>{const x=i*5,maj=i%2===0;return `<line x1="${x}" y1="${maj?1.8:3.8}" x2="${x}" y2="6.5" stroke="var(--c1)" stroke-width="${maj?.45:.25}"/>${maj?`<text x="${x===0?0.3:x===100?99.7:x}" y="10.2" text-anchor="${x===0?"start":x===100?"end":"middle"}" font-size="2.6" font-weight="600" fill="var(--c1)">${i/2}</text>`:""}`;}).join("")}
    </svg>
    <p>Mesurez ce trait de <b>0 à 10 cm</b> : s'il fait moins de 10 cm, décochez <b>« Ajuster à la page »</b> et forcez <b>Échelle : 100 %</b>.</p>
  </div>`;
  const pageRecto=(cote,avecMires,numLabel)=>`<section class="test-page ${cote}">${avecMires?miresA4(cote):""}
    <div class="test-fleche"><b>▲</b><div><strong>HAUT DU RECTO — ${livret?(cote==="gauche"?"Page extérieure gauche":"Page extérieure droite"):"Pages A4 (spirale)"}</strong><br><small>${livret?"Pliez la feuille A3 en deux sur la ligne centrale.":"Les trous de spirale iront dans la bande « Zone reliure » à gauche."}</small></div><span class="test-num">${numLabel}</span></div>
    <div class="test-bloc">
      <h3>Réglages à cocher avant d'imprimer tout l'agenda</h3>
      <ul>
        <li><b>Navigateur conseillé :</b> Chrome ou Edge</li>
        <li><b>Format papier :</b> ${livret?"A3 paysage":"A4 portrait"} · <b>Échelle :</b> 100 % (pas « Ajuster ») · <b>Marges :</b> Aucune</li>
        <li><b>Graphiques / couleurs d'arrière-plan :</b> Activés</li>
        <li><b>Recto-verso :</b> Retourner sur le <b>${bord}</b></li>
      </ul>
    </div>
    ${regle10cm}
    ${blocMarges}
    <div class="test-bloc" style="background:var(--papier)">
      <h3>Échantillon de papier, couleur et demi-heure</h3>
      <p>Fond actif : <b>${txt(el("papier").selectedOptions[0]?.textContent||O.papier)}</b> · Marge : <b>${O.marge}</b> · Reliure : <b>${O.gouttiere}</b></p>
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
    return `<div class="test-feuille">${miresA3()}${pageRecto("gauche",false,"4")}${pageRecto("droite",false,"1")}</div><div class="test-feuille">${miresA3()}${pageVerso("gauche",false,"2")}${pageVerso("droite",false,"3")}</div>`;
  }
  return pageRecto("droite",true,"1")+pageVerso("gauche",true,"2");
}
el("mobPrint").addEventListener("click",()=>{
  synchroniser();
  el("mobPrintTexte").textContent=el("aide").textContent+" "+el("avisTirage").textContent;
  el("mobAidePrint").showModal();
});
el("mobPrintAnnuler").addEventListener("click",()=>el("mobAidePrint").close());
el("mobPrintTest").addEventListener("click",()=>{ el("mobAidePrint").close(); lancerTestImpr(); });
el("mobPrintLancer").addEventListener("click",()=>{ el("mobAidePrint").close(); track("print",{mode:O.mode,periode:O.periode,couv:O.couv,carton:O.carton,garde:O.garde}); window.print(); });
el("mobPageMode").addEventListener("click",()=>{ MOB_SIMPLE=!MOB_SIMPLE; montrer(BLOC,REPERE.page,REPERE.groupe); });
// swipe horizontal sur l'aperçu mobile pour tourner les pages
let TX=0, TY=0, TACTIF=false;
el("scene").addEventListener("touchstart",e=>{
  if(!estMobile()||el("scene").scrollWidth>el("scene").clientWidth+1||TOUT||el("galerie").open||e.touches.length!==1){ TACTIF=false; return; }
  TX=e.touches[0].clientX; TY=e.touches[0].clientY; TACTIF=true;
},{passive:true});
el("scene").addEventListener("touchcancel",()=>{TACTIF=false;});
el("scene").addEventListener("touchend",e=>{
  if(!TACTIF||!e.changedTouches.length) return;
  TACTIF=false;
  const dx=e.changedTouches[0].clientX-TX, dy=e.changedTouches[0].clientY-TY;
  if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.4){ if(dx<0) suivant(); else precedent(); }
},{passive:true});
document.querySelectorAll("[data-partie]").forEach(b=>b.addEventListener("click",()=>{ el("msg").textContent=""; allerPage(SECTIONS[b.dataset.partie]); }));
const ongletsReglages=[...document.querySelectorAll('.onglets-reglages [role="tab"]')];
function activerOnglet(tab){
  ongletsReglages.forEach(t=>{
    const actif=t===tab;
    t.setAttribute("aria-selected",String(actif));
    t.tabIndex=actif?0:-1;
    const panel=el(t.getAttribute("aria-controls"));
    if(panel) panel.hidden=!actif;
  });
  if(tab.dataset.tab==="contenu"&&REPERE.partie==="couv"&&!TOUT) allerPage(SECTIONS.semaine);
}
ongletsReglages.forEach((tab,idx)=>{
  tab.addEventListener("click",()=>activerOnglet(tab));
  tab.addEventListener("keydown",e=>{
    if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return;
    e.preventDefault();
    const next=e.key==="Home"?ongletsReglages[0]:e.key==="End"?ongletsReglages.at(-1):ongletsReglages[(idx+(e.key==="ArrowRight"?1:-1)+ongletsReglages.length)%ongletsReglages.length];
    activerOnglet(next); next.focus();
  });
});
el("prec").addEventListener("click",precedent);
el("suiv").addEventListener("click",suivant);
el("scene").addEventListener("click",e=>{ if(TOUT||VUS.length<2) return; const k=blocs().findIndex(b=>b.contains(e.target)); if(k>=0) montrer(k); });
el("tout").addEventListener("click",()=>{ TOUT=!TOUT;  rendre(); if(TOUT) blocs()[BLOC].scrollIntoView({block:"center"}); else window.scrollTo(0,0); });
addEventListener("keydown",e=>{ if(TOUT||el("galerie").open||/INPUT|SELECT|TEXTAREA|BUTTON|SUMMARY/.test(e.target.tagName)||e.target.closest(".choix, dialog")) return; if(e.key==="ArrowLeft") precedent(); if(e.key==="ArrowRight") suivant(); });
el("reinit").addEventListener("click",()=>{
  if(!confirm("Revenir aux réglages d'origine ? Vos choix actuels et votre image personnelle seront effacés.")) return;
  try{ localStorage.removeItem("agenda-options-v2"); localStorage.removeItem("agenda-image"); }catch(e){}
  location.reload();
});
function lancerTestImpr(){
  track("print-test",{mode:O.mode});
  el("testImpr").innerHTML=construireTestImpr();
  document.body.classList.add("test-impr");
  window.print();
}
el("imprimer").addEventListener("click",()=>{ track("print",{mode:O.mode,periode:O.periode,couv:O.couv,carton:O.carton,garde:O.garde}); window.print(); });
el("imprimerTest").addEventListener("click",lancerTestImpr);
// le navigateur nomme le PDF d'après le titre de la page : un nom court et exact le temps d'imprimer
const TITRE_PAGE=document.title;
addEventListener("beforeprint",()=>{
  if(document.body.classList.contains("test-impr")) document.title=`Test impression - ${O.mode==="livret"?"livret A3":"A4"}`;
  else document.title=[O.titre,titrePeriode(),O.mode==="livret"?"livret A3":"",{couv:"couvertures",interieur:"intérieur"}[document.body.dataset.imprime]].filter(Boolean).join(" - ");
});
addEventListener("afterprint",()=>{
  document.title=TITRE_PAGE;
  if(document.body.classList.contains("test-impr")){ document.body.classList.remove("test-impr"); el("testImpr").innerHTML=""; }
});
try{ IMAGE_PERSO=localStorage.getItem("agenda-image")||""; }catch(e){}
function reduireImage(dataUrl){
  return new Promise(res=>{
    const img=new Image();
    img.onload=()=>{
      const max=1600, w=img.naturalWidth, h=img.naturalHeight;
      if(!w||!h||(w<=max&&h<=max&&dataUrl.length<1200000)) return res(dataUrl);
      const ratio=Math.min(1,max/Math.max(w,h));
      const c=document.createElement("canvas"); c.width=Math.round(w*ratio); c.height=Math.round(h*ratio);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      try{ res(c.toDataURL("image/jpeg",.86)); }catch(e){ res(dataUrl); }
    };
    img.onerror=()=>res(dataUrl);
    img.src=dataUrl;
  });
}
el("fichier").addEventListener("change",e=>{
  const f=e.target.files[0]; if(!f) return;
  const r=new FileReader();
  r.onload=async ()=>{
    IMAGE_PERSO=await reduireImage(r.result);
    AVIS_IMAGE_PERSO="";
    try{ localStorage.setItem("agenda-image",IMAGE_PERSO); }
    catch(x){ AVIS_IMAGE_PERSO="Image trop lourde pour être mémorisée dans le navigateur : elle reste affichée pour cette session mais disparaîtra au rechargement."; }
    rendre();
  };
  r.readAsDataURL(f);
});
rendre();
