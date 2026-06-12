<?php
// ===================================================
// SONGO — rejoindre.php
// API : rejoindre une partie existante via code
// Le joueur qui rejoint devient joueur Sud.
// POST : token= code=
// ===================================================

require_once 'config.php';

$token = isset($_POST['token']) ? trim($_POST['token'])          : '';
$code  = isset($_POST['code'])  ? trim(strtoupper($_POST['code'])) : '';

if (empty($code)) {
    repondreErreur('Code de partie manquant.');
}

$conn   = getConnexion();
$joueur = authentifierToken($conn, $token);

// Rechercher la partie correspondant au code
$stmt = $conn->prepare(
    "SELECT p.*, j.pseudo AS pseudo_nord
     FROM parties p
     LEFT JOIN joueurs j ON j.id = p.joueur_nord
     WHERE p.code = ? AND p.statut = 'attente'"
);
$stmt->bind_param('s', $code);
$stmt->execute();
$resultat = $stmt->get_result();
$partie   = $resultat->fetch_assoc();
$stmt->close();

if (!$partie) {
    $conn->close();
    repondreErreur('Code invalide ou partie deja commencee.');
}

// Empecher de rejoindre sa propre partie
if ($partie['joueur_nord'] == $joueur['id']) {
    $conn->close();
    repondreErreur('Vous ne pouvez pas rejoindre votre propre partie.');
}

// Ajouter le joueur comme Sud et demarrer la partie
$stmt = $conn->prepare(
    "UPDATE parties
     SET joueur_sud = ?, statut = 'en_cours'
     WHERE id = ?"
);
$stmt->bind_param('ii', $joueur['id'], $partie['id']);

if (!$stmt->execute()) {
    $stmt->close();
    $conn->close();
    repondreErreur('Impossible de rejoindre la partie.');
}
$stmt->close();

// Construire l'etat initial a retourner
$etat = construireEtat($partie, $partie['pseudo_nord'], $joueur['pseudo']);

$conn->close();

repondreSucces([
    'partie_id' => $partie['id'],
    'etat'      => $etat
]);
?>
