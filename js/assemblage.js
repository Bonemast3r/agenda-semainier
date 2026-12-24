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
    if(O.rythme==="standard"&&O.weekend==="aucun"&&plusJours(l,4)<debut) continue;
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
