/* ============ Dates ============ */
const lundiDe = d => { const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()); x.setDate(x.getDate()-((x.getDay()+6)%7)); return x; };
const plusJours = (d,n) => { const x=new Date(d); x.setDate(x.getDate()+n); return x; };
function semaineISO(d){
  const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());
  x.setDate(x.getDate()+3-((x.getDay()+6)%7));
  const s=new Date(x.getFullYear(),0,4);
  return 1+Math.round(((x-s)/864e5-3+((s.getDay()+6)%7))/7);
}
function paques(y){                                    // algorithme de Meeus/Jones/Butcher
  const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3);
  const h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
  const mois=Math.floor((h+l-7*m+114)/31), jour=((h+l-7*m+114)%31)+1;
  return new Date(y,mois-1,jour);
}
const dernierDimanche = (y,m) => { const d=new Date(y,m+1,0); d.setDate(d.getDate()-d.getDay()); return d; };
const premierDimanche = (y,m) => new Date(y,m,1+(7-new Date(y,m,1).getDay())%7);
const cle = d => d.getMonth()+"-"+d.getDate();

const cacheEvt={};
function evenements(y){
  if(cacheEvt[y]) return cacheEvt[y];
  const f={}, t={}, p=paques(y);
  const F=(d,n)=>f[cle(d)]=n, T=(d,n)=>(t[cle(d)]??=[]).push(n);
  F(new Date(y,0,1),"Jour de l'an"); F(plusJours(p,1),"Lundi de Pâques"); F(new Date(y,4,1),"Fête du Travail");
  F(new Date(y,4,8),"Victoire 1945"); F(plusJours(p,39),"Ascension"); F(plusJours(p,50),"Lundi de Pentecôte");
  F(new Date(y,6,14),"Fête nationale"); F(new Date(y,7,15),"Assomption"); F(new Date(y,10,1),"Toussaint");
  F(new Date(y,10,11),"Armistice 1918"); F(new Date(y,11,25),"Noël");
  T(p,"Pâques"); T(plusJours(p,-47),"Mardi gras"); T(plusJours(p,49),"Pentecôte");
  T(new Date(y,1,2),"Chandeleur"); T(new Date(y,1,14),"Saint-Valentin");
  T(dernierDimanche(y,2),"Heure d'été"); T(dernierDimanche(y,9),"Heure d'hiver");
  let mere=dernierDimanche(y,4); if(+mere===+plusJours(p,49)) mere=premierDimanche(y,5);
  T(mere,"Fête des mères");
  T(new Date(y,5,21),"Fête de la musique");
  T(plusJours(premierDimanche(y,5),14),"Fête des pères");
  T(new Date(y,9,31),"Halloween");
  return cacheEvt[y]={f,t};
}

const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const nomCourt = (n, ponctuel) => ponctuel && /^Début des Vacances/i.test(n)
  ? n.replace(/^Début des Vacances (de la |de |d')/i,"Début ")
  : n.replace(/^(Début des )?Vacances (de la |de |d')/i,"").replace(/^Pont de l'Ascension$/,"Pont");

/* dates personnelles : JJ/MM (récurrentes) ou JJ/MM/AAAA (ponctuelles) */
let CACHE_DATES=null;
let renvoisDates=new Map(), bilanDates="";
function parseDatesPerso(raw){
  if(CACHE_DATES && CACHE_DATES.raw===raw) return CACHE_DATES;
  const rec=new Map(), fix=new Map(); let ok=0;
  const erreurs=[];
  for(const [index,ligne] of String(raw||"").split(/\r?\n/).entries()){
    const l=ligne.trim();
    if(!l || l.startsWith("#") || l.startsWith("//")) continue;
    let j, m, y, lib;
    if(/^\d{1,2}[\/.\-]\d{1,2}-\d{1,3}(?!\d)/.test(l)){
      erreurs.push(index+1); continue;
    }
    let r=l.match(/^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{4}))?(?:\s*[:\-—]\s*|\s+)(.+)$/);
    if(r){ j=+r[1]; m=+r[2]; y=r[3]?+r[3]:null; lib=r[4].trim(); }
    else if((r=l.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:\s*[:\-—]\s*|\s+)(.+)$/))){ y=+r[1]; m=+r[2]; j=+r[3]; lib=r[4].trim(); }
    else { erreurs.push(index+1); continue; }
    if(!lib || (y!==null&&y<1000) || m<1 || m>12 || j<1 || j>31 || new Date(y||2024,m-1,j).getDate()!==j){
      erreurs.push(index+1); continue;
    }
    const map=y?fix:rec, key=y?`${y}-${m-1}-${j}`:`${m-1}-${j}`;
    if(!map.has(key)) map.set(key,[]);
    map.get(key).push(lib);
    ok++;
  }
  return CACHE_DATES={raw,rec,fix,ok,err:erreurs.length,erreurs};
}

/* Imposition livret A3 : ordre des pages recto-verso bord court */
function imposerLivretA3(pages) {
  const N = pages.length;
  if (N % 4 !== 0) {
    throw new RangeError(`Le nombre de pages (${N}) doit être un multiple de 4.`);
  }
  const feuilles = [];
  for (let i = 0; i < N / 4; i++) {
    feuilles.push({ feuille: i + 1, face: "recto", gauche: pages[N - 2 * i - 1], droite: pages[2 * i] });
    feuilles.push({ feuille: i + 1, face: "verso", gauche: pages[2 * i + 1], droite: pages[N - 2 * i - 2] });
  }
  return feuilles;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { lundiDe, plusJours, semaineISO, paques, dernierDimanche, premierDimanche, cle, iso, nomCourt, evenements, parseDatesPerso, imposerLivretA3 };
}
