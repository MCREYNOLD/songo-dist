<?php
// ===================================================
// SONGHO — auth.php
// API : inscription, connexion, deconnexion
// Actions POST attendues :
//   action=inscription  pseudo= mdp=
//   action=connexion    pseudo= mdp=
//   action=deconnexion  token=
// ===================================================

require_once 'config.php';

$action = isset($_POST['action']) ? trim($_POST['action']) : '';

switch ($action) {

    // ---------------------------------------------------
    case 'inscription':
    // ---------------------------------------------------
        $pseudo = isset($_POST['pseudo']) ? trim($_POST['pseudo']) : '';
        $mdp    = isset($_POST['mdp'])    ? $_POST['mdp']          : '';

        if (strlen($pseudo) < 3) {
            repondreErreur('Le pseudo doit contenir au moins 3 caracteres.');
        }
        if (strlen($mdp) < 4) {
            repondreErreur('Le mot de passe doit contenir au moins 4 caracteres.');
        }

        // Caracteres autorises dans le pseudo
        if (!preg_match('/^[a-zA-Z0-9_-]+$/', $pseudo)) {
            repondreErreur('Le pseudo ne peut contenir que des lettres, chiffres, _ et -.');
        }

        $conn = getConnexion();

        // Verifier si le pseudo existe deja
        $stmt = $conn->prepare('SELECT id FROM joueurs WHERE pseudo = ?');
        $stmt->bind_param('s', $pseudo);
        $stmt->execute();
        $stmt->store_result();

        if ($stmt->num_rows > 0) {
            $stmt->close();
            $conn->close();
            repondreErreur('Ce pseudo est deja utilise.');
        }
        $stmt->close();

        // Hacher le mot de passe
        $mdpHash = password_hash($mdp, PASSWORD_BCRYPT);

        // Inserer le joueur
        $stmt = $conn->prepare(
            'INSERT INTO joueurs (pseudo, mdp_hash) VALUES (?, ?)'
        );
        $stmt->bind_param('ss', $pseudo, $mdpHash);

        if (!$stmt->execute()) {
            $stmt->close();
            $conn->close();
            repondreErreur('Erreur lors de la creation du compte.');
        }

        $stmt->close();
        $conn->close();
        repondreSucces(['message' => 'Compte cree avec succes.']);
        break;

    // ---------------------------------------------------
    case 'connexion':
    // ---------------------------------------------------
        $pseudo = isset($_POST['pseudo']) ? trim($_POST['pseudo']) : '';
        $mdp    = isset($_POST['mdp'])    ? $_POST['mdp']          : '';

        if (empty($pseudo) || empty($mdp)) {
            repondreErreur('Pseudo et mot de passe requis.');
        }

        $conn = getConnexion();

        $stmt = $conn->prepare(
            'SELECT id, mdp_hash FROM joueurs WHERE pseudo = ?'
        );
        $stmt->bind_param('s', $pseudo);
        $stmt->execute();
        $resultat = $stmt->get_result();
        $joueur   = $resultat->fetch_assoc();
        $stmt->close();

        if (!$joueur || !password_verify($mdp, $joueur['mdp_hash'])) {
            $conn->close();
            repondreErreur('Pseudo ou mot de passe incorrect.');
        }

        // Generer un token de session
        $token = bin2hex(random_bytes(32));

        $stmt = $conn->prepare(
            'UPDATE joueurs SET token = ?, connecte = 1 WHERE id = ?'
        );
        $stmt->bind_param('si', $token, $joueur['id']);
        $stmt->execute();
        $stmt->close();
        $conn->close();

        repondreSucces(['token' => $token]);
        break;

    // ---------------------------------------------------
    case 'deconnexion':
    // ---------------------------------------------------
        $token = isset($_POST['token']) ? trim($_POST['token']) : '';

        if (empty($token)) {
            repondreErreur('Token manquant.');
        }

        $conn = getConnexion();

        $stmt = $conn->prepare(
            'UPDATE joueurs SET token = NULL, connecte = 0 WHERE token = ?'
        );
        $stmt->bind_param('s', $token);
        $stmt->execute();
        $stmt->close();
        $conn->close();

        repondreSucces(['message' => 'Deconnexion reussie.']);
        break;

    // ---------------------------------------------------
    default:
    // ---------------------------------------------------
        repondreErreur('Action non reconnue.');
        break;
}
?>
