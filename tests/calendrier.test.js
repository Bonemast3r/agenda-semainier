const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const {
  iso,
  semaineISO,
  paques,
  evenements,
  parseDatesPerso,
  imposerLivretA3,
} = require("../js/calendrier.js");

const { VACANCES, SAINTS } = require("../data/calendrier.js");

describe("paques", () => {
  it("calcule correctement la date de Pâques pour 2026–2030", () => {
    const attendus = {
      2026: "2026-04-05",
      2027: "2027-03-28",
      2028: "2028-04-16",
      2029: "2029-04-01",
      2030: "2030-04-21",
    };
    for (const [annee, dateIso] of Object.entries(attendus)) {
      assert.equal(iso(paques(Number(annee))), dateIso);
    }
  });
});

describe("evenements", () => {
  it("inclut les 11 jours fériés français et les fêtes mobiles pour 2027", () => {
    const ev = evenements(2027);
    assert.equal(Object.keys(ev.f).length, 11);
    assert.equal(ev.f["0-1"], "Jour de l'an");
    assert.equal(ev.f["2-29"], "Lundi de Pâques"); // 29 mars 2027
    assert.equal(ev.f["4-1"], "Fête du Travail");
    assert.equal(ev.f["4-6"], "Ascension"); // 6 mai 2027
    assert.equal(ev.f["4-17"], "Lundi de Pentecôte"); // 17 mai 2027
    assert.equal(ev.f["6-14"], "Fête nationale");
    assert.equal(ev.f["11-25"], "Noël");
    assert.ok(ev.t["4-30"].includes("Fête des mères")); // 30 mai 2027
  });

  it("décale la Fête des mères d'une semaine si elle coïncide avec la Pentecôte (2026)", () => {
    const ev = evenements(2026);
    assert.ok(ev.t["4-24"].includes("Pentecôte"));
    assert.ok(ev.t["4-31"].includes("Fête des mères"));
  });
});

describe("semaineISO", () => {
  it("gère les frontières de semaines ISO-8601 (S53 / S1)", () => {
    assert.equal(semaineISO(new Date(2026, 0, 1)), 1);
    assert.equal(semaineISO(new Date(2026, 11, 31)), 53);
    assert.equal(semaineISO(new Date(2027, 0, 1)), 53);
    assert.equal(semaineISO(new Date(2027, 0, 4)), 1);
  });
});

describe("parseDatesPerso", () => {
  it("accepte JJ/MM, JJ/MM/AAAA, AAAA-MM-JJ et ignore commentaires/lignes vides", () => {
    const res = parseDatesPerso([
      "# Commentaire",
      "// Autre commentaire",
      "",
      "14/03 Anniv. Marie",
      "22/09/2027: RDV dentiste",
      "2027-11-05 Soutenance",
      "29/02 Année bissextile",
    ].join("\n"));

    assert.equal(res.ok, 4);
    assert.equal(res.err, 0);
    assert.deepEqual(res.rec.get("2-14"), ["Anniv. Marie"]);
    assert.deepEqual(res.rec.get("1-29"), ["Année bissextile"]);
    assert.deepEqual(res.fix.get("2027-8-22"), ["RDV dentiste"]);
    assert.deepEqual(res.fix.get("2027-10-5"), ["Soutenance"]);
  });

  it("rejette les dates invalides et signale les numéros de ligne", () => {
    const res = parseDatesPerso([
      "31/02 Date impossible",
      "14/13 Mois invalide",
      "15/05",
      "01/06 Valide",
    ].join("\n"));

    assert.equal(res.ok, 1);
    assert.equal(res.err, 3);
    assert.deepEqual(res.erreurs, [1, 2, 3]);
  });
});

describe("imposerLivretA3", () => {
  it("impose un livret de 4 pages : recto [4,1], verso [2,3]", () => {
    const f = imposerLivretA3([1, 2, 3, 4]);
    assert.deepEqual(f, [
      { feuille: 1, face: "recto", gauche: 4, droite: 1 },
      { feuille: 1, face: "verso", gauche: 2, droite: 3 },
    ]);
  });

  it("impose un livret de 8 pages avec paires complémentaires (somme = N + 1)", () => {
    const f = imposerLivretA3([1, 2, 3, 4, 5, 6, 7, 8]);
    assert.deepEqual(f, [
      { feuille: 1, face: "recto", gauche: 8, droite: 1 },
      { feuille: 1, face: "verso", gauche: 2, droite: 7 },
      { feuille: 2, face: "recto", gauche: 6, droite: 3 },
      { feuille: 2, face: "verso", gauche: 4, droite: 5 },
    ]);
  });

  it("couvre exactement 1..N sans doublon pour 12 et 16 pages", () => {
    for (const N of [12, 16]) {
      const pages = Array.from({ length: N }, (_, i) => i + 1);
      const feuilles = imposerLivretA3(pages);
      const vus = [];
      for (const f of feuilles) {
        assert.equal(f.gauche + f.droite, N + 1);
        vus.push(f.gauche, f.droite);
      }
      assert.deepEqual(vus.sort((a, b) => a - b), pages);
    }
  });

  it("lève une RangeError si le nombre de pages n'est pas multiple de 4", () => {
    assert.throws(() => imposerLivretA3([1, 2, 3, 4, 5]), RangeError);
  });
});

describe("données calendrier intégrées", () => {
  it("contient les 12 mois de saints et les vacances préchargées", () => {
    assert.equal(SAINTS.length, 12);
    assert.equal(SAINTS[0].length, 31);
    assert.ok(VACANCES.length >= 20);
  });
});

describe("agenda annuel", () => {
  it("numérote chaque jour de 2026 à 2040 selon la semaine contenant le 4 janvier", () => {
    const debut = annee => {
      const quatre = Date.UTC(annee, 0, 4);
      return quatre - ((new Date(quatre).getUTCDay() + 6) % 7) * 86400000;
    };
    for (let an = 2025; an <= 2041; an++) {
      const premier = debut(an);
      for (let t = premier; t < debut(an + 1); t += 86400000) {
        const date = new Date(t).toISOString().slice(0, 10);
        if (date < "2026-01-01" || date > "2040-12-31") continue;
        const locale = new Date(date + "T12:00:00");
        assert.equal(iso(locale), date);
        assert.equal(semaineISO(locale), 1 + Math.floor((t - premier) / 604800000), date);
      }
    }
  });

  it("conserve les fêtes qui tombent le jour du changement d’heure", () => {
    const { t } = evenements(2027);
    assert.deepEqual(new Set(t["2-28"]), new Set(["Pâques", "Heure d'été"]));
    assert.deepEqual(new Set(t["9-31"]), new Set(["Halloween", "Heure d'hiver"]));
  });

  it("reconstitue le livre dans l’ordre après pliage de toutes les feuilles", () => {
    for (const n of [116, 120, 148]) {
      const pages = Array.from({ length: n }, (_, i) => i + 1);
      const faces = imposerLivretA3(pages);
      const livre = [];
      for (let i = faces.length - 2; i >= 0; i -= 2) {
        const recto = faces[i], verso = faces[i + 1];
        livre.unshift(recto.droite, verso.gauche);
        livre.push(verso.droite, recto.gauche);
      }
      assert.deepEqual(livre, pages);
    }
  });
});
