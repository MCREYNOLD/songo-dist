/* ===================================================
   SONGO — ajax.js
   Toutes les communications avec le serveur PHP :
   creation de partie, rejoindre, jouer un coup,
   polling de l'etat de la partie.
   =================================================== */

var PARTIE_URL  = "../server/creer_partie.php";
var REJOINDRE_URL = "../server/rejoindre.php";
var ACTION_URL  = "../server/action.php";
var STATUT_URL  = "../server/statut.php";

/* Intervalle du polling en millisecondes */
var INTERVALLE_POLLING = 2000;

/* Reference a l'intervalle pour pouvoir l'arreter */
var intervallePolling = null;

/* ---------------------------------------------------
   Creer une nouvelle partie
   Genere un code unique cote serveur
   --------------------------------------------------- */

function ajaxCreerPartie() {
  var token = getToken();

  afficherEcran("ecran-attente");

  var xhr = new XMLHttpRequest();
  xhr.open("POST", PARTIE_URL, true);
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");

  xhr.onreadystatechange = function() {
    if (xhr.readyState !== 4) return;

    if (xhr.status !== 200) {
      afficherEcran("ecran-accueil");
      alert("Erreur serveur lors de la creation de la partie.");
      return;
    }

    var reponse;
    try {
      reponse = JSON.parse(xhr.responseText);
    } catch (e) {
      afficherEcran("ecran-accueil");
      alert("Reponse invalide du serveur.");
      return;
    }

    if (reponse.succes) {
      /* Sauvegarder les infos de la partie */
      localStorage.setItem("songo_partie_id", reponse.partie_id);
      localStorage.setItem("songo_camp", "nord");

      /* Afficher le code a partager */
      document.getElementById("code-affiche").textContent = reponse.code;

      /* Lancer le polling pour detecter quand l'adversaire rejoint */
      demarrerPollingAttente();
    } else {
      afficherEcran("ecran-accueil");
      alert(reponse.message || "Impossible de creer la partie.");
    }
  };

  xhr.send("token=" + encodeURIComponent(token));
}

/* ---------------------------------------------------
   Rejoindre une partie via code
   --------------------------------------------------- */

function ajaxRejoindrePartie(code) {
  var token = getToken();

  var xhr = new XMLHttpRequest();
  xhr.open("POST", REJOINDRE_URL, true);
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");

  xhr.onreadystatechange = function() {
    if (xhr.readyState !== 4) return;

    if (xhr.status !== 200) {
      document.getElementById("msg-code").textContent = "Erreur serveur. Reessayez.";
      return;
    }

    var reponse;
    try {
      reponse = JSON.parse(xhr.responseText);
    } catch (e) {
      document.getElementById("msg-code").textContent = "Reponse invalide du serveur.";
      return;
    }

    if (reponse.succes) {
      localStorage.setItem("songo_partie_id", reponse.partie_id);
      localStorage.setItem("songo_camp", "sud");

      fermerModalCode();
      demarrerPartie(reponse.etat);
    } else {
      document.getElementById("msg-code").textContent = reponse.message || "Code invalide.";
    }
  };

  xhr.send(
    "token=" + encodeURIComponent(token) +
    "&code=" + encodeURIComponent(code.toUpperCase())
  );
}

/* ---------------------------------------------------
   Envoyer un coup joue au serveur
   --------------------------------------------------- */

function ajaxJouerCoup(caseId) {
  var token    = getToken();
  var partieId = localStorage.getItem("songo_partie_id");

  if (!partieId) return;

  var xhr = new XMLHttpRequest();
  xhr.open("POST", ACTION_URL, true);
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");

  xhr.onreadystatechange = function() {
    if (xhr.readyState !== 4) return;

    if (xhr.status !== 200) {
      afficherMessage("Erreur serveur lors du coup.");
      return;
    }

    var reponse;
    try {
      reponse = JSON.parse(xhr.responseText);
    } catch (e) {
      afficherMessage("Reponse invalide du serveur.");
      return;
    }

    if (reponse.succes) {
      appliquerEtat(reponse.etat);

      if (reponse.etat.termine) {
        arreterPolling();
        afficherFinPartie(reponse.etat);
      }
    } else {
      afficherMessage(reponse.message || "Coup invalide.");
    }
  };

  xhr.send(
    "token="      + encodeURIComponent(token)    +
    "&partie_id=" + encodeURIComponent(partieId) +
    "&case_id="   + encodeURIComponent(caseId)
  );
}

/* ---------------------------------------------------
   Polling : attente qu'un adversaire rejoigne
   --------------------------------------------------- */

function demarrerPollingAttente() {
  arreterPolling();
  intervallePolling = setInterval(function() {
    ajaxVerifierAttente();
  }, INTERVALLE_POLLING);
}

function ajaxVerifierAttente() {
  var token    = getToken();
  var partieId = localStorage.getItem("songo_partie_id");

  if (!partieId) return;

  var xhr = new XMLHttpRequest();
  xhr.open("POST", STATUT_URL, true);
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");

  xhr.onreadystatechange = function() {
    if (xhr.readyState !== 4) return;
    if (xhr.status !== 200) return;

    var reponse;
    try {
      reponse = JSON.parse(xhr.responseText);
    } catch (e) {
      return;
    }

    if (reponse.statut === "en_cours") {
      arreterPolling();
      demarrerPartie(reponse.etat);
    }
  };

  xhr.send(
    "token="      + encodeURIComponent(token)    +
    "&partie_id=" + encodeURIComponent(partieId) +
    "&action=verifier_attente"
  );
}

/* ---------------------------------------------------
   Polling : surveiller l'etat pendant la partie
   --------------------------------------------------- */

function demarrerPollingPartie() {
  arreterPolling();
  intervallePolling = setInterval(function() {
    ajaxGetEtat();
  }, INTERVALLE_POLLING);
}

function ajaxGetEtat() {
  var token    = getToken();
  var partieId = localStorage.getItem("songo_partie_id");

  if (!partieId) return;

  var xhr = new XMLHttpRequest();
  xhr.open("POST", STATUT_URL, true);
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");

  xhr.onreadystatechange = function() {
    if (xhr.readyState !== 4) return;
    if (xhr.status !== 200) return;

    var reponse;
    try {
      reponse = JSON.parse(xhr.responseText);
    } catch (e) {
      return;
    }

    if (reponse.etat) {
      appliquerEtat(reponse.etat);

      if (reponse.etat.termine) {
        arreterPolling();
        afficherFinPartie(reponse.etat);
      }
    }
  };

  xhr.send(
    "token="      + encodeURIComponent(token)    +
    "&partie_id=" + encodeURIComponent(partieId) +
    "&action=get_etat"
  );
}

/* ---------------------------------------------------
   Arreter le polling
   --------------------------------------------------- */

function arreterPolling() {
  if (intervallePolling !== null) {
    clearInterval(intervallePolling);
    intervallePolling = null;
  }
}

/* ---------------------------------------------------
   Annuler l'attente (avant qu'un adversaire rejoigne)
   --------------------------------------------------- */

function annulerAttente() {
  arreterPolling();
  localStorage.removeItem("songo_partie_id");
  localStorage.removeItem("songo_camp");
  afficherEcran("ecran-accueil");
}
