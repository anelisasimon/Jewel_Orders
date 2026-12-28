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
// ---- roluri: clientul și administratorul ----
const admin = await pas("login admin", "POST", "/auth/login", { body: { email: "admin@jewelorders.local", parola: "parola123" } }, 200);
verifica("admin are rol admin, Ana rol client", admin.user.rol === "admin" && ana.user.rol === "client");
const toate = await pas("admin vede lista tuturor comenzilor", "GET", "/comenzi", { token: admin.token }, 200);
verifica("admin vede comenzile mai multor conturi", new Set(toate.map((c) => c.user_id)).size >= 2 && toate.length >= 7);
verifica("fiecare comandă are numele contului", toate.every((c) => typeof c.cont_nume === "string"));
const aleAnei = await pas("lista Anei", "GET", "/comenzi", { token: ana.token }, 200);
verifica("clientul vede doar comenzile lui", aleAnei.every((c) => c.user_id === ana.user.id) && aleAnei.length < toate.length);
await pas("admin citește comanda unui client", "GET", `/comenzi/${alAnei}`, { token: admin.token }, 200);
const modAdmin = await pas("admin modifică etapa unei comenzi", "PATCH", `/comenzi/${alAnei}`, { token: admin.token, body: { etapa: 2 } }, 200);
verifica("etapa s-a schimbat", modAdmin.etapa === 2);
await pas("repunere etapă", "PATCH", `/comenzi/${alAnei}`, { token: admin.token, body: { etapa: 0 } }, 200);
const inregistrat = await pas("register nu poate cere rol admin", "POST", "/auth/register", { body: { nume: "Intrus", email: `intrus${Date.now()}@test.local`, parola: "parola123", rol: "admin" } }, 201);
verifica("cont nou este mereu client", inregistrat.user.rol === "client");
const lista = await pas("intrusul vede lista goală", "GET", "/comenzi", { token: inregistrat.token }, 200);
verifica("lista contului nou e goală", lista.length === 0);
await pas("intrusul nu atinge comanda altcuiva", "DELETE", `/comenzi/${alAnei}`, { token: inregistrat.token }, 404);

