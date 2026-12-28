// Validare pe server: datele de la client nu sunt niciodată de încredere.
// Valorile fixe de mai jos trebuie să fie identice cu cele din frontend (constants.js, catalog.js, utils.js).
export const TIPURI = ["inel", "bratara", "colier", "cercei"];
export const METALE = ["aur-galben", "aur-alb", "argint", "platina"]; // câmpul "prioritate" din tw.json
export const LIVRARI = ["ridicare", "livrare"];
export const PRODUSE = [
  "inel-solitar",
  "inel-safir",
  "bratara-tennis",
  "bratara-argint",
  "colier-inima",
  "colier-perla",
  "cercei-smarald",
  "cercei-platina",
];
export const PLATI = ["cash", "card"];
export const LIMITA_CASH = 10_000; // lei; peste această sumă plata în numerar nu este permisă
export const NR_ETAPE = 5;
// Câmpuri care se blochează pentru client când lucrul a început (etapa >= 1) sau comanda e plătită:
// se schimbă doar printr-o cerere de modificare aprobată de administrator
export const CAMPURI_BLOCATE = ["tip", "prioritate", "produsId", "descriere", "cantitate", "pret", "livrare", "plata_metoda"];
// Livrarea la domiciliu, în ordine; administratorul avansează câte un pas
export const CURIER = ["nepredata", "gata_predare", "preluata", "in_livrare", "livrata"]; // Proiectare, Turnare, Montare pietre, Finisare, Livrată

const TITLU_MAX = 100;
const CLIENT_MIN = 2;
const CLIENT_MAX = 60;
const DESCRIERE_MAX = 500;
const ADRESA_MIN = 8;
const ADRESA_MAX = 200;
const PRET_MAX = 10_000_000;
const CANTITATE_MAX = 100;

// Data trebuie să fie reală, în forma aaaa-ll-zz (ex. 2027-02-14), sau șir gol
function dataValida(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [a, l, z] = text.split("-").map(Number);
  const d = new Date(Date.UTC(a, l - 1, z));
  return d.getUTCFullYear() === a && d.getUTCMonth() === l - 1 && d.getUTCDate() === z;
}

const lipseste = (v) => v === undefined;

