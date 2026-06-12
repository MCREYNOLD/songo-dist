<?php
// ===================================================
// SONGO — statut.php
// API : polling de l'etat de la partie
// Utilisee par le client toutes les 2 secondes
//
// Actions POST :
//   action=verifier_attente  -> detecter si adversaire a rejoint
//   action=get_etat          -> retourner l'etat actuel de la partie
//
// POST : token= partie_id= action=
// ===================================================

require_once 'config.php';

$token    = isset($_POST['token'])     ? trim($_POST['token'])     : '';
$partieId = isset($_POST['partie_id']) ? (int) $_POST['partie_id'] : 0;
$action   = isset($_POST['action'])    ? trim($_POST['action'])    : '';

if ($partieId <= 0) {
    repondreErreur('Identifiant de partie manquant.');
}

$conn   = getConnexion();
$joueur = authentifierToken($conn, $token);

// ---------------------------------------------------
// Charger la partie avec les pseudos
// ---------------------------------------------------

$stmt = $conn->prepare(
    "SELECT p.*, jn.pseudo AS pseudo_nord, js.pseudo AS pseudo_sud
     FROM parties p
     LEFT JOIN joueurs jn ON jn.id = p.joueur_nord
     LEFT JOIN joueurs js ON js.id = p.joueur_sud
     WHERE p.id = ?"
);
$stmt->bind_param('i', $partieId);
$stmt->execute();
$resultat = $stmt->get_result();
$partie   = $resultat->fetch_assoc();
$stmt->close();

if (!$partie) {
    $conn->close();
    repondreErreur('Partie introuvable.');
}

// ---------------------------------------------------
// Action : verifier_attente
// Appelee par le createur de la partie en attente
// ---------------------------------------------------

if ($action === 'verifier_attente') {

    if ($partie['statut'] === 'en_cours') {
        // L'adversaire a rejoint : retourner l'etat complet
        $etat = construireEtat(
            $partie,
            $partie['pseudo_nord'],
            $partie['pseudo_sud']
        );

        $conn->close();

        repondreSucces([
            'statut' => 'en_cours',
            'etat'   => $etat
        ]);

    } elseif ($partie['statut'] === 'attente') {
        $conn->close();
        repondreSucces(['statut' => 'attente']);

    } else {
        $conn->close();
        repondreSucces(['statut' => 'terminee']);
    }
}

// ---------------------------------------------------
// Action : get_etat
// Appelee par les deux joueurs pendant la partie
// pour synchroniser l'etat (polling)
// ---------------------------------------------------

elseif ($action === 'get_etat') {

    // Verifier que ce joueur participe a la partie
    $estNord = ($partie['joueur_nord'] == $joueur['id']);
    $estSud  = ($partie['joueur_sud']  == $joueur['id']);

    if (!$estNord && !$estSud) {
        $conn->close();
        repondreErreur('Vous ne participez pas a cette partie.');
    }

    $etat = construireEtat(
        $partie,
        $partie['pseudo_nord'],
        $partie['pseudo_sud']
    );

    $conn->close();

    repondreSucces(['etat' => $etat]);

} else {
    $conn->close();
    repondreErreur('Action non reconnue.');
}
?>
