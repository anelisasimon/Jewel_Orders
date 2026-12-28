import { Router } from "express";
import { pool } from "../db.js";
import { construiesteFactura, numarFactura } from "../factura.js";
import { creeazaNotificare } from "../notificari-db.js";
import { requireAdmin } from "../middleware/auth.js";
import { CAMPURI_BLOCATE, CURIER, parseId, valideazaComanda } from "../validation.js";

const router = Router();

// Regula de proprietate: clientul filtrează după req.user.id (id-ul din token),
// niciodată după un user_id trimis de client. Administratorul (atelierul) vede toate comenzile.
const esteAdmin = (user) => user.rol === "admin";

// JOIN cu categorii, ca răspunsul să conțină și numele categoriei
const SELECT_COMANDA = `
  SELECT c.id, c.titlu, c.tip, c.prioritate, c.client, c.etapa, c.gata, c.termen, c.pret,
         c.produs_id, c.descriere, c.livrare, c.adresa, c.categorie_id,
         c.plata_metoda, c.plata_status, c.plata_la, c.cantitate,
         c.curier_status, c.curier_la, c.notificare_email,
         k.nume AS categorie_nume, c.created_at, c.user_id, u.nume AS cont_nume, u.email AS cont_email
  FROM comenzi c
  LEFT JOIN categorii k ON k.id = c.categorie_id
  LEFT JOIN users u ON u.id = c.user_id
`;

// Cheile primite de la client (validate) și coloanele lor din tabel.
// Numele coloanelor din UPDATE vin de aici, nu din ce trimite clientul.
export const COLOANE = {
  titlu: "titlu",
  tip: "tip",
  prioritate: "prioritate",
  client: "client",
  etapa: "etapa",
  gata: "gata",
  termen: "termen",
  pret: "pret",
  cantitate: "cantitate",
  produsId: "produs_id",
  descriere: "descriere",
  livrare: "livrare",
  adresa: "adresa",
  categorie_id: "categorie_id",
  plata_metoda: "plata_metoda",
  notificare_email: "notificare_email",
};

// MariaDB întoarce BOOLEAN ca 0 sau 1 și DATE gol ca NULL; frontendul așteaptă true/false și ""
function mapComanda(row) {
  const { produs_id, termen, ...rest } = row;
  return {
    ...rest,
    gata: Boolean(row.gata),
    notificare_email: Boolean(row.notificare_email),
    termen: termen ?? "",
    produsId: produs_id,
    factura_numar: numarFactura(row.id, row.created_at),
    // lucrul a început sau s-a plătit: clientul nu mai schimbă singur câmpurile din CAMPURI_BLOCATE
    blocata: row.etapa >= 1 || row.plata_status === "platita",
  };
}

// "" (fără termen) se salvează ca NULL
export const pentruDB = (cheie, valoare) => (cheie === "termen" && valoare === "" ? null : valoare);

// Compară valori de același câmp (numere sau text); null și "" se tratează la fel
const egale = (a, b) => (a ?? "") === (b ?? "") || (typeof a === "number" || typeof b === "number" ? Number(a) === Number(b) : false);

// Clientul primește comanda doar dacă îi aparține (altfel 404); administratorul o primește oricând
async function getComanda(id, user) {
  const [rows] = esteAdmin(user)
    ? await pool.query(`${SELECT_COMANDA} WHERE c.id = ?`, [id])
    : await pool.query(`${SELECT_COMANDA} WHERE c.id = ? AND c.user_id = ?`, [id, user.id]);
  return rows.length ? mapComanda(rows[0]) : null;
}

// TEXT din baza de date devine obiect; același format se întoarce la toate rutele de cereri
export function mapCerere(row) {
  return { ...row, anterior: JSON.parse(row.anterior), modificari: JSON.parse(row.modificari) };
}

// Validează :id și încarcă comanda, sau răspunde cu 400 / 404
async function loadComanda(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Id invalid" });
    return null;
  }
  const comanda = await getComanda(id, req.user);
  if (!comanda) {
    res.status(404).json({ error: "Comanda nu există" });
    return null;
  }
  return comanda;
}

