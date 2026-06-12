/* ===================================================
   SONGO — auth.js
   Gestion des comptes : inscription, connexion,
   deconnexion, session locale, statut navbar
   =================================================== */

var AUTH_URL = "../server/auth.php";

/* ---------------------------------------------------
   Utilitaires session (localStorage)
   --------------------------------------------------- */

function sauvegarderSession(pseudo, token) {
  localStorage.setItem("songo_pseudo", pseudo);
  localStorage.setItem("songo_token", token);
  localStorage.setItem("songo_connecte", "1");
}

function supprimerSession() {
  localStorage.removeItem("songo_pseudo");
  localStorage.removeItem("songo_token");
  localStorage.removeItem("songo_connecte");
  localStorage.removeItem("songo_partie_id");
  localStorage.removeItem("songo_camp");
}

function estConnecte() {
  return localStorage.getItem("songo_connecte") === "1";
}

function getPseudo() {
  return localStorage.getItem("songo_pseudo") || "";
}

function getToken() {
  return localStorage.getItem("songo_token") || "";
}

/* ---------------------------------------------------
   Mise a jour de la navbar (statut + pseudo)
   --------------------------------------------------- */

function mettreAJourNavbar() {
  var pointStatut  = document.getElementById("point-statut");
  var texteStatut  = document.getElementById("texte-statut");
  var pseudoNavbar = document.getElementById("pseudo-navbar");

  if (!pointStatut) return;

  if (estConnecte()) {
    pointStatut.classList.add("connecte");
    texteStatut.textContent  = "Connecte";
    pseudoNavbar.textContent = getPseudo();
  } else {
    pointStatut.classList.remove("connecte");
    texteStatut.textContent  = "Deconnecte";
    pseudoNavbar.textContent = "";
  }
}

/* ---------------------------------------------------
   Afficher un onglet (Connexion / Inscription)
   --------------------------------------------------- */

function afficherOnglet(onglet) {
  var formConnexion   = document.getElementById("form-connexion");
  var formInscription = document.getElementById("form-inscription");
  var tabConnexion    = document.getElementById("tab-connexion");
  var tabInscription  = document.getElementById("tab-inscription");

  if (!formConnexion) return;

  if (onglet === "connexion") {
    formConnexion.classList.remove("cache");
    formInscription.classList.add("cache");
    tabConnexion.classList.add("active");
    tabInscription.classList.remove("active");
  } else {
    formConnexion.classList.add("cache");
    formInscription.classList.remove("cache");
    tabConnexion.classList.remove("active");
    tabInscription.classList.add("active");
  }

  document.getElementById("msg-connexion").textContent   = "";
  document.getElementById("msg-inscription").textContent = "";
}

/* ---------------------------------------------------
   Afficher un message dans la page auth
   --------------------------------------------------- */

function afficherMsgAuth(idElement, texte, estErreur) {
  var el = document.getElementById(idElement);
  if (!el) return;
  el.textContent = texte;
  if (estErreur) {
    el.classList.remove("msg-succes");
  } else {
    el.classList.add("msg-succes");
  }
}

/* ---------------------------------------------------
   Inscription
   --------------------------------------------------- */

function sInscrire() {
  var pseudo = document.getElementById("reg-pseudo").value.trim();
  var mdp    = document.getElementById("reg-mdp").value;
  var mdp2   = document.getElementById("reg-mdp2").value;

  if (pseudo === "") {
    afficherMsgAuth("msg-inscription", "Veuillez saisir un pseudo.", true);
    return;
  }
  if (pseudo.length < 3) {
    afficherMsgAuth("msg-inscription", "Le pseudo doit contenir au moins 3 caracteres.", true);
    return;
  }
  if (mdp === "") {
    afficherMsgAuth("msg-inscription", "Veuillez saisir un mot de passe.", true);
    return;
  }
  if (mdp.length < 4) {
    afficherMsgAuth("msg-inscription", "Le mot de passe doit contenir au moins 4 caracteres.", true);
    return;
  }
  if (mdp !== mdp2) {
    afficherMsgAuth("msg-inscription", "Les mots de passe ne correspondent pas.", true);
    return;
  }

  var xhr = new XMLHttpRequest();
  xhr.open("POST", AUTH_URL, true);
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");

  xhr.onreadystatechange = function() {
    if (xhr.readyState !== 4) return;

    if (xhr.status !== 200) {
      afficherMsgAuth("msg-inscription", "Erreur serveur. Reessayez.", true);
      return;
    }

    var reponse;
    try {
      reponse = JSON.parse(xhr.responseText);
    } catch (e) {
      afficherMsgAuth("msg-inscription", "Reponse invalide du serveur.", true);
      return;
    }

    if (reponse.succes) {
      afficherMsgAuth("msg-inscription", "Compte cree. Vous pouvez vous connecter.", false);
      document.getElementById("reg-pseudo").value = "";
      document.getElementById("reg-mdp").value    = "";
      document.getElementById("reg-mdp2").value   = "";
      setTimeout(function() { afficherOnglet("connexion"); }, 1200);
    } else {
      afficherMsgAuth("msg-inscription", reponse.message || "Erreur lors de l'inscription.", true);
    }
  };

  xhr.send("action=inscription&pseudo=" + encodeURIComponent(pseudo) + "&mdp=" + encodeURIComponent(mdp));
}

