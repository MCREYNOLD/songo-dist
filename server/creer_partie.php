<?php
// ===================================================
// SONGO — creer_partie.php
// API : creer une nouvelle partie
// Le joueur createur devient joueur Nord.
// Un code unique de 6 caracteres est genere.
// POST : token=
// ===================================================

require_once 'config.php';

$token = isset($_POST['token']) ? trim($_POST['token']) : '';

$conn   = getConnexion();
$joueur = authentifierToken($conn, $token);

// Annuler les eventuelles parties en attente de ce joueur
$stmt = $conn->prepare(
    "UPDATE parties
     SET statut = 'terminee', termine = 1
     WHERE joueur_nord = ? AND statut = 'attente'"
);
$stmt->bind_param('i', $joueur['id']);
$stmt->execute();
$stmt->close();

// Generer un code unique
$code = genererCode($conn);

// Creer la partie avec le joueur comme Nord
$stmt = $conn->prepare(
    "INSERT INTO parties
        (code, joueur_nord, statut, cases_nord, cases_sud,
         score_nord, score_sud, tour)
     VALUES
        (?, ?, 'attente', '5,5,5,5,5,5,5', '5,5,5,5,5,5,5',
         0, 0, 'nord')"
);
$stmt->bind_param('si', $code, $joueur['id']);

if (!$stmt->execute()) {
    $stmt->close();
    $conn->close();
    repondreErreur('Impossible de creer la partie.');
}

$partieId = $conn->insert_id;
$stmt->close();
$conn->close();

repondreSucces([
    'partie_id' => $partieId,
    'code'      => $code
]);
?>
