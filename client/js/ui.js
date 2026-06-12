/* ===================================================
   SONGO — ui.js
   Interface utilisateur : rendu graphique du plateau
   =================================================== */

function afficherEcran(idEcran) {
  var ecrans = ["ecran-accueil", "ecran-attente", "ecran-plateau"];
  for (var i = 0; i < ecrans.length; i++) {
    var el = document.getElementById(ecrans[i]);
    if (!el) continue;
    if (ecrans[i] === idEcran) { el.classList.remove("cache"); } 
    else { el.classList.add("cache"); }
  }
  if (idEcran === "ecran-accueil") {
    var pseudoEl = document.getElementById("pseudo-accueil");
    if (pseudoEl) pseudoEl.textContent = getPseudo();
  }
}

function afficherNomJoueurs(etatServeur) {
  var nomNord = document.getElementById("nom-nord");
  var nomSud  = document.getElementById("nom-sud");
  if (nomNord && etatServeur.pseudo_nord) nomNord.textContent = etatServeur.pseudo_nord;
  if (nomSud  && etatServeur.pseudo_sud)  nomSud.textContent  = etatServeur.pseudo_sud;
}

function rendreplateau() {
  var i;
  for (i = 0; i < 7; i++) { rendrCase("N" + (i + 1), "nord", i); }
  for (i = 0; i < 7; i++) { rendrCase("S" + (i + 1), "sud", i); }
}

function rendrCase(idElement, campCase, index) {
  var caseEl = document.getElementById(idElement);
  if (!caseEl) return;

  var graines = (campCase === "nord") ? etatJeu.cases_nord[index] : etatJeu.cases_sud[index];
  var nbrEl = caseEl.querySelector(".nombre-graines");
  if (nbrEl) nbrEl.textContent = graines;

  caseEl.classList.remove("jouable");

  // Liaison stricte avec la logique de solidarite
  if (etatJeu.tour === monCamp && campCase === monCamp && !etatJeu.termine) {
    var casesAutorisees = getCasesJouables(monCamp);
    if (casesAutorisees.indexOf(index) !== -1) {
      caseEl.classList.add("jouable");
    }
  }
}

function mettreAJourInfos() {
  var tourEl  = document.getElementById("info-tour");
  var scoreNEl = document.getElementById("score-nord");
  var scoreSEl = document.getElementById("score-sud");

  if (scoreNEl) scoreNEl.textContent = etatJeu.score_nord;
  if (scoreSEl) scoreSEl.textContent = etatJeu.score_sud;

  if (tourEl) {
    if (etatJeu.termine) { tourEl.textContent = "Partie terminee !"; } 
    else {
      if (etatJeu.tour === monCamp) { tourEl.textContent = "C'est votre tour de jouer !"; } 
      else { tourEl.textContent = "Attente de l'adversaire..."; }
    }
  }
}

function afficherFinPartie(etat) {
  var modal  = document.getElementById("modal-fin");
  var titreEl = document.getElementById("titre-fin");
  var texteEl = document.getElementById("texte-fin");

  if (!modal) return;

  var nomNord = document.getElementById("nom-nord");
  var nomSud  = document.getElementById("nom-sud");
  var pseudoNord = nomNord ? nomNord.textContent : "Nord";
  var pseudoSud  = nomSud  ? nomSud.textContent  : "Sud";

  if (etat.vainqueur === "nul") {
    if (titreEl) titreEl.textContent = "Match nul !";
    if (texteEl) texteEl.textContent = "Plus assez de graines ou score egalite. Nord : " + etat.score_nord + " | Sud : " + etat.score_sud;
  } else {
    var pseudoVainqueur = (etat.vainqueur === "nord") ? pseudoNord : pseudoSud;
    var scoreVainqueur  = (etat.vainqueur === "nord") ? etat.score_nord : etat.score_sud;
    var scorePerdant    = (etat.vainqueur === "nord") ? etat.score_sud  : etat.score_nord;
    if (titreEl) titreEl.textContent = pseudoVainqueur + " a gagne !";
    if (texteEl) texteEl.textContent = pseudoVainqueur + " remporte avec " + scoreVainqueur + " graines contre " + scorePerdant + ".";
  }

  modal.classList.remove("cache");
}

function fermerModalFin() {
  var modal = document.getElementById("modal-fin");
  if (modal) modal.classList.add("cache");
}

document.addEventListener("DOMContentLoaded", function() {
  var page = window.location.pathname.split("/").pop();
  if (page !== "jeu.html") return;

  var pseudoEl = document.getElementById("pseudo-accueil");
  if (pseudoEl) pseudoEl.textContent = getPseudo();

  var partieId = localStorage.getItem("songo_partie_id");
  if (partieId) {
    monCamp = localStorage.getItem("songo_camp");
    if (intervallePolling === null) { lancerPolling(); }
  } else {
    afficherEcran("ecran-accueil");
  }
  mettreAJourNavbar();
});