// GET /comenzi (întâi cele active, apoi cele livrate; cele mai noi primele)
router.get("/", async (req, res) => {
  const ordine = "ORDER BY c.gata ASC, c.created_at DESC, c.id DESC";
  const [rows] = esteAdmin(req.user)
    ? await pool.query(`${SELECT_COMANDA} ${ordine}`)
    : await pool.query(`${SELECT_COMANDA} WHERE c.user_id = ? ${ordine}`, [req.user.id]);
  res.json(rows.map(mapComanda));
});

// GET /comenzi/:id
router.get("/:id", async (req, res) => {
  const comanda = await loadComanda(req, res);
  if (comanda) res.json(comanda);
});

// POST /comenzi
router.post("/", async (req, res) => {
  const { erori, date } = valideazaComanda(req.body ?? {});
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }
  // Comanda cu card se trimite doar după ce clientul a plătit: interfața face întâi plata simulată
  // și abia apoi cere înregistrarea, cu plata_confirmata: true (nu se trimit date de card).
  const card = date.plata_metoda === "card";
  if (card && req.body?.plata_confirmata !== true) {
    return res.status(400).json({ error: "Comanda cu card se înregistrează doar după plată" });
  }
  // Semnele de întrebare țin datele în afara textului SQL: fără SQL injection
  const [result] = await pool.query(
    `INSERT INTO comenzi
       (user_id, categorie_id, titlu, tip, prioritate, client, etapa, gata, termen, pret, produs_id, descriere, livrare, adresa, plata_metoda, cantitate, notificare_email, plata_status, plata_la)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${card ? "NOW()" : "NULL"})`,
    [
      req.user.id,
      date.categorie_id,
      date.titlu,
      date.tip,
      date.prioritate,
      date.client,
      date.etapa,
      date.gata,
      pentruDB("termen", date.termen),
      date.pret,
      date.produsId,
      date.descriere,
      date.livrare,
      date.adresa,
      date.plata_metoda,
      date.cantitate,
      date.notificare_email,
      card ? "platita" : "neplatita",
    ]
  );
  res.status(201).json(await getComanda(result.insertId, req.user));
});

// PATCH /comenzi/:id (modificare parțială)
router.patch("/:id", async (req, res) => {
  const comanda = await loadComanda(req, res);
  if (!comanda) return;

  const { erori, date } = valideazaComanda(req.body ?? {}, { partial: true, existent: comanda });
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }

  // Clientul nu schimbă singur câmpurile blocate; pentru ele trimite o cerere de modificare (administratorul decide)
  if (comanda.blocata && !esteAdmin(req.user)) {
    const schimbate = CAMPURI_BLOCATE.filter((k) => k in date && !egale(date[k], comanda[k]));
    if (schimbate.length > 0) {
      return res.status(409).json({
        error: `Câmpuri blocate (${schimbate.join(", ")}): lucrul a început sau comanda e plătită. Trimite o cerere de modificare.`,
        campuri: schimbate,
      });
    }
  }

  // După plată, prețul și modalitatea de plată nu se mai schimbă (factura ar deveni greșită)
  if (comanda.plata_status === "platita") {
    const pretNou = "pret" in date && Number(date.pret) !== Number(comanda.pret);
    const metodaNoua = "plata_metoda" in date && date.plata_metoda !== comanda.plata_metoda;
    const cantitateNoua = "cantitate" in date && date.cantitate !== comanda.cantitate;
    if (pretNou || metodaNoua || cantitateNoua) {
      return res.status(400).json({ error: "Comanda este deja plătită: prețul, cantitatea și modalitatea de plată nu se mai pot modifica" });
    }
  }

  const chei = Object.keys(date).filter((k) => k in COLOANE); // doar câmpurile acceptate de valideazaComanda
  if (chei.length === 0) {
    return res.status(400).json({ error: "Nimic de actualizat" });
  }

  const set = chei.map((k) => `${COLOANE[k]} = ?`).join(", ");
  // loadComanda a verificat deja accesul; condiția user_id rămâne ca a doua plasă de siguranță pentru client
  const [acces, parametri] = esteAdmin(req.user) ? ["", []] : [" AND user_id = ?", [req.user.id]];
  await pool.query(`UPDATE comenzi SET ${set} WHERE id = ?${acces}`, [
    ...chei.map((k) => pentruDB(k, date[k])),
    comanda.id,
    ...parametri,
  ]);
  res.json(await getComanda(comanda.id, req.user));
});