// ---- plată și factură ----
const baza = { titlu: "Inel test plată", tip: "inel", prioritate: "aur-galben", client: "Client Plată", pret: 5000 };
const cashPeste = await pas("numerar peste 10.000 lei este refuzat", "POST", "/comenzi", { token: ana.token, body: { ...baza, pret: 10000.01, plata_metoda: "cash" } }, 400);
verifica("mesajul de eroare vorbește despre limita de numerar", /numerar/.test(cashPeste.error));
await pas("numerar la numărul exact al limitei este acceptat", "POST", "/comenzi", { token: ana.token, body: { ...baza, pret: 10000, plata_metoda: "cash" } }, 201);
const trei = await pas("3 bucăți × 4500 = 13500 cu cardul", "POST", "/comenzi", { token: ana.token, body: { ...baza, pret: 13500, cantitate: 3, plata_metoda: "card", plata_confirmata: true } }, 201);
verifica("cantitatea se salvează", trei.cantitate === 3);
await pas("cantitate 0 este refuzată", "POST", "/comenzi", { token: ana.token, body: { ...baza, cantitate: 0 } }, 400);
await pas("cantitate 2,5 este refuzată", "POST", "/comenzi", { token: ana.token, body: { ...baza, cantitate: 2.5 } }, 400);
await pas("cantitate 101 este refuzată", "POST", "/comenzi", { token: ana.token, body: { ...baza, cantitate: 101 } }, 400);
await pas("metodă de plată necunoscută", "POST", "/comenzi", { token: ana.token, body: { ...baza, plata_metoda: "bitcoin" } }, 400);
const implicit = await pas("fără plata_metoda: implicit numerar, neplătită", "POST", "/comenzi", { token: ana.token, body: baza }, 201);
verifica("implicit numerar și neplatita", implicit.plata_metoda === "cash" && implicit.plata_status === "neplatita");
await pas("comanda cu card nu se înregistrează fără plată", "POST", "/comenzi", { token: ana.token, body: { ...baza, pret: 25000, plata_metoda: "card" } }, 400);
await pas("plata_confirmata false e refuzată", "POST", "/comenzi", { token: ana.token, body: { ...baza, pret: 25000, plata_metoda: "card", plata_confirmata: false } }, 400);
const card = await pas("comandă de 25.000 lei cu cardul, după plată", "POST", "/comenzi", { token: ana.token, body: { ...baza, pret: 25000, plata_metoda: "card", plata_confirmata: true } }, 201);
verifica("comanda cu card apare deja plătită", card.plata_metoda === "card" && card.plata_status === "platita" && Boolean(card.plata_la));
const cashApoi = await pas("comandă cu numerar mutată pe card (rămâne neplătită)", "POST", "/comenzi", { token: ana.token, body: { ...baza, pret: 900, livrare: "livrare", adresa: "Str. Card 5, București" } }, 201);
const deplatit = await pas("mutare pe card", "PATCH", `/comenzi/${cashApoi.id}`, { token: ana.token, body: { plata_metoda: "card" } }, 200);
verifica("rămâne neplătită până la plată", deplatit.plata_status === "neplatita");
await pas("admin: etapa 3", "PATCH", `/comenzi/${deplatit.id}`, { token: admin.token, body: { etapa: 3 } }, 200);
await pas("curierul nu preia o comandă cu card neplătită", "POST", `/comenzi/${deplatit.id}/curier`, { token: admin.token, body: { status: "gata_predare" } }, 400);
await pas("PATCH care mută pe numerar o comandă de 25.000 lei", "PATCH", `/comenzi/${card.id}`, { token: ana.token, body: { plata_metoda: "cash" } }, 400);
await pas("PATCH care urcă prețul peste limită pe numerar", "PATCH", `/comenzi/${implicit.id}`, { token: ana.token, body: { pret: 20000 } }, 400);
await pas("bogdan nu plătește comanda Anei", "POST", `/comenzi/${deplatit.id}/plata`, { token: bogdan.token }, 404);
const platita = await pas("Ana plătește cu cardul", "POST", `/comenzi/${deplatit.id}/plata`, { token: ana.token }, 200);
await pas("după plată curierul poate prelua comanda", "POST", `/comenzi/${deplatit.id}/curier`, { token: admin.token, body: { status: "gata_predare" } }, 200);
verifica("comanda e plătită și are data plății", platita.plata_status === "platita" && Boolean(platita.plata_la));
await pas("a doua plată este refuzată", "POST", `/comenzi/${card.id}/plata`, { token: ana.token }, 409);
await pas("după plată prețul nu se mai schimbă", "PATCH", `/comenzi/${card.id}`, { token: ana.token, body: { pret: 100 } }, 409);
await pas("după plată se poate schimba altceva", "PATCH", `/comenzi/${card.id}`, { token: ana.token, body: { termen: "2027-05-01" } }, 200);
await pas("clientul nu poate confirma numerarul", "POST", `/comenzi/${implicit.id}/plata`, { token: ana.token }, 403);
const incasat = await pas("administratorul confirmă numerarul", "POST", `/comenzi/${implicit.id}/plata`, { token: admin.token }, 200);
verifica("numerar încasat", incasat.plata_status === "platita");
const factura = await pas("factura comenzii", "GET", `/comenzi/${card.id}/factura`, { token: ana.token }, 200);
verifica("număr de factură JWO-an-id", /^JWO-\d{4}-\d{6}$/.test(factura.numar) && factura.numar.endsWith(String(card.id).padStart(6, "0")));
verifica("total = fără TVA + TVA", Math.abs(factura.total_fara_tva + factura.total_tva - factura.total) < 0.005);
verifica("TVA 21% inclus: 25000 → 20661,16 + 4338,84", factura.total === 25000 && factura.total_fara_tva === 20661.16 && factura.total_tva === 4338.84);
verifica("factura arată plata și cumpărătorul", factura.plata.status === "platita" && factura.cumparator.nume === "Client Plată");
await pas("factura altcuiva nu se citește", "GET", `/comenzi/${card.id}/factura`, { token: bogdan.token }, 404);
await pas("factura fără token", "GET", `/comenzi/${card.id}/factura`, {}, 401);

// ---- Faza 3: câmpuri blocate, cereri de modificare, curier, e-mail simulat ----
const nouaC = await pas("comandă nouă cu livrare și e-mail cerut", "POST", "/comenzi", { token: ana.token, body: { ...baza, titlu: "Inel livrare", pret: 900, livrare: "livrare", adresa: "Str. Test 1, București", notificare_email: true } }, 201);
verifica("notificare_email salvat", nouaC.notificare_email === true && nouaC.blocata === false);
await pas("notificare_email invalid", "POST", "/comenzi", { token: ana.token, body: { ...baza, notificare_email: "da" } }, 400);
await pas("comandă neînceput: clientul schimbă liber metalul", "PATCH", `/comenzi/${nouaC.id}`, { token: ana.token, body: { prioritate: "argint" } }, 200);
await pas("admin pune comanda în lucru (etapa 1)", "PATCH", `/comenzi/${nouaC.id}`, { token: admin.token, body: { etapa: 1 } }, 200);
const blocata = await pas("clientul nu mai schimbă metalul", "PATCH", `/comenzi/${nouaC.id}`, { token: ana.token, body: { prioritate: "platina" } }, 409);
verifica("răspunsul numește câmpul blocat", Array.isArray(blocata.campuri) && blocata.campuri.includes("prioritate"));
await pas("valoare neschimbată trimisă din formular nu e blocată", "PATCH", `/comenzi/${nouaC.id}`, { token: ana.token, body: { prioritate: "argint", adresa: "Str. Nouă 2, București" } }, 200);
await pas("câmpurile libere se schimbă și după începerea lucrului", "PATCH", `/comenzi/${nouaC.id}`, { token: ana.token, body: { termen: "2027-06-01", client: "Client Plată 2" } }, 200);


