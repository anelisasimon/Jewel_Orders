import { Router } from "express";
import { parseId, valideazaComanda } from "../validation.js";

const router = Router();

// Etapa 9: datele stau în memorie și se pierd la repornire (Etapa 10 le mută în MariaDB)
let comenzi = [
  { id: 1, titlu: "Inel Solitar cu Diamant", tip: "inel", prioritate: "aur-galben", etapa: 2, gata: false, client: "Maria Popescu", termen: "2026-12-12", pret: 4500, produsId: "inel-solitar", descriere: "", livrare: "ridicare", adresa: "" },
  { id: 2, titlu: "Brățară Tennis", tip: "bratara", prioritate: "aur-alb", etapa: 4, gata: true, client: "Andrei Ionescu", termen: "2026-11-02", pret: 3200, produsId: "bratara-tennis", descriere: "", livrare: "livrare", adresa: "Str. Florilor nr. 8, București" },
  { id: 3, titlu: "Colier cu Pandantiv Inimă", tip: "colier", prioritate: "argint", etapa: 0, gata: false, client: "Elena Dumitru", termen: "2026-12-20", pret: 680, produsId: "colier-inima", descriere: "", livrare: "ridicare", adresa: "" },
  { id: 4, titlu: "Cercei cu Smarald", tip: "cercei", prioritate: "aur-galben", etapa: 3, gata: false, client: "Ioana Marinescu", termen: "2026-11-26", pret: 2900, produsId: "cercei-smarald", descriere: "", livrare: "ridicare", adresa: "" },
  { id: 5, titlu: "Verighete personalizate", tip: "inel", prioritate: "platina", etapa: 1, gata: false, client: "Radu și Ana Stan", termen: "2026-11-10", pret: 5600, produsId: null, descriere: "Pereche de verighete, gravură interioară cu data nunții.", livrare: "livrare", adresa: "Bd. Unirii nr. 21, București" },
  { id: 6, titlu: "Colier cu Perlă", tip: "colier", prioritate: "aur-galben", etapa: 4, gata: true, client: "Carmen Vasile", termen: "2026-10-30", pret: 1850, produsId: "colier-perla", descriere: "", livrare: "ridicare", adresa: "" },
];
let nextId = 7;

// Validează :id și găsește elementul, sau răspunde cu 400 / 404
function gasesteIndex(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Id invalid" });
    return -1;
  }
  const index = comenzi.findIndex((c) => c.id === id);
  if (index === -1) {
    res.status(404).json({ error: "Comanda nu există" });
  }
  return index;
}

// GET /comenzi
router.get("/", (req, res) => {
  res.json(comenzi);
});

// GET /comenzi/:id
router.get("/:id", (req, res) => {
  const index = gasesteIndex(req, res);
  if (index === -1) return;
  res.json(comenzi[index]);
});

// POST /comenzi
router.post("/", (req, res) => {
  const { erori, date } = valideazaComanda(req.body ?? {});
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }
  const comanda = { id: nextId++, ...date };
  comenzi.push(comanda);
  res.status(201).json(comanda);
});

// PATCH /comenzi/:id (modificare parțială)
router.patch("/:id", (req, res) => {
  const index = gasesteIndex(req, res);
  if (index === -1) return;
  const { erori, date } = valideazaComanda(req.body ?? {}, { partial: true, existent: comenzi[index] });
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }
  comenzi[index] = { ...comenzi[index], ...date };
  res.json(comenzi[index]);
});

// DELETE /comenzi/:id
router.delete("/:id", (req, res) => {
  const index = gasesteIndex(req, res);
  if (index === -1) return;
  comenzi.splice(index, 1);
  res.status(204).end();
});

export default router;
