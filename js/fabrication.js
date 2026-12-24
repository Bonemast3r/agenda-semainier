// Les capacités constructeur sont généralement exprimées en feuilles de 80 g/m².
// Le grammage ne fixe pas le calibre. Pour une estimation on prend 0,10 mm à 80 g/m².
function calculReliure(pages, options) {
  const livret = options.mode === "livret";
  const feuilles = pages / (livret ? 4 : 2);
  const couvertures = options.carton === "oui" ? (livret ? 1 : 2) : 0;
  const interieur = feuilles - couvertures;
  const equivalent = (interieur * options.grammage + couvertures * options.grammageCouv) / 80;
  return { feuilles, interieur, couvertures, equivalent, epaisseur: equivalent / 10,
    depasse: livret && equivalent > Number(options.capacite) };
}

function cycleHoraire(lundi, debut) {
  // Compter les lundis civils, y compris au changement d’heure et en semaine 53.
  const jour = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const semaines = Math.round((jour(lundi) - jour(debut)) / 604800000);
  return semaines % 2 ? "B" : "A";
}

function creneaux(debut, fin, pas) {
  if (!Number.isFinite(pas) || pas <= 0) throw new RangeError("Pas invalide");
  const lignes = [];
  for (let t = debut * 60; t < fin * 60; t += pas) {
    lignes.push({ t, duree: Math.min(pas, fin * 60 - t) });
  }
  return lignes;
}
if (typeof module !== "undefined") module.exports = {calculReliure, cycleHoraire, creneaux};

const petitLivret=()=>O.mode==="livret"&&O.formatLivret==="A5";
const papierLivret=()=>petitLivret()?"A4":"A3";

function afficherReliure(n){
  const livret=O.mode==="livret", petit=petitLivret();
  const b=calculReliure(n,O);
  const afficher=(id,visible)=>{ el(id).hidden=!visible; };
  afficher("ligneFormat",livret);
  afficher("ligneCarton",O.carton==="oui");
  afficher("ligneCap",livret);
  afficher("fractionner",livret&&b.feuilles>12&&!O.periode.startsWith("T"));
  const detail=b.couvertures?b.interieur+" feuilles + "+b.couvertures+" de couverture":b.feuilles+" feuilles";
  const pile=b.epaisseur.toLocaleString("fr-FR",{maximumFractionDigits:2});
  const avis=b.depasse?"Capacité estimée dépassée. Réduisez la période ou changez de reliure. ":
    b.feuilles>16?"Cahier épais. Préférez plusieurs cahiers. ":"";
  const agrafage="Environ "+Math.ceil(b.equivalent)+" feuilles équivalentes de 80 g/m². Deux agrafes au pli, profondeur requise "+(petit?"14,85":"21")+" cm. Testez la pile réelle avant impression.";
  el("bilanReliure").textContent="Agenda entier · "+detail+" · pile estimée à "+pile+" mm avant reliure. "+
    (livret?avis+agrafage:"Prévoyez du jeu pour tourner les pages.");
  el("bilanReliure").classList.toggle("alerte",livret&&!!avis);
  document.body.toggleAttribute("data-a5",petit);
}