// partial = true pentru PATCH (se verifică doar câmpurile trimise)
// existent = comanda deja salvată (la PATCH), pentru verificările între câmpuri
export function valideazaComanda(body, { partial = false, existent = {} } = {}) {
  const erori = [];
  const date = {};

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { erori: ["corpul cererii trebuie să fie un obiect JSON"], date };
  }

  // titlu (obligatoriu la creare)
  if (!partial || !lipseste(body.titlu)) {
    if (typeof body.titlu !== "string" || body.titlu.trim() === "") {
      erori.push("titlu este obligatoriu");
    } else if (body.titlu.trim().length > TITLU_MAX) {
      erori.push(`titlu are maximum ${TITLU_MAX} de caractere`);
    } else {
      date.titlu = body.titlu.trim();
    }
  }

  // tip (obligatoriu la creare)
  if (!partial || !lipseste(body.tip)) {
    if (!TIPURI.includes(body.tip)) {
      erori.push(`tip trebuie să fie unul din: ${TIPURI.join(", ")}`);
    } else {
      date.tip = body.tip;
    }
  }

  // prioritate = metalul prețios (obligatoriu la creare)
  if (!partial || !lipseste(body.prioritate)) {
    if (!METALE.includes(body.prioritate)) {
      erori.push(`prioritate (metal) trebuie să fie una din: ${METALE.join(", ")}`);
    } else {
      date.prioritate = body.prioritate;
    }
  }

  // client (obligatoriu la creare)
  if (!partial || !lipseste(body.client)) {
    const client = typeof body.client === "string" ? body.client.trim() : "";
    if (client === "") {
      erori.push("client este obligatoriu");
    } else if (client.length < CLIENT_MIN) {
      erori.push(`client are minimum ${CLIENT_MIN} caractere`);
    } else if (client.length > CLIENT_MAX) {
      erori.push(`client are maximum ${CLIENT_MAX} de caractere`);
    } else {
      date.client = client;
    }
  }

  // gata (implicit false la creare)
  if (!lipseste(body.gata)) {
    if (typeof body.gata !== "boolean") erori.push("gata trebuie să fie true sau false");
    else date.gata = body.gata;
  } else if (!partial) {
    date.gata = false;
  }

  // etapa (implicit 0 la creare)
  if (!lipseste(body.etapa)) {
    if (!Number.isInteger(body.etapa) || body.etapa < 0 || body.etapa >= NR_ETAPE) {
      erori.push(`etapa trebuie să fie un număr întreg între 0 și ${NR_ETAPE - 1}`);
    } else {
      date.etapa = body.etapa;
    }
  } else if (!partial) {
    date.etapa = 0;
  }

  // termen: opțional, șir gol sau dată reală
  if (!lipseste(body.termen)) {
    if (typeof body.termen !== "string" || (body.termen !== "" && !dataValida(body.termen))) {
      erori.push("termen trebuie să fie o dată validă (aaaa-ll-zz) sau gol");
    } else {
      date.termen = body.termen;
    }
  } else if (!partial) {
    date.termen = "";
  }

  // pret: opțional, număr >= 0
  if (!lipseste(body.pret)) {
    if (typeof body.pret !== "number" || !Number.isFinite(body.pret) || body.pret < 0 || body.pret > PRET_MAX) {
      erori.push(`pret trebuie să fie un număr între 0 și ${PRET_MAX}`);
    } else {
      date.pret = body.pret;
    }
  } else if (!partial) {
    date.pret = 0;
  }

  // cantitate: număr întreg 1..100 (pret este totalul comenzii)
  if (!lipseste(body.cantitate)) {
    if (!Number.isInteger(body.cantitate) || body.cantitate < 1 || body.cantitate > CANTITATE_MAX) {
      erori.push(`cantitate trebuie să fie un număr întreg între 1 și ${CANTITATE_MAX}`);
    } else {
      date.cantitate = body.cantitate;
    }
  } else if (!partial) {
    date.cantitate = 1;
  }

  // produsId: din catalog sau null (piesă personalizată)
  if (!lipseste(body.produsId)) {
    if (body.produsId !== null && !PRODUSE.includes(body.produsId)) {
      erori.push("produsId nu există în catalog");
    } else {
      date.produsId = body.produsId;
    }
  } else if (!partial) {
    date.produsId = null;
  }

  // descriere: opțională
  if (!lipseste(body.descriere)) {
    if (typeof body.descriere !== "string" || body.descriere.trim().length > DESCRIERE_MAX) {
      erori.push(`descriere trebuie să fie text de maximum ${DESCRIERE_MAX} de caractere`);
    } else {
      date.descriere = body.descriere.trim();
    }
  } else if (!partial) {
    date.descriere = "";
  }

  // livrare + adresa
  if (!lipseste(body.livrare)) {
    if (!LIVRARI.includes(body.livrare)) erori.push(`livrare trebuie să fie una din: ${LIVRARI.join(", ")}`);
    else date.livrare = body.livrare;
  } else if (!partial) {
    date.livrare = "ridicare";
  }
  if (!lipseste(body.adresa)) {
    if (typeof body.adresa !== "string" || body.adresa.trim().length > ADRESA_MAX) {
      erori.push(`adresa trebuie să fie text de maximum ${ADRESA_MAX} de caractere`);
    } else {
      date.adresa = body.adresa.trim();
    }
  } else if (!partial) {
    date.adresa = "";
  }

  // plata_metoda: numerar sau card (implicit numerar)
  if (!lipseste(body.plata_metoda)) {
    if (!PLATI.includes(body.plata_metoda)) erori.push(`plata_metoda trebuie să fie una din: ${PLATI.join(", ")}`);
    else date.plata_metoda = body.plata_metoda;
  } else if (!partial) {
    date.plata_metoda = "cash";
  }

  // notificare_email: opțional, true/false (e-mail simulat când comanda pleacă spre domiciliu)
  if (!lipseste(body.notificare_email)) {
    if (typeof body.notificare_email !== "boolean") erori.push("notificare_email trebuie să fie true sau false");
    else date.notificare_email = body.notificare_email;
  } else if (!partial) {
    date.notificare_email = false;
  }

  // categorie_id: null sau lipsă înseamnă fără categorie
  if (!lipseste(body.categorie_id)) {
    const c = body.categorie_id;
    if (c !== null && (!Number.isInteger(c) || c <= 0)) {
      erori.push("categorie_id trebuie să fie un id valid sau null");
    } else {
      date.categorie_id = c;
    }
  } else if (!partial) {
    date.categorie_id = null;
  }

  // Verificare între câmpuri: la livrare adresa este obligatorie
  const atins = !partial || "livrare" in date || "adresa" in date;
  if (atins && erori.length === 0) {
    const final = { ...existent, ...date };
    if (final.livrare === "livrare") {
      if ((final.adresa || "").length < ADRESA_MIN) {
        erori.push(`adresa de livrare este obligatorie (minimum ${ADRESA_MIN} caractere)`);
      }
    } else if (final.livrare === "ridicare") {
      date.adresa = ""; // la ridicare din magazin nu se păstrează adresa
    }
  }

  // Verificare între câmpuri: numerar doar până la limită (se verifică serverul, nu doar formularul)
  if (erori.length === 0 && (!partial || "pret" in date || "plata_metoda" in date)) {
    const final = { ...existent, ...date };
    if (final.plata_metoda === "cash" && Number(final.pret) > LIMITA_CASH) {
      erori.push(`plata în numerar nu poate depăși ${LIMITA_CASH.toLocaleString("ro-RO")} lei; alege plata cu cardul`);
    }
  }

  return { erori, date };
}

// Id-urile din adresă vin ca text; se acceptă doar numere întregi pozitive
export function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}