// cerere de modificare
await pas("cerere fără nicio schimbare", "POST", `/comenzi/${nouaC.id}/cereri`, { token: ana.token, body: { modificari: { prioritate: "argint" } } }, 400);
await pas("bogdan nu cere pe comanda Anei", "POST", `/comenzi/${nouaC.id}/cereri`, { token: bogdan.token, body: { modificari: { prioritate: "platina" } } }, 404);
await pas("administratorul nu trimite cereri", "POST", `/comenzi/${nouaC.id}/cereri`, { token: admin.token, body: { modificari: { prioritate: "platina" } } }, 400);
const cerere = await pas("Ana cere platină și preț nou", "POST", `/comenzi/${nouaC.id}/cereri`, { token: ana.token, body: { modificari: { prioritate: "platina", pret: 1500 }, motiv: "Vreau platină" } }, 201);
verifica("cerere în așteptare cu valorile vechi și noi", cerere.status === "in_asteptare" && cerere.anterior.prioritate === "argint" && cerere.modificari.pret === 1500);
await pas("a doua cerere în așteptare este refuzată", "POST", `/comenzi/${nouaC.id}/cereri`, { token: ana.token, body: { modificari: { pret: 1600 } } }, 409);
await pas("lista cererilor comenzii", "GET", `/comenzi/${nouaC.id}/cereri`, { token: ana.token }, 200);
await pas("bogdan nu vede cererile Anei", "GET", `/comenzi/${nouaC.id}/cereri`, { token: bogdan.token }, 404);
const cereriAdmin = await pas("administratorul vede cererile în așteptare", "GET", "/cereri?status=in_asteptare", { token: admin.token }, 200);
verifica("lista admin include cererea nouă și pe cea din seed", cereriAdmin.some((r) => r.id === cerere.id) && cereriAdmin.length >= 2);
const cereriBogdan = await pas("bogdan vede doar cererile lui", "GET", "/cereri", { token: bogdan.token }, 200);
verifica("bogdan nu vede cererile Anei", cereriBogdan.every((r) => r.user_id !== ana.user.id));
await pas("clientul nu aprobă", "POST", `/cereri/${cerere.id}/aproba`, { token: ana.token }, 403);
await pas("clientul nu respinge", "POST", `/cereri/${cerere.id}/respinge`, { token: ana.token }, 403);
await pas("cerere inexistentă", "POST", "/cereri/999999/aproba", { token: admin.token }, 404);
const aprobata = await pas("administratorul aprobă", "POST", `/cereri/${cerere.id}/aproba`, { token: admin.token, body: { raspuns: "Ok" } }, 200);
verifica("cererea e aprobată", aprobata.status === "aprobata");
const dupa = await pas("comanda după aprobare", "GET", `/comenzi/${nouaC.id}`, { token: ana.token }, 200);
verifica("modificarea s-a aplicat", dupa.prioritate === "platina" && dupa.pret === 1500);
await pas("cerere deja rezolvată", "POST", `/cereri/${cerere.id}/respinge`, { token: admin.token }, 409);
const cerere2 = await pas("a doua cerere (după rezolvarea primei)", "POST", `/comenzi/${nouaC.id}/cereri`, { token: ana.token, body: { modificari: { prioritate: "aur-alb" } } }, 201);
const respinsa = await pas("administratorul respinge", "POST", `/cereri/${cerere2.id}/respinge`, { token: admin.token, body: { raspuns: "Prea târziu" } }, 200);
verifica("cerere respinsă", respinsa.status === "respinsa" && respinsa.raspuns === "Prea târziu");
const dupa2 = await pas("comanda după respingere", "GET", `/comenzi/${nouaC.id}`, { token: ana.token }, 200);
verifica("comanda a rămas neschimbată", dupa2.prioritate === "platina");
await pas("cerere pe preț la comandă plătită e refuzată", "POST", `/comenzi/${card.id}/cereri`, { token: ana.token, body: { modificari: { pret: 100 } } }, 400);

