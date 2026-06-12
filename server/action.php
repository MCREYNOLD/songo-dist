<?php
// ===================================================
// SONGO — action.php
// API : traiter un coup joue par un joueur
// ===================================================

require_once 'config.php';

$token    = isset($_POST['token'])     ? trim($_POST['token'])     : '';
$partieId = isset($_POST['partie_id']) ? (int) $_POST['partie_id'] : 0;
$caseId   = isset($_POST['case_id'])   ? trim($_POST['case_id'])   : '';

if ($partieId <= 0 || empty($caseId)) {
    repondreErreur('Parametres manquants.');
}

$conn   = getConnexion();
$joueur = authentifierToken($conn, $token);

// Charger la partie
$stmt = $conn->prepare(
    "SELECT p.*, jn.pseudo AS pseudo_nord, js.pseudo AS pseudo_sud
     FROM parties p
     LEFT JOIN joueurs jn ON jn.id = p.joueur_nord
     LEFT JOIN joueurs js ON js.id = p.joueur_sud
     WHERE p.id = ? AND p.statut = 'en_cours' AND p.termine = 0"
);
$stmt->bind_param('i', $partieId);
$stmt->execute();
$resultat = $stmt->get_result();
$partie = $resultat->fetch_assoc();
$stmt->close();

if (!$partie) {
    $conn->close();
    repondreErreur('Partie introuvable ou terminee.');
}

$estNord = ($partie['joueur_nord'] == $joueur['id']);
$estSud  = ($partie['joueur_sud']  == $joueur['id']);
$tourActuel = $partie['tour'];

if (($tourActuel === 'nord' && !$estNord) || ($tourActuel === 'sud' && !$estSud)) {
    $conn->close();
    repondreErreur("Ce n'est pas votre tour de jouer.");
}

$campCase  = (strtolower($caseId[0]) === 'n') ? 'nord' : 'sud';
$indexDepart = ((int)$caseId[1]) - 1; 

if ($campCase !== $tourActuel) {
    $conn->close();
    repondreErreur("Vous ne pouvez jouer que dans votre camp.");
}

$cases_nord = csvVersTableau($partie['cases_nord']);
$cases_sud  = csvVersTableau($partie['cases_sud']);

$grainesCase = ($tourActuel === 'nord') ? $cases_nord[$indexDepart] : $cases_sud[$indexDepart];
if ($grainesCase == 0) {
    $conn->close();
    repondreErreur("La case choisie est vide.");
}

// ---------------------------------------------------
// Règle de Solidarité
// ---------------------------------------------------
$campAdverse = ($tourActuel === 'nord') ? 'sud' : 'nord';
$adverseVide = true;
$casesAdverses = ($campAdverse === 'nord') ? $cases_nord : $cases_sud;
foreach ($casesAdverses as $g) {
    if ($g > 0) { $adverseVide = false; break; }
}

if ($adverseVide) {
    $maxEnvoye = -1;
    $meilleursCoups = [];
    $coupsAuMoins7 = [];

    for ($i = 0; $i < 7; $i++) {
        $gCase = ($tourActuel === 'nord') ? $cases_nord[$i] : $cases_sud[$i];
        if ($gCase == 0) continue;

        $simNord = $cases_nord; $simSud = $cases_sud;
        $fPosRoute = 0;
        distribuerGraines($tourActuel, $i, $simNord, $simSud, $fPosRoute);

        $envoyees = 0;
        for ($k = 0; $k < 7; $k++) {
            if ($campAdverse === 'nord') {
                $envoyees += ($simNord[$k] - $cases_nord[$k]);
            } else {
                $envoyees += ($simSud[$k] - $cases_sud[$k]);
            }
        }

        if ($envoyees >= 7) {
            $coupsAuMoins7[] = $i;
        }
        if ($envoyees > $maxEnvoye) {
            $maxEnvoye = $envoyees;
            $meilleursCoups = [$i];
        } elseif ($envoyees === $maxEnvoye) {
            $meilleursCoups[] = $i;
        }
    }

    if (!empty($coupsAuMoins7)) {
        if (!in_array($indexDepart, $coupsAuMoins7)) {
            $conn->close();
            repondreErreur("Solidarite : Vous devez choisir un coup qui apporte au moins 7 graines a l'adversaire.");
        }
    } else {
        if (!in_array($indexDepart, $meilleursCoups)) {
            $conn->close();
            repondreErreur("Solidarite : Aucun coup n'atteint 7 graines. Vous devez alimenter au maximum ($maxEnvoye graines).");
        }
    }
}

// ---------------------------------------------------
// Distribution & Prises
// ---------------------------------------------------
$finalPosRoute = 0;
distribuerGraines($tourActuel, $indexDepart, $cases_nord, $cases_sud, $finalPosRoute);

$grainesPrises = calculerPrises($tourActuel, $finalPosRoute, $cases_nord, $cases_sud);

$nouveauScoreNord = (int)$partie['score_nord'];
$nouveauScoreSud  = (int)$partie['score_sud'];

if ($tourActuel === 'nord') {
    $nouveauScoreNord += $grainesPrises;
} else {
    $nouveauScoreSud += $grainesPrises;
}

// Changement de tour et vérification fin de partie
$prochainTour = ($tourActuel === 'nord') ? 'sud' : 'nord';
$termine = 0;
$vainqueur = null;

$totalGraines = array_sum($cases_nord) + array_sum($cases_sud);

if ($totalGraines < 10) {
    $termine = 1;
    $nouveauScoreNord += array_sum($cases_nord);
    $nouveauScoreSud  += array_sum($cases_sud);
    $cases_nord = [0,0,0,0,0,0,0];
    $cases_sud  = [0,0,0,0,0,0,0];
}

