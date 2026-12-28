// Test rapid al API-ului, fără curl (merge la fel în PowerShell, Git Bash sau Linux).
// Rulare, cu serverul și baza de date pornite:  npm run smoke
const BASE = process.env.API_URL || "http://localhost:3001";
let esecuri = 0;

async function pas(nume, metoda, cale, body, asteptat) {
  const res = await fetch(`${BASE}${cale}`, {
    method: metoda,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const ok = res.status === asteptat;
  if (!ok) esecuri++;
  console.log(`${ok ? "OK  " : "EROARE"} ${metoda} ${cale} -> ${res.status} (așteptat ${asteptat})  ${nume}`);
  if (text) console.log("      ", text.length > 150 ? text.slice(0, 150) + "..." : text);
  return text ? JSON.parse(text) : null;
}

function verifica(nume, conditie) {
  if (!conditie) esecuri++;
  console.log(`${conditie ? "OK  " : "EROARE"} ${nume}`);
}

await pas("health", "GET", "/health", undefined, 200);

// ---- CRUD ----
const lista = await pas("lista", "GET", "/comenzi", undefined, 200);
verifica("lista conține numele categoriei (JOIN)", lista.some((c) => c.categorie_nume));
verifica("gata este boolean, nu 0/1", lista.every((c) => typeof c.gata === "boolean"));
verifica("elementele active sunt înaintea celor livrate", lista.findIndex((c) => c.gata) === -1 || lista.slice(lista.findIndex((c) => c.gata)).every((c) => c.gata));

const nou = await pas("creare (elementul din tw.json)", "POST", "/comenzi", { titlu: "Din smoke test", gata: false, tip: "inel", prioritate: "aur-galben", client: "Test Client", categorie_id: 1 }, 201);
verifica("comanda creată are categorie_nume", typeof nou.categorie_nume === "string");
await pas("citire după id", "GET", `/comenzi/${nou.id}`, undefined, 200);
const modificat = await pas("modificare parțială", "PATCH", `/comenzi/${nou.id}`, { gata: true, categorie_id: 4 }, 200);
verifica("PATCH a schimbat gata și categoria", modificat.gata === true && modificat.categorie_id === 4 && modificat.categorie_nume === "Cercei");
const faraCat = await pas("scoatere categorie", "PATCH", `/comenzi/${nou.id}`, { categorie_id: null }, 200);
verifica("fără categorie => categorie_nume null", faraCat.categorie_id === null && faraCat.categorie_nume === null);
await pas("ștergere", "DELETE", `/comenzi/${nou.id}`, undefined, 204);
await pas("citire după ștergere", "GET", `/comenzi/${nou.id}`, undefined, 404);

// ---- validare ----
await pas("POST cu obiect gol", "POST", "/comenzi", {}, 400);
await pas("POST cu titlu gol", "POST", "/comenzi", { titlu: "", tip: "inel", prioritate: "argint", client: "Ana" }, 400);
await pas("POST cu tip invalid", "POST", "/comenzi", { titlu: "X", tip: "nu-exista", prioritate: "argint", client: "Ana" }, 400);
await pas("livrare fără adresă", "POST", "/comenzi", { titlu: "X", tip: "inel", prioritate: "argint", client: "Ana", livrare: "livrare" }, 400);
await pas("categorie_id de tip greșit", "POST", "/comenzi", { titlu: "X", tip: "inel", prioritate: "argint", client: "Ana", categorie_id: "abc" }, 400);
await pas("id invalid", "GET", "/comenzi/abc", undefined, 400);
await pas("id inexistent", "GET", "/comenzi/999999", undefined, 404);
await pas("rută necunoscută", "GET", "/ceva", undefined, 404);

// ---- categorii ----
const categorii = await pas("lista de categorii", "GET", "/categorii", undefined, 200);
verifica("există cel puțin o categorie, cu id și nume", categorii.length > 0 && categorii.every((c) => c.id && c.nume));
const eroareFk = await pas("categorie inexistentă (cheie străină)", "POST", "/comenzi", { titlu: "Lab", tip: "inel", prioritate: "argint", client: "Ana", categorie_id: 99999 }, 400);
verifica("mesaj clar, nu 500", eroareFk.error === "Categoria nu există");

// ---- SQL injection: titlul este salvat ca text simplu ----
const periculos = `x'); DROP TABLE comenzi; --`;
const inj = await pas("titlu cu comandă SQL", "POST", "/comenzi", { titlu: periculos, tip: "inel", prioritate: "argint", client: "Ana" }, 201);
verifica("titlul este salvat exact ca text", inj.titlu === periculos);
await pas("tabela comenzi există în continuare", "GET", "/comenzi", undefined, 200);
await pas("curățare", "DELETE", `/comenzi/${inj.id}`, undefined, 204);
await pas("GET /comenzi/1 OR 1=1 nu întoarce 200", "GET", "/comenzi/1%20OR%201=1", undefined, 400);

console.log(esecuri === 0 ? "\nToate verificările au trecut." : `\n${esecuri} verificări au eșuat.`);
process.exit(esecuri === 0 ? 0 : 1);
