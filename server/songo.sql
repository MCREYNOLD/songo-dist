-- ===================================================
-- SONGO — songo.sql
-- Script de creation de la base de donnees
-- A importer dans phpMyAdmin ou via MySQL CLI
-- ===================================================

CREATE DATABASE IF NOT EXISTS songo_db
  CHARACTER SET utf8
  COLLATE utf8_general_ci;

USE songo_db;

-- ---------------------------------------------------
-- Table : joueurs
-- Stocke les comptes des joueurs
-- ---------------------------------------------------

CREATE TABLE IF NOT EXISTS joueurs (
  id         INT          NOT NULL AUTO_INCREMENT,
  pseudo     VARCHAR(50)  NOT NULL UNIQUE,
  mdp_hash   VARCHAR(255) NOT NULL,
  token      VARCHAR(64)  DEFAULT NULL,
  connecte   TINYINT(1)   NOT NULL DEFAULT 0,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- ---------------------------------------------------
-- Table : parties
-- Stocke chaque partie creee
-- ---------------------------------------------------

CREATE TABLE IF NOT EXISTS parties (
  id           INT          NOT NULL AUTO_INCREMENT,
  code         VARCHAR(6)   NOT NULL UNIQUE,
  joueur_nord  INT          DEFAULT NULL,
  joueur_sud   INT          DEFAULT NULL,
  statut       ENUM('attente','en_cours','terminee') NOT NULL DEFAULT 'attente',

  -- Etat du plateau (7 cases par camp, separees par virgule)
  cases_nord   VARCHAR(50)  NOT NULL DEFAULT '5,5,5,5,5,5,5',
  cases_sud    VARCHAR(50)  NOT NULL DEFAULT '5,5,5,5,5,5,5',

  -- Scores recoltes
  score_nord   INT          NOT NULL DEFAULT 0,
  score_sud    INT          NOT NULL DEFAULT 0,

  -- Tour actuel
  tour         ENUM('nord','sud') NOT NULL DEFAULT 'nord',

  -- Fin de partie
  termine      TINYINT(1)   NOT NULL DEFAULT 0,
  vainqueur    ENUM('nord','sud','nul') DEFAULT NULL,

  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_code (code),
  FOREIGN KEY (joueur_nord) REFERENCES joueurs(id) ON DELETE SET NULL,
  FOREIGN KEY (joueur_sud)  REFERENCES joueurs(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- ---------------------------------------------------
-- Table : coups
-- Historique de chaque coup joue
-- ---------------------------------------------------

CREATE TABLE IF NOT EXISTS coups (
  id         INT         NOT NULL AUTO_INCREMENT,
  partie_id  INT         NOT NULL,
  joueur_id  INT         NOT NULL,
  camp       ENUM('nord','sud') NOT NULL,
  case_id    VARCHAR(3)  NOT NULL,
  graines_prises INT     NOT NULL DEFAULT 0,
  played_at  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (partie_id) REFERENCES parties(id) ON DELETE CASCADE,
  FOREIGN KEY (joueur_id) REFERENCES joueurs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
