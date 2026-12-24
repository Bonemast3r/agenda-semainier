const nomsJours = ["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"];
const champsHoraires = [];

function installerHoraires(){
  for(const pas of [10,15,20,30,45,60]) el("pas").add(new Option(pas+" minutes",pas,false,pas===60));
  for(const n of [5,8,10,12,15,20,25,30,40,50]) el("capacite").add(new Option(n+" feuilles à 80 g/m²",n,false,n===20));
  for(const cycle of ["A","B"]){
    const groupe=document.createElement("fieldset");
    groupe.id="cycle"+cycle;
    groupe.innerHTML="<legend>Semaine "+cycle+"</legend>";
    nomsJours.forEach((nom,i)=>{
      const ligne=document.createElement("div");
      ligne.className="horaire";
      ligne.append(nom);
      for(const borne of ["de","a"]){
        const select=document.createElement("select");
        select.id=borne+cycle+i;
        champsHoraires.push(select.id);
        select.setAttribute("aria-label",nom+" "+cycle+(borne==="de"?" début":" fin"));
        if(borne==="de") select.add(new Option("Repos","off",false,i>4));
        for(let h=borne==="de"?0:1;h<=(borne==="de"?23:24);h++){
          select.add(new Option(h+" h",h,false,borne==="de"?i<5&&h===8:h===19));
        }
        ligne.append(select);
      }
      groupe.append(ligne);
    });
    el("horaires").append(groupe);
  }
}

function plages(o,cycle){
  return nomsJours.flatMap((_,i)=>{
    const debut=o["de"+cycle+i], fin=+o["a"+cycle+i];
    return debut==="off"?[]:[{i,debut:+debut,fin}];
  });
}
function reglerHoraires(o){
  const special=o.rythme!=="standard";
  el("horaires").hidden=!special;
  const alternance=o.rythme==="alterne";
  el("cycleB").hidden=!alternance;
  el("aideAlternance").hidden=!alternance;
  el("cycleA").querySelector("legend").textContent=alternance?"Semaine A":"Horaires par jour";
  for(const id of ["weekend","h1","h2"]) el(id).disabled=special;
  for(const cycle of ["A","B"]) nomsJours.forEach((_,i)=>{
    const debut=o["de"+cycle+i], fin="a"+cycle+i;
    el(fin).disabled=debut==="off";
    if(+debut>=+o[fin]) o[fin]=el(fin).value=String(+debut+1);
  });
  const actifs=special?[...plages(o,"A"),...(o.rythme==="alterne"?plages(o,"B"):[])]:[];
  const amplitude=actifs.length?Math.max(...actifs.map(j=>j.fin))-Math.min(...actifs.map(j=>j.debut)):o.h2-o.h1;
  const hauteur=(petitLivret()?153:220)*o.pas/(60*amplitude);
  el("avisPas").textContent=hauteur<5?"Créneaux serrés (environ "+hauteur.toFixed(1)+" mm). Pour écrire, choisissez des créneaux plus longs ou réduisez la journée.":"";
}

function cycleDu(l){
  return O.rythme==="alterne"?cycleHoraire(l,lundiDe(O.origineCycle||bornesPeriode()[0])):"A";
}
function jourAbsent(d){
  if(O.rythme==="standard") return O.weekend==="aucun"&&[0,6].includes(d.getDay());
  return O["de"+cycleDu(lundiDe(d))+((d.getDay()+6)%7)]==="off";
}
function grilleTemps(){
  return creneaux(O.h1,O.h2,+O.pas);
}
function poidsHeures(){
  return grilleTemps().map(({t,duree})=>
    (duree*(O.dens==="ajustee"&&(t<480||t>=1200) ? 0.6 : 1))+"fr").join(" ");
}
function heures(d){
  const jour=(d.getDay()+6)%7, cle=cycleDu(lundiDe(d))+jour;
  return grilleTemps().map(({t,duree},i)=>{
    const debut=O.rythme==="standard"?0:60*O["de"+cle];
    const fin=O.rythme==="standard"?1440:60*O["a"+cle];
    // Un créneau de 45 min peut chevaucher une pause ou la fin de journée.
    const coupures=[debut,fin,60*O.p1,60*O.p2].filter(v=>v>t&&v<t+duree);
    const limites=[t,...new Set(coupures.sort((a,b)=>a-b)),t+duree];
    const couleur=x=>x<debut||x>=fin?"repos":O.pause&&x>=O.p1*60&&x<O.p2*60?"midi":"";
    const classe="h"+(!i?" premiere":"")+(t%60?" subdivision":"");
    if(limites.length===2) return '<div class="'+classe+' '+couleur(t)+'"></div>';
    const portions=limites.slice(0,-1).map((x,k)=>{
      const part=(limites[k+1]-x)*100/duree;
      return '<div class="'+couleur(x)+'" style="height:'+part+'%"></div>';
    });
    return '<div class="'+classe+'">'+portions.join("")+'</div>';
  }).join("");
}
function colonneHeures(){
  const v="<div></div>";
  const entete=v+(hauteurVac()?v:"")+((avecEvt()||O.saints)?v:"")+(O.rappel?v:"");
  const lignesHeures=grilleTemps().map(({t})=>{
    const minute=String(t%60).padStart(2,"0"), heure=Math.floor(t/60);
    const label=+O.pas===45?'<b class="complet">'+heure+':'+minute+'</b>':t%60?'<s>'+minute+'</s>':'<b>'+heure+'</b>';
    return '<div class="h">'+label+'</div>';
  }).join("");
  return '<div class="jour hcol" style="'+lignes()+'">'+entete+lignesHeures+'</div>';
}

// Les deux pages partagent le même axe horaire, même en cas d’alternance.
function pageRythme(n,l,droite){
  const jours=plages(O,cycleDu(l));
  const coupe=Math.ceil(jours.length/2);
  const groupe=droite?jours.slice(coupe):jours.slice(0,coupe);
  const titre=enteteSemaine(l);
  if(!groupe.length) return page(n,"",titre+'<div class="notes"><div class="notes-tete">Notes</div>'+(droite?todoSemaine():'')+'<div class="points f-'+O.fond+'"></div>'+(droite?citationSemaine(l):'')+'</div>');
  const original=O;
  try{
    O={...O,h1:Math.min(...jours.map(j=>j.debut)),h2:Math.max(...jours.map(j=>j.fin)),vacActif:semaineAvecVac(l)};
    const colonnes=groupe.map(({i},k)=>colonneJour(plusJours(l,i),nomsJours[i],k<groupe.length-1,k===0)).join("");
    const notes=droite?'<div class="notes etroit" style="grid-column:span 1"><div class="notes-tete">Notes</div><div class="points f-'+O.fond+'"></div>'+citationSemaine(l)+'</div>':"";
    return page(n,"",titre+'<div class="jours" style="grid-template-columns:8mm repeat('+(groupe.length+Number(droite))+',minmax(0,1fr))">'+colonneHeures()+colonnes+notes+'</div>');
  }finally{ O=original; }
}
