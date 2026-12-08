# Jurnal AI, Etapa 9: backend propriu (Node.js și Express)

**Instrument folosit:** Claude (Anthropic), în conversație.

## Ce am cerut
Am dat ghidul etapei și am cerut adaptarea la JewelOrders: înlocuirea
json-server cu un API Express pe resursa `comenzi`, cu rute REST, validare pe
server, coduri HTTP corecte, CORS și frontendul neschimbat în afară de
citirea mesajului de eroare din `api.js`.

## Ce a produs instrumentul
Folderul `backend/` cu `app.js`, `server.js`, `routes/comenzi.js`,
`validation.js`, `package.json`, `.env.example`, `.gitignore` și un script
`scripts/smoke.mjs` care testează rutele. Validarea acoperă și câmpurile
adăugate de mine în etapele anterioare (etape de lucru, termen, preț, catalog,
descriere, livrare cu adresă). Instrumentul a modificat `api.js` și mesajul de
eroare din `ComenziPage.jsx`.

## Probleme întâmpinate și cum le-am rezolvat
[Completează cu problemele reale, de exemplu: portul 3001 ocupat de
json-server, eroare CORS, virgulă rămasă în package.json, calea greșită la
copierea fișierelor. Sau scrie „nu au apărut probleme”.]

## Ce am verificat eu
[Completează: am rulat npm run smoke și toate verificările au trecut, am deschis
/health și /comenzi în browser, am verificat aplicația cu json-server oprit,
am reprodus eroarea CORS deschizând 127.0.0.1:5173, am verificat că nu mai
există db.json și json-server în frontend, am rulat npm run build.]

## Ce am înțeles / ce am învățat
[Completează cu cuvintele tale: ce este CORS și de ce se rezolvă pe server, de
ce validarea din formular nu ajunge, ce face express.json(), de ce ruta de 404
și funcția cu patru parametri vin la final, ce înseamnă lista albă de câmpuri,
de ce app.js este separat de server.js.]

## Modificări făcute de mine peste codul generat
[Completează sau scrie „niciuna”.]