if ($nouveauScoreNord >= 40) {
    $termine = 1; $vainqueur = 'nord';
} elseif ($nouveauScoreSud >= 40) {
    $termine = 1; $vainqueur = 'sud';
} elseif ($termine === 1) {
    if ($nouveauScoreNord > $nouveauScoreSud) $vainqueur = 'nord';
    elseif ($nouveauScoreSud > $nouveauScoreNord) $vainqueur = 'sud';
    else $vainqueur = 'nul';
}

$csvNord = tableauVersCSV($cases_nord);
$csvSud  = tableauVersCSV($cases_sud);

$stmt = $conn->prepare(
    "UPDATE parties 
     SET cases_nord = ?, cases_sud = ?, score_nord = ?, score_sud = ?, tour = ?, termine = ?, vainqueur = ?
     WHERE id = ?"
);
$stmt->bind_param('ssiisssi', $csvNord, $csvSud, $nouveauScoreNord, $nouveauScoreSud, $prochainTour, $termine, $vainqueur, $partieId);
$stmt->execute();
$stmt->close();

$stmt = $conn->prepare(
    "INSERT INTO coups (partie_id, joueur_id, camp, case_id, graines_prises) VALUES (?, ?, ?, ?, ?)"
);
$stmt->bind_param('iissi', $partieId, $joueur['id'], $tourActuel, $caseId, $grainesPrises);
$stmt->execute();
$stmt->close();

$partieMAJ = [
    'cases_nord' => $csvNord,
    'cases_sud'  => $csvSud,
    'score_nord' => $nouveauScoreNord,
    'score_sud'  => $nouveauScoreSud,
    'tour'       => $prochainTour,
    'termine'    => (bool)$termine,
    'vainqueur'  => $vainqueur
];

$etat = construireEtat($partieMAJ, $partie['pseudo_nord'], $partie['pseudo_sud']);
$conn->close();
repondreSucces(['etat' => $etat]);


// ===================================================
// UTILS DE GESTION DU CIRCUIT UNIQUE (N7->N1->S7->S1)
// ===================================================

function getRouteBases() {
    return [
        ['camp' => 'nord', 'index' => 6], // [0]  N7
        ['camp' => 'nord', 'index' => 5], // [1]  N6
        ['camp' => 'nord', 'index' => 4], // [2]  N5
        ['camp' => 'nord', 'index' => 3], // [3]  N4
        ['camp' => 'nord', 'index' => 2], // [4]  N3
        ['camp' => 'nord', 'index' => 1], // [5]  N2
        ['camp' => 'nord', 'index' => 0], // [6]  N1
        ['camp' => 'sud',  'index' => 6], // [7]  S7
        ['camp' => 'sud',  'index' => 5], // [8]  S6
        ['camp' => 'sud',  'index' => 4], // [9]  S5
        ['camp' => 'sud',  'index' => 3], // [10] S4
        ['camp' => 'sud',  'index' => 2], // [11] S3
        ['camp' => 'sud',  'index' => 1], // [12] S2
        ['camp' => 'sud',  'index' => 0]  // [13] S1
    ];
}

function distribuerGraines($campDepart, $indexDepart, &$cases_nord, &$cases_sud, &$finalPosRoute) {
    $nbGraines = ($campDepart === 'nord') ? $cases_nord[$indexDepart] : $cases_sud[$indexDepart];
    if ($campDepart === 'nord') { $cases_nord[$indexDepart] = 0; } 
    else { $cases_sud[$indexDepart] = 0; }

    $route = getRouteBases();
    $posRoute = -1;
    foreach ($route as $i => $cell) {
        if ($cell['camp'] === $campDepart && $cell['index'] === $indexDepart) {
            $posRoute = $i;
            break;
        }
    }

    $grainesDistribuees = 0;
    $currPos = $posRoute;

    while ($grainesDistribuees < $nbGraines) {
        $currPos = ($currPos + 1) % 14;
        if ($currPos == $posRoute) { continue; } // Ignorer la case d'origine

        $c = $route[$currPos]['camp'];
        $idx = $route[$currPos]['index'];

        if ($c === 'nord') { $cases_nord[$idx]++; } 
        else { $cases_sud[$idx]++; }
        $grainesDistribuees++;
    }
    $finalPosRoute = $currPos;
}

function calculerPrises($campJoueur, $finalPosRoute, &$cases_nord, &$cases_sud) {
    $route = getRouteBases();
    $cellFinale = $route[$finalPosRoute];
    $campAdverse = ($campJoueur === 'nord') ? 'sud' : 'nord';

    // On ne prend que chez l'adversaire
    if ($cellFinale['camp'] !== $campAdverse) { return 0; }

    $grainesPrises = 0;
    $currPos = $finalPosRoute;
    $estPriseDirecte = true;

    // Remonter à l'envers du circuit (sens horaire local)
    while (true) {
        $cell = $route[$currPos];
        if ($cell['camp'] !== $campAdverse) { break; }

        $idx = $cell['index'];
        $g = ($campAdverse === 'nord') ? $cases_nord[$idx] : $cases_sud[$idx];

        if ($g >= 2 && $g <= 4) {
            // Règle Songo : pas de prise directe sur la première case adverse (N1 pour Sud, S7 pour Nord)
            if ($estPriseDirecte) {
                if ($campJoueur === 'nord' && $idx === 6) { break; } // S7 protégé
                if ($campJoueur === 'sud'  && $idx === 0) { break; } // N1 protégé
            }

            $grainesPrises += $g;
            if ($campAdverse === 'nord') { $cases_nord[$idx] = 0; } 
            else { $cases_sud[$idx] = 0; }
            $estPriseDirecte = false;
        } else {
            break; 
        }

        $currPos = ($currPos - 1 + 14) % 14;
    }

    return $grainesPrises;
}