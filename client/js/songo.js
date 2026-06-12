/* ===================================================
   SONGO — songo.js
   Moteur du jeu complet et synchronise avec le circuit
   =================================================== */

var etatJeu = {
  cases_nord : [5, 5, 5, 5, 5, 5, 5],
  cases_sud  : [5, 5, 5, 5, 5, 5, 5],
  tour       : "nord",
  score_nord : 0,
  score_sud  : 0,
  termine    : false,
  vainqueur  : null
};

var monCamp = null;

function initialiserEtat(etatServeur) {
  etatJeu.cases_nord = etatServeur.cases_nord.slice();
  etatJeu.cases_sud  = etatServeur.cases_sud.slice();
  etatJeu.tour       = etatServeur.tour;
  etatJeu.score_nord = etatServeur.score_nord;
  etatJeu.score_sud  = etatServeur.score_sud;
  etatJeu.termine    = etatServeur.termine;
  etatJeu.vainqueur  = etatServeur.vainqueur;
}

function appliquerEtat(etatServeur) {
  initialiserEtat(etatServeur);
  rendreplateau();
  mettreAJourInfos();
}

function getRouteBasesJS() {
  return [
    { camp: "nord", index: 6 }, // N7
    { camp: "nord", index: 5 }, // N6
    { camp: "nord", index: 4 }, // N5
    { camp: "nord", index: 3 }, // N4
    { camp: "nord", index: 2 }, // N3
    { camp: "nord", index: 1 }, // N2
    { camp: "nord", index: 0 }, // N1
    { camp: "sud",  index: 6 }, // S7
    { camp: "sud",  index: 5 }, // S6
    { camp: "sud",  index: 4 }, // S5
    { camp: "sud",  index: 3 }, // S4
    { camp: "sud",  index: 2 }, // S3
    { camp: "sud",  index: 1 }, // S2
    { camp: "sud",  index: 0 }  // S1
  ];
}

function simulerDistribution(campDepart, indexDepart) {
  var casesNord = etatJeu.cases_nord.slice();
  var casesSud  = etatJeu.cases_sud.slice();
  var nbGraines = (campDepart === "nord") ? casesNord[indexDepart] : casesSud[indexDepart];

  var route = getRouteBasesJS();
  var posRoute = -1;
  for (var i = 0; i < route.length; i++) {
    if (route[i].camp === campDepart && route[i].index === indexDepart) {
      posRoute = i;
      break;
    }
  }

  var grainesDistribuees = 0;
  var currPos = posRoute;
  var sequenceVisuelle = [];

  while (grainesDistribuees < nbGraines) {
    currPos = (currPos + 1) % 14;
    if (currPos === posRoute) { continue; }
    sequenceVisuelle.push(route[currPos]);
    grainesDistribuees++;
  }
  return sequenceVisuelle;
}

function getCasesJouables(camp) {
  var jouables = [];
  var campAdverse = (camp === "nord") ? "sud" : "nord";
  var casesJoueur = (camp === "nord") ? etatJeu.cases_nord : etatJeu.cases_sud;
  var casesAdverses = (campAdverse === "nord") ? etatJeu.cases_nord : etatJeu.cases_sud;

  var adverseVide = casesAdverses.every(function(g) { return g === 0; });

  if (!adverseVide) {
    for (var i = 0; i < 7; i++) {
      if (casesJoueur[i] > 0) jouables.push(i);
    }
    return jouables;
  }

  var maxEnvoye = -1;
  var meilleursCoups = [];
  var coupsAuMoins7 = [];

  for (var i = 0; i < 7; i++) {
    if (casesJoueur[i] === 0) continue;

    var seq = simulerDistribution(camp, i);
    var envoyees = seq.filter(function(cell) { return cell.camp === campAdverse; }).length;

    if (envoyees >= 7) { coupsAuMoins7.push(i); }
    if (envoyees > maxEnvoye) {
      maxEnvoye = envoyees;
      meilleursCoups = [i];
    } else if (envoyees === maxEnvoye) {
      meilleursCoups.push(i);
    }
  }

  return (coupsAuMoins7.length > 0) ? coupsAuMoins7 : meilleursCoups;
}

function verifierFinPartie() {
  var totalGraines = 0;
  var i;
  for (i = 0; i < 7; i++) {
    totalGraines += etatJeu.cases_nord[i] + etatJeu.cases_sud[i];
  }

  if (totalGraines < 10) {
    etatJeu.termine = true;
    for (i = 0; i < 7; i++) {
      etatJeu.score_nord += etatJeu.cases_nord[i];
      etatJeu.score_sud  += etatJeu.cases_sud[i];
    }
    determinerVainqueur();
    return true;
  }

  if (etatJeu.score_nord >= 40 || etatJeu.score_sud >= 40) {
    etatJeu.termine = true;
    determinerVainqueur();
    return true;
  }
  return false;
}

function determinerVainqueur() {
  if (etatJeu.score_nord >= 40) { etatJeu.vainqueur = "nord"; } 
  else if (etatJeu.score_sud >= 40) { etatJeu.vainqueur = "sud"; } 
  else {
    if (etatJeu.score_nord > etatJeu.score_sud) etatJeu.vainqueur = "nord";
    else if (etatJeu.score_sud > etatJeu.score_nord) etatJeu.vainqueur = "sud";
    else etatJeu.vainqueur = "nul";
  }
}

function creerPartie() {
  ajaxCreerPartie();
}