// notificări
const notifAna = await pas("notificările Anei", "GET", "/notificari", { token: ana.token }, 200);
verifica("Ana a primit răspunsurile la cereri", notifAna.some((n) => n.subiect.includes("aprobată")) && notifAna.some((n) => n.subiect.includes("respinsă")));
const rez = await pas("rezumat admin", "GET", "/notificari/rezumat", { token: admin.token }, 200);
verifica("admin vede cererile în așteptare", rez.cereri_in_asteptare >= 1);
const rezBogdan = await pas("rezumat client", "GET", "/notificari/rezumat", { token: bogdan.token }, 200);
verifica("clientul nu vede cereri în rezumat", rezBogdan.cereri_in_asteptare === 0);
await pas("bogdan nu marchează mesajul Anei", "POST", `/notificari/${notifAna[0].id}/citita`, { token: bogdan.token }, 404);
await pas("Ana marchează toate citite", "POST", "/notificari/citite", { token: ana.token }, 204);

// curier
await pas("clientul nu schimbă statusul curierului", "POST", `/comenzi/${nouaC.id}/curier`, { token: ana.token, body: { status: "gata_predare" } }, 403);
await pas("comanda nu e încă la finisare", "POST", `/comenzi/${nouaC.id}/curier`, { token: admin.token, body: { status: "gata_predare" } }, 400);
await pas("admin: etapa 3", "PATCH", `/comenzi/${nouaC.id}`, { token: admin.token, body: { etapa: 3 } }, 200);
await pas("status necunoscut", "POST", `/comenzi/${nouaC.id}/curier`, { token: admin.token, body: { status: "zburând" } }, 400);
await pas("nu se sare peste pași", "POST", `/comenzi/${nouaC.id}/curier`, { token: admin.token, body: { status: "in_livrare" } }, 409);
const c1 = await pas("gata de predare", "POST", `/comenzi/${nouaC.id}/curier`, { token: admin.token, body: { status: "gata_predare" } }, 200);
verifica("status gata_predare", c1.curier_status === "gata_predare");
await pas("preluată de curier", "POST", `/comenzi/${nouaC.id}/curier`, { token: admin.token, body: { status: "preluata" } }, 200);
const emailInainte = (await pas("mesaje înainte de în livrare", "GET", "/notificari", { token: ana.token }, 200)).filter((n) => n.tip === "email").length;
await pas("în livrare", "POST", `/comenzi/${nouaC.id}/curier`, { token: admin.token, body: { status: "in_livrare" } }, 200);
const dupaLivrare = await pas("mesaje după în livrare", "GET", "/notificari", { token: ana.token }, 200);
const emailuri = dupaLivrare.filter((n) => n.tip === "email");
verifica("e-mail simulat creat la în livrare", emailuri.length === emailInainte + 1 && emailuri[0].catre === "ana@jewelorders.local");
const fin = await pas("livrată", "POST", `/comenzi/${nouaC.id}/curier`, { token: admin.token, body: { status: "livrata" } }, 200);
verifica("livrată închide comanda", fin.curier_status === "livrata" && fin.gata === true && fin.etapa === 4);
verifica("numerarul încasat de curier la livrare: plătită", fin.plata_status === "platita");
await pas("nu mai avansează după livrare", "POST", `/comenzi/${nouaC.id}/curier`, { token: admin.token, body: { status: "livrata" } }, 409);
// fără e-mail cerut: niciun e-mail
const fara = await pas("comandă cu livrare, fără e-mail", "POST", "/comenzi", { token: bogdan.token, body: { ...baza, titlu: "Fără mail", pret: 800, livrare: "livrare", adresa: "Str. B 3" } }, 201);
await pas("etapa 3", "PATCH", `/comenzi/${fara.id}`, { token: admin.token, body: { etapa: 3 } }, 200);
for (const st of ["gata_predare", "preluata", "in_livrare"]) await pas(`fără mail: ${st}`, "POST", `/comenzi/${fara.id}/curier`, { token: admin.token, body: { status: st } }, 200);
const notifB = await pas("mesajele lui Bogdan", "GET", "/notificari", { token: bogdan.token }, 200);
verifica("fără e-mail cerut, niciun e-mail", notifB.every((n) => n.tip !== "email"));
const ridic = await pas("comandă cu ridicare", "POST", "/comenzi", { token: bogdan.token, body: { ...baza, titlu: "Ridicare", pret: 700 } }, 201);
await pas("etapa 3 la ridicare", "PATCH", `/comenzi/${ridic.id}`, { token: admin.token, body: { etapa: 3 } }, 200);
await pas("ridicarea nu are curier", "POST", `/comenzi/${ridic.id}/curier`, { token: admin.token, body: { status: "gata_predare" } }, 400);

await pas("rută necunoscută", "GET", "/ceva", {}, 404);

console.log(esecuri === 0 ? "\nToate verificările au trecut." : `\n${esecuri} verificări au eșuat.`);
process.exit(esecuri === 0 ? 0 : 1);
