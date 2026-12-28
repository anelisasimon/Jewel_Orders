# Jurnal AI, Etapa 10: persistență și CRUD complet (MariaDB)

**Instrument folosit:** Claude (Anthropic), în conversație.

## Ce am cerut
Am dat ghidul etapei și proiectul meu complet (backend-ul din Etapa 9 și frontend-ul)
și am cerut adaptarea la JewelOrders: mutarea datelor în MariaDB, rulată în Docker,
cu tabela `comenzi` în locul lui `tasks`, tabela de categorii și editarea comenzii
din pagina de detaliu.

## Ce a produs instrumentul
`docker-compose.yml` și `.env.example` în rădăcină, `database/schema.sql` (tabelele
`users`, `categorii`, `comenzi`, cu chei străine, `ENUM` pentru tip, metal și
primirea comenzii, `BOOLEAN` pentru `gata`, comenzile de probă din etapele
anterioare), `backend/src/db.js` (pool de conexiuni), rutele din `comenzi.js`
rescrise cu interogări parametrizate și `LEFT JOIN`, ruta `categorii.js`, verificarea
conexiunii la pornire în `server.js`, tratarea erorii de cheie străină în `app.js`,
câmpul `categorie_id` în `validation.js` și un `smoke.mjs` extins. În frontend:
`fetchCategorii`, selectul de categorie (propus automat după tipul piesei), eticheta
categoriei pe card, bifa „Comandă livrată” la editare și pagina de detaliu cu butoanele
Editează și Șterge. Instrumentul a reparat și două erori de lint și un avertisment React
(`key` lipsă în `ProductImage`) care existau deja, și a scos scriptul `api` (json-server)
din `frontend/package.json`.

## Probleme întâmpinate și cum le-am rezolvat
[Completează cu ce ți s-a întâmplat cu adevărat, de exemplu: Docker Desktop oprit,
portul 3306 ocupat, parole diferite în cele două fișiere .env (Access denied for user),
schema modificată dar neaplicată (trebuie docker compose down -v). Sau scrie „nu au
apărut probleme”.]

## Ce am verificat eu
[Completează: am pornit baza cu docker compose up -d și am rulat interogarea cu JOIN,
am adăugat o comandă, am oprit serverul și containerul și datele au rămas, am încercat
categorie inexistentă și un titlu cu DROP TABLE, am rulat npm run smoke, am editat și
șters din pagina de detaliu.]

## Ce am înțeles / ce am învățat
[Completează cu cuvintele tale: de ce interogările folosesc semnul întrebării, ce este
SQL injection, ce face LEFT JOIN față de JOIN, ce înseamnă ON DELETE CASCADE și ON DELETE
SET NULL, de ce schema.sql rulează doar la prima pornire, de ce există două fișiere .env,
de ce gata vine din baza de date ca 0 sau 1 și se convertește.]

## Modificări făcute de mine peste codul generat
[Completează sau scrie „niciuna”.]