// POST /comenzi/:id/plata
// Card: plata (simulată) o poate face clientul sau administratorul. Numerar: o confirmă doar administratorul,
// la predare. Serverul nu primește și nu păstrează date de card: formularul de card rămâne în browser.
router.post("/:id/plata", async (req, res) => {
  const comanda = await loadComanda(req, res);
  if (!comanda) return;
  if (comanda.plata_status === "platita") {
    return res.status(409).json({ error: "Comanda este deja plătită" });
  }
  if (comanda.plata_metoda === "cash" && !esteAdmin(req.user)) {
    return res.status(403).json({ error: "Plata în numerar se confirmă de atelier, la predare" });
  }
  await pool.query("UPDATE comenzi SET plata_status = 'platita', plata_la = NOW() WHERE id = ?", [comanda.id]);
  res.json(await getComanda(comanda.id, req.user));
});

// GET /comenzi/:id/factura (factura se calculează din comandă; același drept de acces ca la comandă)
router.get("/:id/factura", async (req, res) => {
  const comanda = await loadComanda(req, res);
  if (!comanda) return;
  res.json(construiesteFactura(comanda));
});

// POST /comenzi/:id/curier (doar administratorul): livrarea la domiciliu avansează câte un pas
const MESAJE_CURIER = {
  gata_predare: "Comanda este gata de predare către curier",
  preluata: "Comanda a fost preluată de curier",
  in_livrare: "Comanda este în livrare spre adresa ta",
  livrata: "Comanda a fost livrată",
};

router.post("/:id/curier", requireAdmin, async (req, res) => {
  const comanda = await loadComanda(req, res);
  if (!comanda) return;
  const { status } = req.body ?? {};
  if (!CURIER.includes(status)) {
    return res.status(400).json({ error: `status trebuie să fie unul din: ${CURIER.join(", ")}` });
  }
  if (comanda.livrare !== "livrare") {
    return res.status(400).json({ error: "Comanda se ridică din magazin: nu are livrare la domiciliu" });
  }
  if (comanda.etapa < 3) {
    return res.status(400).json({ error: "Comanda nu a ajuns încă la finisare" });
  }
  // Curierul preia doar comenzi plătite: cardul trebuie achitat înainte; numerarul se încasează la livrare
  if (comanda.plata_metoda === "card" && comanda.plata_status !== "platita") {
    return res.status(400).json({ error: "Comanda cu card nu este plătită: curierul nu o poate prelua" });
  }
  const urmator = CURIER[CURIER.indexOf(comanda.curier_status) + 1];
  if (status !== urmator) {
    return res.status(409).json({ error: urmator ? `Următorul pas este „${urmator}”` : "Comanda este deja livrată" });
  }

  // Livrată: comanda se închide (etapa finală, gata)
  if (status === "livrata") {
    // Numerarul se încasează de curier la livrare, deci comanda devine plătită
    await pool.query(
      `UPDATE comenzi SET curier_status = ?, curier_la = NOW(), gata = TRUE, etapa = 4,
         plata_status = 'platita', plata_la = COALESCE(plata_la, NOW()) WHERE id = ?`,
      [status, comanda.id]
    );
  } else {
    await pool.query("UPDATE comenzi SET curier_status = ?, curier_la = NOW() WHERE id = ?", [status, comanda.id]);
  }

  // E-mail simulat, doar dacă clientul l-a cerut, când comanda pleacă spre domiciliu
  if (status === "in_livrare" && comanda.notificare_email) {
    await creeazaNotificare({
      userId: comanda.user_id,
      comandaId: comanda.id,
      tip: "email",
      subiect: `Comanda ta „${comanda.titlu}” este în drum spre tine`,
      mesaj: `Bună, ${comanda.client}! Curierul a preluat comanda și o livrează la adresa: ${comanda.adresa}. Factura ${comanda.factura_numar} este disponibilă în cont.`,
      catre: comanda.cont_email,
    });
  } else if (status === "livrata" || status === "preluata") {
    await creeazaNotificare({ userId: comanda.user_id, comandaId: comanda.id, subiect: MESAJE_CURIER[status], mesaj: `Comanda „${comanda.titlu}”: ${MESAJE_CURIER[status].toLowerCase()}.` });
  }
  res.json(await getComanda(comanda.id, req.user));
});

