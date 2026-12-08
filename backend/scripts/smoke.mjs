// Test rapid al API-ului, fără curl (merge la fel în PowerShell, Git Bash sau Linux).
// Rulare, cu serverul pornit în alt terminal:  npm run smoke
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

await pas("health", "GET", "/health", undefined, 200);
await pas("lista", "GET", "/comenzi", undefined, 200);
const nou = await pas("creare (elementul din tw.json)", "POST", "/comenzi", { titlu: "Din smoke test", gata: false, tip: "inel", prioritate: "aur-galben", client: "Test Client" }, 201);
await pas("citire după id", "GET", `/comenzi/${nou.id}`, undefined, 200);
await pas("modificare parțială", "PATCH", `/comenzi/${nou.id}`, { gata: true }, 200);
await pas("ștergere", "DELETE", `/comenzi/${nou.id}`, undefined, 204);
await pas("citire după ștergere", "GET", `/comenzi/${nou.id}`, undefined, 404);
await pas("POST cu obiect gol", "POST", "/comenzi", {}, 400);
await pas("POST cu titlu gol", "POST", "/comenzi", { titlu: "", tip: "inel", prioritate: "argint", client: "Ana" }, 400);
await pas("POST cu tip invalid", "POST", "/comenzi", { titlu: "X", tip: "nu-exista", prioritate: "argint", client: "Ana" }, 400);
await pas("livrare fără adresă", "POST", "/comenzi", { titlu: "X", tip: "inel", prioritate: "argint", client: "Ana", livrare: "livrare" }, 400);
await pas("id invalid", "GET", "/comenzi/abc", undefined, 400);
await pas("id inexistent", "GET", "/comenzi/999", undefined, 404);
await pas("rută necunoscută", "GET", "/ceva", undefined, 404);

console.log(esecuri === 0 ? "\nToate verificările au trecut." : `\n${esecuri} verificări au eșuat.`);
process.exit(esecuri === 0 ? 0 : 1);
