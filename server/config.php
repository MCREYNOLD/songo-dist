<?php
// ===================================================
// SONGO — config.php
// Connexion a la base de donnees MySQL
// Fonctions utilitaires partagees par tous les scripts
// ===================================================

define('DB_HOST', 'localhost');
define('DB_NOM',  'songo_db');
define('DB_USER', 'root');
define('DB_PASS', '');

// ---------------------------------------------------
// Connexion a la base de donnees
// ---------------------------------------------------

function getConnexion() {
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NOM);

    if ($conn->connect_error) {
        repondreErreur('Connexion base de donnees impossible : ' . $conn->connect_error);
        exit;
    }

    $conn->set_charset('utf8');
    return $conn;
}

// ---------------------------------------------------
// Reponses JSON standardisees
// ---------------------------------------------------

function repondreSucces($donnees = []) {
    header('Content-Type: application/json; charset=utf-8');
    $donnees['succes'] = true;
    echo json_encode($donnees);
    exit;
}

function repondreErreur($message) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'succes'  => false,
        'message' => $message
    ]);
    exit;
}

// ---------------------------------------------------
// Verifier le token et retourner le joueur
// ---------------------------------------------------

function authentifierToken($conn, $token) {
    if (empty($token)) {
        repondreErreur('Token manquant.');
    }

    $stmt = $conn->prepare(
        'SELECT id, pseudo FROM joueurs WHERE token = ? AND connecte = 1'
    );
    $stmt->bind_param('s', $token);
    $stmt->execute();
    $resultat = $stmt->get_result();
    $joueur   = $resultat->fetch_assoc();
    $stmt->close();

    if (!$joueur) {
        repondreErreur('Session invalide. Veuillez vous reconnecter.');
    }

    return $joueur;
}

// ---------------------------------------------------
// Generer un code de partie unique (6 caracteres)
// ---------------------------------------------------

function genererCode($conn) {
    $caracteres = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    do {
        $code = '';
        for ($i = 0; $i < 6; $i++) {
            $code .= $caracteres[random_int(0, strlen($caracteres) - 1)];
        }
        // Verifier que le code n'existe pas deja
        $stmt = $conn->prepare('SELECT id FROM parties WHERE code = ?');
        $stmt->bind_param('s', $code);
        $stmt->execute();
        $stmt->store_result();
        $existe = $stmt->num_rows > 0;
        $stmt->close();
    } while ($existe);

    return $code;
}

// ---------------------------------------------------
// Convertir une chaine CSV en tableau d'entiers
// Ex : "5,5,3,0,2,5,5" => [5,5,3,0,2,5,5]
// ---------------------------------------------------

function csvVersTableau($csv) {
    return array_map('intval', explode(',', $csv));
}

// ---------------------------------------------------
// Convertir un tableau d'entiers en chaine CSV
// ---------------------------------------------------

function tableauVersCSV($tableau) {
    return implode(',', $tableau);
}

// ---------------------------------------------------
// Construire l'objet etat complet a retourner au client
// ---------------------------------------------------

function construireEtat($partie, $pseudoNord, $pseudoSud) {
    return [
        'cases_nord'   => csvVersTableau($partie['cases_nord']),
        'cases_sud'    => csvVersTableau($partie['cases_sud']),
        'score_nord'   => (int) $partie['score_nord'],
        'score_sud'    => (int) $partie['score_sud'],
        'tour'         => $partie['tour'],
        'termine'      => (bool) $partie['termine'],
        'vainqueur'    => $partie['vainqueur'],
        'pseudo_nord'  => $pseudoNord,
        'pseudo_sud'   => $pseudoSud
    ];
}

// ---------------------------------------------------
// Headers CORS pour les requetes AJAX locales
// ---------------------------------------------------

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}
?>