/* ---------------------------------------------------
   Connexion
   --------------------------------------------------- */

function seConnecter() {
  var pseudo = document.getElementById("login-pseudo").value.trim();
  var mdp    = document.getElementById("login-mdp").value;

  if (pseudo === "") {
    afficherMsgAuth("msg-connexion", "Veuillez saisir votre pseudo.", true);
    return;
  }
  if (mdp === "") {
    afficherMsgAuth("msg-connexion", "Veuillez saisir votre mot de passe.", true);
    return;
  }

  var xhr = new XMLHttpRequest();
  xhr.open("POST", AUTH_URL, true);
  xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");

  xhr.onreadystatechange = function() {
    if (xhr.readyState !== 4) return;

    if (xhr.status !== 200) {
      afficherMsgAuth("msg-connexion", "Erreur serveur. Reessayez.", true);
      return;
    }

    var reponse;
    try {
      reponse = JSON.parse(xhr.responseText);
    } catch (e) {
      afficherMsgAuth("msg-connexion", "Reponse invalide du serveur.", true);
      return;
    }

    if (reponse.succes) {
      sauvegarderSession(pseudo, reponse.token);
      window.location.href = "jeu.html";
    } else {
      afficherMsgAuth("msg-connexion", reponse.message || "Pseudo ou mot de passe incorrect.", true);
    }
  };

  xhr.send("action=connexion&pseudo=" + encodeURIComponent(pseudo) + "&mdp=" + encodeURIComponent(mdp));
}

/* ---------------------------------------------------
   Deconnexion / Quitter
   --------------------------------------------------- */

function seDeconnecter(rediriger) {
  var token = getToken();

  if (token !== "") {
    var xhr = new XMLHttpRequest();
    xhr.open("POST", AUTH_URL, true);
    xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
    xhr.send("action=deconnexion&token=" + encodeURIComponent(token));
  }

  supprimerSession();

  if (rediriger) {
    window.location.href = "index.html";
  }
}

function quitterJeu() {
  if (confirm("Voulez-vous vraiment quitter le jeu ?")) {
    seDeconnecter(true);
  }
}

/* ---------------------------------------------------
   Menu hamburger
   --------------------------------------------------- */

function toggleMenu() {
  var menu = document.getElementById("menu-deroulant");
  if (!menu) return;
  menu.classList.toggle("cache");
}

function fermerMenu() {
  var menu = document.getElementById("menu-deroulant");
  if (!menu) return;
  menu.classList.add("cache");
}

/* Fermer le menu si on clique ailleurs */
document.addEventListener("click", function(e) {
  var hamburger = document.getElementById("menu-hamburger");
  var menu      = document.getElementById("menu-deroulant");
  if (!hamburger || !menu) return;
  if (!hamburger.contains(e.target) && !menu.contains(e.target)) {
    menu.classList.add("cache");
  }
});

/* ---------------------------------------------------
   Verification de session au chargement
   Sur jeu.html et regles.html : rediriger si non connecte
   Sur index.html : rediriger si deja connecte
   --------------------------------------------------- */

document.addEventListener("DOMContentLoaded", function() {
  var page = window.location.pathname.split("/").pop();

  if (page === "index.html" || page === "") {
    /* Page de connexion : si deja connecte, aller au jeu */
    if (estConnecte()) {
      window.location.href = "jeu.html";
    }
    /* Appliquer la classe body pour le fond sombre */
    document.body.classList.add("page-auth");
  } else {
    /* Pages jeu.html et regles.html : verifier la session */
    if (!estConnecte()) {
      window.location.href = "index.html";
      return;
    }
    mettreAJourNavbar();
  }
});
