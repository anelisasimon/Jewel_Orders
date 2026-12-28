import express from "express";
import cors from "cors";
import comenziRouter from "./routes/comenzi.js";
import categoriiRouter from "./routes/categorii.js";
import authRouter from "./routes/auth.js";
import cereriRouter from "./routes/cereri.js";
import notificariRouter from "./routes/notificari.js";
import { requireAuth } from "./middleware/auth.js";

const app = express();

// CORS: browserul blochează cererile de pe :5173 către :3001
// dacă serverul nu spune explicit că le permite
app.use(cors({ origin: process.env.CORS_ORIGIN || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/ }));

// Transformă corpul JSON al cererii în req.body
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRouter);

// Tot ce e sub /comenzi cere un token valid
app.use("/comenzi", requireAuth, comenziRouter);
app.use("/cereri", requireAuth, cereriRouter);
app.use("/notificari", requireAuth, notificariRouter);
app.use("/categorii", categoriiRouter);

// Rută necunoscută
app.use((req, res) => {
  res.status(404).json({ error: "Ruta nu există" });
});

// Tratare centralizată a erorilor (Express 5 trimite aici și erorile async)
app.use((err, req, res, next) => {
  // JSON stricat în corpul cererii
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Corpul cererii nu este JSON valid" });
  }
  // Cheie străină invalidă, de exemplu categorie_id inexistent
  if (err.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({ error: "Categoria nu există" });
  }
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? "Eroare internă" : err.message });
});

export default app;
