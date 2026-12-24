const {test}=require("node:test");
const assert=require("node:assert/strict");
const {calculReliure,creneaux,cycleHoraire}=require("../js/fabrication.js");

test("Memphis T1, 8 feuilles de 90 g et 1 de 160 g",()=>{
  const options={mode:"livret",carton:"oui",grammage:"90",grammageCouv:"160",capacite:"10"};
  assert.deepEqual(calculReliure(36,options),{
    feuilles:9,interieur:8,couvertures:1,equivalent:11,epaisseur:1.1,depasse:true
  });
  assert.equal(calculReliure(36,{...options,capacite:11}).depasse,false);
});

test("une reliure A4 réserve deux feuilles au carton",()=>{
  const b=calculReliure(120,{mode:"spirale",carton:"oui",grammage:90,grammageCouv:200});
  assert.equal(b.interieur,58);
  assert.equal(b.couvertures,2);
  assert.equal(b.feuilles,60);
});

test("tous les intervalles s’arrêtent exactement à la fin de journée",()=>{
  for(const pas of [10,15,20,30,45,60]){
    const grille=creneaux(8,19,pas);
    assert.equal(grille.reduce((total,x)=>total+x.duree,0),660);
    assert.equal(grille.at(-1).t+grille.at(-1).duree,1140);
  }
  assert.deepEqual(creneaux(8,10,45).map(c=>c.t),[480,525,570]);
});

test("alternance stable à la semaine 53 et aux changements d’heure",()=>{
  const debut=new Date(2026,11,28);
  for(let i=0;i<106;i++){
    const lundi=new Date(2026,11,28+7*i);
    assert.equal(cycleHoraire(lundi,debut),i%2?"B":"A");
  }
});
