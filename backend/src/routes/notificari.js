import { Router } from "express";
import { pool } from "../db.js";
import { parseId } from "../validation.js";

const router = Router();

// Rezumat pentru antet: mesaje necitite și, pentru administrator, cererile care așteaptă un răspuns
router.get("/rezumat", async (req, res) => {
  const [[necitite]] = await pool.query("SELECT COUNT(*) AS n FROM notificari WHERE user_id = ? AND citita = FALSE", [req.user.id]);
  let cereri = 0;
  if (req.user.rol === "admin") {
    const [[r]] = await pool.query("SELECT COUNT(*) AS n FROM cereri_modificare WHERE status = 'in_asteptare'");
    cereri = r.n;
  }
  res.json({ necitite: Number(necitite.n), cereri_in_asteptare: Number(cereri) });
});

// Mesajele utilizatorului, cele mai noi primele (doar ale lui)
router.get("/", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM notificari WHERE user_id = ? ORDER BY id DESC LIMIT 100", [req.user.id]);
  res.json(rows.map((r) => ({ ...r, citita: Boolean(r.citita) })));
});

router.post("/citite", async (req, res) => {
  await pool.query("UPDATE notificari SET citita = TRUE WHERE user_id = ?", [req.user.id]);
  res.status(204).end();
});

router.post("/:id/citita", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Id invalid" });
  const [result] = await pool.query("UPDATE notificari SET citita = TRUE WHERE id = ? AND user_id = ?", [id, req.user.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: "Mesajul nu există" });
  res.status(204).end();
});

export default router;
