// Test rapid al API-ului, fără curl (merge la fel în PowerShell, Git Bash sau Linux).
// Rulare, cu serverul și baza de date pornite:  npm run smoke
// Folosește conturile demo din database/schema.sql (parola123).
const BASE = process.env.API_URL || "http://localhost:3001";
let esecuri = 0;

async function cere(metoda, cale, { body, token } = {}) {
  const res = await fetch(`${BASE}${cale}`, {
    method: metoda,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null, text };
}

async function pas(nume, metoda, cale, opts, asteptat) {
  const r = await cere(metoda, cale, opts);
  const ok = r.status === asteptat;
  if (!ok) esecuri++;
  console.log(`${ok ? "OK  " : "EROARE"} ${metoda} ${cale} -> ${r.status} (așteptat ${asteptat})  ${nume}`);
  if (!ok && r.text) console.log("      ", r.text.slice(0, 150));
  return r.json;
}

function verifica(nume, conditie) {
  if (!conditie) esecuri++;
  console.log(`${conditie ? "OK  " : "EROARE"} ${nume}`);
}

await pas("health", "GET", "/health", {}, 200);

// ---- autentificare ----
const ana = await pas("login Ana", "POST", "/auth/login", { body: { email: "ana@jewelorders.local", parola: "parola123" } }, 200);
const bogdan = await pas("login Bogdan", "POST", "/auth/login", { body: { email: "bogdan@jewelorders.local", parola: "parola123" } }, 200);
verifica("răspunsul conține token și utilizator, fără hash", ana.token && ana.user.nume === "Ana Demo" && !("parola_hash" in ana.user));
const parolaGresita = await pas("parolă greșită", "POST", "/auth/login", { body: { email: "ana@jewelorders.local", parola: "gresita" } }, 401);
const emailInexistent = await pas("email inexistent", "POST", "/auth/login", { body: { email: "nimeni@jewelorders.local", parola: "parola123" } }, 401);
verifica("același mesaj pentru parolă greșită și email inexistent", parolaGresita.error === emailInexistent.error);

const unic = `smoke${Date.now()}@jewelorders.local`;
const nou = await pas("înregistrare", "POST", "/auth/register", { body: { nume: "Cont Smoke", email: unic, parola: "secreta123" } }, 201);
verifica("înregistrarea întoarce token", Boolean(nou.token));
await pas("email deja folosit", "POST", "/auth/register", { body: { nume: "Cont Smoke", email: unic, parola: "secreta123" } }, 409);
await pas("parolă prea scurtă", "POST", "/auth/register", { body: { nume: "X", email: "x@jewelorders.local", parola: "scurta" } }, 400);
await pas("email invalid", "POST", "/auth/register", { body: { nume: "X", email: "fara-arond", parola: "secreta123" } }, 400);
await pas("nume lipsă", "POST", "/auth/register", { body: { email: "y@jewelorders.local", parola: "secreta123" } }, 400);
const me = await pas("/auth/me cu token", "GET", "/auth/me", { token: ana.token }, 200);
verifica("/auth/me întoarce utilizatorul curent", me.email === "ana@jewelorders.local");

// ---- rute protejate ----
await pas("fără token", "GET", "/comenzi", {}, 401);
await pas("token invalid", "GET", "/comenzi", { token: "abc.def.ghi" }, 401);
await pas("categorii rămân publice", "GET", "/categorii", {}, 200);

// ---- proprietatea datelor ----
const listaAna = await pas("lista Anei", "GET", "/comenzi", { token: ana.token }, 200);
const listaBogdan = await pas("lista lui Bogdan", "GET", "/comenzi", { token: bogdan.token }, 200);
const idAna = new Set(listaAna.map((c) => c.id));
verifica("cei doi utilizatori văd liste diferite", listaAna.length > 0 && listaBogdan.length > 0 && listaBogdan.every((c) => !idAna.has(c.id)));
const listaNou = await pas("contul nou începe fără comenzi", "GET", "/comenzi", { token: nou.token }, 200);
verifica("lista contului nou este goală", listaNou.length === 0);

const alAnei = listaAna[0].id;
await pas("Bogdan citește comanda Anei", "GET", `/comenzi/${alAnei}`, { token: bogdan.token }, 404);
await pas("Bogdan modifică comanda Anei", "PATCH", `/comenzi/${alAnei}`, { token: bogdan.token, body: { gata: true } }, 404);
await pas("Bogdan șterge comanda Anei", "DELETE", `/comenzi/${alAnei}`, { token: bogdan.token }, 404);
await pas("comanda Anei există în continuare", "GET", `/comenzi/${alAnei}`, { token: ana.token }, 200);

// un user_id trimis de client este ignorat: comanda aparține celui din token
const creata = await pas("Ana creează o comandă cu user_id fals", "POST", "/comenzi", {
  token: ana.token,
  body: { titlu: "Din smoke test", gata: false, tip: "inel", prioritate: "aur-galben", client: "Test Client", categorie_id: 1, user_id: 2 },
}, 201);
await pas("comanda este a Anei, nu a lui Bogdan", "GET", `/comenzi/${creata.id}`, { token: bogdan.token }, 404);

// ---- CRUD, ca utilizator autentificat ----
await pas("citire după id", "GET", `/comenzi/${creata.id}`, { token: ana.token }, 200);
const modificata = await pas("modificare parțială", "PATCH", `/comenzi/${creata.id}`, { token: ana.token, body: { gata: true, categorie_id: 4 } }, 200);
verifica("PATCH a schimbat gata și categoria", modificata.gata === true && modificata.categorie_nume === "Cercei");
await pas("ștergere", "DELETE", `/comenzi/${creata.id}`, { token: ana.token }, 204);
await pas("citire după ștergere", "GET", `/comenzi/${creata.id}`, { token: ana.token }, 404);

// ---- validare și protecții din Etapa 10 ----
await pas("POST cu obiect gol", "POST", "/comenzi", { token: ana.token, body: {} }, 400);
await pas("POST cu tip invalid", "POST", "/comenzi", { token: ana.token, body: { titlu: "X", tip: "nu-exista", prioritate: "argint", client: "Ana" } }, 400);
await pas("id invalid", "GET", "/comenzi/abc", { token: ana.token }, 400);
const fk = await pas("categorie inexistentă", "POST", "/comenzi", { token: ana.token, body: { titlu: "Lab", tip: "inel", prioritate: "argint", client: "Ana", categorie_id: 99999 } }, 400);
verifica("mesaj clar pentru cheia străină", fk.error === "Categoria nu există");
const periculos = `x'); DROP TABLE comenzi; --`;
const inj = await pas("titlu cu comandă SQL", "POST", "/comenzi", { token: ana.token, body: { titlu: periculos, tip: "inel", prioritate: "argint", client: "Ana" } }, 201);
verifica("titlul este salvat ca text simplu", inj.titlu === periculos);
await pas("curățare", "DELETE", `/comenzi/${inj.id}`, { token: ana.token }, 204);
await pas("rută necunoscută", "GET", "/ceva", {}, 404);

console.log(esecuri === 0 ? "\nToate verificările au trecut." : `\n${esecuri} verificări au eșuat.`);
process.exit(esecuri === 0 ? 0 : 1);