// POST /comenzi/:id/cereri: clientul cere schimbări la câmpurile blocate; GET: istoricul cererilor comenzii
router.post("/:id/cereri", async (req, res) => {
  const comanda = await loadComanda(req, res);
  if (!comanda) return;
  if (esteAdmin(req.user)) {
    return res.status(400).json({ error: "Administratorul modifică direct comanda, fără cerere" });
  }
  const { modificari, motiv } = req.body ?? {};
  if (typeof motiv !== "undefined" && (typeof motiv !== "string" || motiv.trim().length > 300)) {
    return res.status(400).json({ error: "motiv trebuie să fie text de maximum 300 de caractere" });
  }
  const { erori, date } = valideazaComanda(modificari ?? {}, { partial: true, existent: comanda });
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }
  // doar câmpurile blocate care chiar se schimbă contează
  const chei = CAMPURI_BLOCATE.filter((k) => k in date && !egale(date[k], comanda[k]));
  if (chei.length === 0) {
    return res.status(400).json({ error: "Nu ai cerut nicio schimbare la câmpurile blocate" });
  }
  if (comanda.plata_status === "platita" && chei.some((k) => ["pret", "cantitate", "plata_metoda"].includes(k))) {
    return res.status(400).json({ error: "Comanda este plătită: prețul, cantitatea și modalitatea de plată nu se pot schimba" });
  }
  const [deja] = await pool.query("SELECT id FROM cereri_modificare WHERE comanda_id = ? AND status = 'in_asteptare'", [comanda.id]);
  if (deja.length > 0) {
    return res.status(409).json({ error: "Există deja o cerere în așteptare pentru această comandă" });
  }
  const pick = (obiect) => Object.fromEntries(chei.map((k) => [k, obiect[k] ?? null]));
  const [result] = await pool.query(
    "INSERT INTO cereri_modificare (comanda_id, user_id, anterior, modificari, motiv) VALUES (?, ?, ?, ?, ?)",
    [comanda.id, req.user.id, JSON.stringify(pick(comanda)), JSON.stringify(pick(date)), (motiv ?? "").trim()]
  );
  const [rows] = await pool.query("SELECT * FROM cereri_modificare WHERE id = ?", [result.insertId]);
  res.status(201).json(mapCerere(rows[0]));
});

router.get("/:id/cereri", async (req, res) => {
  const comanda = await loadComanda(req, res);
  if (!comanda) return;
  const [rows] = await pool.query("SELECT * FROM cereri_modificare WHERE comanda_id = ? ORDER BY id DESC", [comanda.id]);
  res.json(rows.map(mapCerere));
});

// DELETE /comenzi/:id
router.delete("/:id", async (req, res) => {
  const comanda = await loadComanda(req, res);
  if (!comanda) return;
  const [acces, parametri] = esteAdmin(req.user) ? ["", []] : [" AND user_id = ?", [req.user.id]];
  await pool.query(`DELETE FROM comenzi WHERE id = ?${acces}`, [comanda.id, ...parametri]);
  res.status(204).end();
});

export default router;
