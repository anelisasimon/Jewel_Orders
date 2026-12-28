-- Schema JewelOrders, Etapa 11
-- Rulează automat la prima pornire a containerului de MariaDB
-- (montat în /docker-entrypoint-initdb.d prin docker-compose.yml).
-- Tabela entității este "comenzi"; users și categorii rămân ca în ghid.

-- Fără această linie, diacriticele se pot salva greșit
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS jewelorders
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE jewelorders;

DROP TABLE IF EXISTS comenzi;
DROP TABLE IF EXISTS categorii;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nume VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  parola_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categorii (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nume VARCHAR(50) NOT NULL UNIQUE
);

-- Valorile ENUM trebuie să fie identice cu cele din validation.js și din constants.js:
--   tip         = TIPURI    (inel, bratara, colier, cercei)
--   prioritate  = METALE    (câmpul "prioritate" din tw.json este metalul prețios)
--   livrare     = LIVRARI   (ridicare, livrare)
CREATE TABLE comenzi (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  categorie_id INT UNSIGNED NULL,
  titlu VARCHAR(100) NOT NULL,
  tip ENUM('inel', 'bratara', 'colier', 'cercei') NOT NULL,
  prioritate ENUM('aur-galben', 'aur-alb', 'argint', 'platina') NOT NULL,
  client VARCHAR(60) NOT NULL,
  etapa TINYINT UNSIGNED NOT NULL DEFAULT 0,
  gata BOOLEAN NOT NULL DEFAULT FALSE,
  termen DATE NULL,
  pret DECIMAL(10, 2) NOT NULL DEFAULT 0,
  produs_id VARCHAR(50) NULL,
  descriere VARCHAR(500) NOT NULL DEFAULT '',
  livrare ENUM('ridicare', 'livrare') NOT NULL DEFAULT 'ridicare',
  adresa VARCHAR(200) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_comenzi_etapa CHECK (etapa BETWEEN 0 AND 4),
  CONSTRAINT fk_comenzi_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_comenzi_categorie
    FOREIGN KEY (categorie_id) REFERENCES categorii (id) ON DELETE SET NULL,
  INDEX idx_comenzi_user (user_id)
);

-- Date inițiale
INSERT INTO categorii (nume) VALUES
  ('Inele & Verighete'), ('Coliere & Pandantive'), ('Brățări'), ('Cercei');

-- Utilizatori demo, parola pentru amândoi: parola123 (hash bcrypt, cost 10)
INSERT INTO users (id, nume, email, parola_hash) VALUES
  (1, 'Ana Demo', 'ana@jewelorders.local',
   '$2b$10$ExsZqvtJ2S8zsl72atuZK.zkhlmGWgFdwUcL2ygLadBRo5D8p8Zkm'),
  (2, 'Bogdan Demo', 'bogdan@jewelorders.local',
   '$2b$10$ExsZqvtJ2S8zsl72atuZK.zkhlmGWgFdwUcL2ygLadBRo5D8p8Zkm');

-- Comenzi diferite pentru fiecare utilizator, ca separarea datelor să se poată demonstra
INSERT INTO comenzi
  (user_id, categorie_id, titlu, tip, prioritate, client, etapa, gata, termen, pret, produs_id, descriere, livrare, adresa)
VALUES
  (1, 1, 'Inel Solitar cu Diamant', 'inel', 'aur-galben', 'Maria Popescu', 2, FALSE, '2026-12-12', 4500, 'inel-solitar', '', 'ridicare', ''),
  (1, 3, 'Brățară Tennis', 'bratara', 'aur-alb', 'Andrei Ionescu', 4, TRUE, '2026-11-02', 3200, 'bratara-tennis', '', 'livrare', 'Str. Florilor nr. 8, București'),
  (1, 2, 'Colier cu Pandantiv Inimă', 'colier', 'argint', 'Elena Dumitru', 0, FALSE, '2026-12-20', 680, 'colier-inima', '', 'ridicare', ''),
  (1, 2, 'Colier cu Perlă', 'colier', 'aur-galben', 'Carmen Vasile', 4, TRUE, '2026-10-30', 1850, 'colier-perla', '', 'ridicare', ''),
  (2, 4, 'Cercei cu Smarald', 'cercei', 'aur-galben', 'Ioana Marinescu', 3, FALSE, '2026-11-26', 2900, 'cercei-smarald', '', 'ridicare', ''),
  (2, 1, 'Verighete personalizate', 'inel', 'platina', 'Radu și Ana Stan', 1, FALSE, '2026-11-10', 5600, NULL, 'Pereche de verighete, gravură interioară cu data nunții.', 'livrare', 'Bd. Unirii nr. 21, București'),
  (2, NULL, 'Comandă fără categorie', 'cercei', 'argint', 'Client Test', 0, FALSE, NULL, 420, NULL, '', 'ridicare', '');
