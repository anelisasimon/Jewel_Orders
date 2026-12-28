-- Schema JewelOrders, Etapa 11 + roluri (client / admin)
-- Rulează automat la prima pornire a containerului de MariaDB
-- (montat în /docker-entrypoint-initdb.d prin docker-compose.yml).
-- Tabela entității este "comenzi"; users și categorii rămân ca în ghid.

-- Fără această linie, diacriticele se pot salva greșit
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS jewelorders
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE jewelorders;

DROP TABLE IF EXISTS notificari;
DROP TABLE IF EXISTS cereri_modificare;
DROP TABLE IF EXISTS comenzi;
DROP TABLE IF EXISTS categorii;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nume VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  parola_hash VARCHAR(255) NOT NULL,
  -- client: vede doar comenzile lui; admin (atelierul): vede și gestionează toate comenzile
  rol ENUM('client', 'admin') NOT NULL DEFAULT 'client',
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
  -- pret = totalul comenzii (preț unitar × cantitate)
  pret DECIMAL(10, 2) NOT NULL DEFAULT 0,
  cantitate SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  produs_id VARCHAR(50) NULL,
  descriere VARCHAR(500) NOT NULL DEFAULT '',
  livrare ENUM('ridicare', 'livrare') NOT NULL DEFAULT 'ridicare',
  adresa VARCHAR(200) NOT NULL DEFAULT '',
  -- plata: numerar (limitat la 10.000 lei) sau card online (simulat; nu se păstrează date de card)
  plata_metoda ENUM('cash', 'card') NOT NULL DEFAULT 'cash',
  plata_status ENUM('neplatita', 'platita') NOT NULL DEFAULT 'neplatita',
  plata_la TIMESTAMP NULL DEFAULT NULL,
  -- livrarea la domiciliu: administratorul avansează statusul (preia curierul, în livrare, livrată)
  curier_status ENUM('nepredata', 'gata_predare', 'preluata', 'in_livrare', 'livrata') NOT NULL DEFAULT 'nepredata',
  curier_la TIMESTAMP NULL DEFAULT NULL,
  -- clientul poate cere e-mail (simulat) când comanda pleacă spre domiciliu
  notificare_email BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_comenzi_etapa CHECK (etapa BETWEEN 0 AND 4),
  CONSTRAINT chk_comenzi_cantitate CHECK (cantitate BETWEEN 1 AND 100),
  CONSTRAINT fk_comenzi_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_comenzi_categorie
    FOREIGN KEY (categorie_id) REFERENCES categorii (id) ON DELETE SET NULL,
  INDEX idx_comenzi_user (user_id)
);

-- Cereri de modificare: clientul cere schimbări la câmpurile blocate, administratorul le aprobă sau le respinge.
-- "anterior" și "modificari" păstrează JSON cu valorile vechi și cele cerute (doar câmpurile schimbate).
CREATE TABLE cereri_modificare (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  comanda_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  anterior TEXT NOT NULL,
  modificari TEXT NOT NULL,
  motiv VARCHAR(300) NOT NULL DEFAULT '',
  status ENUM('in_asteptare', 'aprobata', 'respinsa') NOT NULL DEFAULT 'in_asteptare',
  raspuns VARCHAR(300) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  rezolvata_la TIMESTAMP NULL DEFAULT NULL,
  CONSTRAINT fk_cereri_comanda FOREIGN KEY (comanda_id) REFERENCES comenzi (id) ON DELETE CASCADE,
  CONSTRAINT fk_cereri_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  INDEX idx_cereri_status (status)
);

-- Mesaje pentru utilizator: e-mailuri simulate (nu se trimite nimic în afara aplicației) și informări
CREATE TABLE notificari (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  comanda_id INT UNSIGNED NULL,
  tip ENUM('email', 'info') NOT NULL DEFAULT 'info',
  subiect VARCHAR(150) NOT NULL,
  mesaj VARCHAR(600) NOT NULL,
  catre VARCHAR(255) NULL,
  citita BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notificari_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_notificari_comanda FOREIGN KEY (comanda_id) REFERENCES comenzi (id) ON DELETE SET NULL,
  INDEX idx_notificari_user (user_id, citita)
);

-- Date inițiale
INSERT INTO categorii (nume) VALUES
  ('Inele & Verighete'), ('Coliere & Pandantive'), ('Brățări'), ('Cercei');

-- Utilizatori demo, parola pentru amândoi: parola123 (hash bcrypt, cost 10)
INSERT INTO users (id, nume, email, parola_hash, rol) VALUES
  (1, 'Ana Demo', 'ana@jewelorders.local',
   '$2b$10$ExsZqvtJ2S8zsl72atuZK.zkhlmGWgFdwUcL2ygLadBRo5D8p8Zkm', 'client'),
  (2, 'Bogdan Demo', 'bogdan@jewelorders.local',
   '$2b$10$ExsZqvtJ2S8zsl72atuZK.zkhlmGWgFdwUcL2ygLadBRo5D8p8Zkm', 'client'),
  -- Contul atelierului (parola demo: parola123). Cine se înregistrează devine mereu client.
  (3, 'Atelier Admin', 'admin@jewelorders.local',
   '$2b$10$ExsZqvtJ2S8zsl72atuZK.zkhlmGWgFdwUcL2ygLadBRo5D8p8Zkm', 'admin');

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

-- Exemple de plată: 1 = card, încă neachitat; 2 = card achitat; 4 = numerar încasat la predare
UPDATE comenzi SET plata_metoda = 'card' WHERE id = 1;
UPDATE comenzi SET plata_metoda = 'card', plata_status = 'platita', plata_la = '2026-10-20 12:00:00' WHERE id = 2;
UPDATE comenzi SET plata_status = 'platita', plata_la = '2026-10-30 15:30:00' WHERE id = 4;

-- Exemple pentru livrare și cereri: 2 = livrată de curier; 6 = comandă la domiciliu cu e-mail cerut;
-- o cerere de modificare în așteptare la comanda 1 (Ana vrea platină în loc de aur galben)
UPDATE comenzi SET curier_status = 'livrata', curier_la = '2026-11-02 11:00:00' WHERE id = 2;
UPDATE comenzi SET notificare_email = TRUE WHERE id = 6;
INSERT INTO cereri_modificare (comanda_id, user_id, anterior, modificari, motiv) VALUES
  (1, 1, '{"prioritate":"aur-galben","pret":4500}', '{"prioritate":"platina","pret":7200}',
   'Aș prefera platină în loc de aur galben, dacă se mai poate schimba.');
INSERT INTO notificari (user_id, comanda_id, tip, subiect, mesaj, catre, citita) VALUES
  (1, 2, 'info', 'Comanda a fost livrată', 'Comanda „Brățară Tennis” a fost livrată la adresa indicată. Mulțumim!', NULL, TRUE);
