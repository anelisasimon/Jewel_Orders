// Valorile fixe și etichetele lor, într-un singur loc.
export const TIPURI = [
  { value: "inel", label: "Inel" },
  { value: "bratara", label: "Brățară" },
  { value: "colier", label: "Colier" },
  { value: "cercei", label: "Cercei" },
];

export const METALE = [
  { value: "aur-galben", label: "Aur Galben 18K" },
  { value: "aur-alb", label: "Aur Alb 14K" },
  { value: "argint", label: "Argint 925" },
  { value: "platina", label: "Platină" },
];

export const ETICHETE_TIP = Object.fromEntries(TIPURI.map((t) => [t.value, t.label]));
export const ETICHETE_METAL = Object.fromEntries(METALE.map((m) => [m.value, m.label]));

export const ETICHETE_LIVRARE = {
  ridicare: "Ridicare din magazin",
  livrare: "Livrare la adresă",
};

// Categoria propusă automat când se alege tipul piesei (utilizatorul o poate schimba)
export const CATEGORIE_PE_TIP = {
  inel: "Inele & Verighete",
  colier: "Coliere & Pandantive",
  bratara: "Brățări",
  cercei: "Cercei",
};

// Plata: numerar (cu limită) sau card online simulat. Limita trebuie să fie aceeași cu cea din backend/src/validation.js.
export const LIMITA_CASH = 10000;
export const PLATI = [
  { value: "cash", label: "Numerar" },
  { value: "card", label: "Card online" },
];
export const ETICHETE_PLATA = Object.fromEntries(PLATI.map((p) => [p.value, p.label]));

// Livrarea cu curierul (aceleași valori ca în backend/src/validation.js, CURIER)
export const PASI_CURIER = [
  { value: "nepredata", label: "În atelier" },
  { value: "gata_predare", label: "Gata de predare" },
  { value: "preluata", label: "Preluată de curier" },
  { value: "in_livrare", label: "În livrare" },
  { value: "livrata", label: "Livrată" },
];
export const ETICHETE_CAMP = {
  tip: "Tip piesă",
  prioritate: "Metal prețios",
  produsId: "Piesă din catalog",
  descriere: "Detalii",
  cantitate: "Cantitate",
  pret: "Preț",
  livrare: "Primire",
  plata_metoda: "Plată",
};
export const ETICHETE_CERERE = { in_asteptare: "În așteptare", aprobata: "Aprobată", respinsa: "Respinsă" };

// Valoare de afișat pentru un câmp dintr-o cerere de modificare
export function arataValoare(camp, valoare) {
  if (valoare === null || valoare === undefined || valoare === "") return "—";
  if (camp === "tip") return ETICHETE_TIP[valoare] ?? valoare;
  if (camp === "prioritate") return ETICHETE_METAL[valoare] ?? valoare;
  if (camp === "livrare") return ETICHETE_LIVRARE[valoare] ?? valoare;
  if (camp === "plata_metoda") return ETICHETE_PLATA[valoare] ?? valoare;
  if (camp === "pret") return `${Number(valoare).toLocaleString("ro-RO")} lei`;
  return String(valoare);
}
