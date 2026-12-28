# Jurnal AI, Etapa 11: autentificare (JWT)

**Instrument folosit:** Claude (Anthropic), în conversație.

## Ce am cerut
Am dat ghidul etapei și proiectul meu din Etapa 10 și am cerut adaptarea la JewelOrders:
înregistrare, autentificare și ieșire, parole cu hash, rute protejate cu JWT, comenzi
care aparțin fiecărui utilizator și pagini de login și cont nou în React.

## Ce a produs instrumentul
În backend: `routes/auth.js` (register, login, me, cu bcryptjs și jsonwebtoken),
`middleware/auth.js` (`requireAuth`), `/comenzi` protejat în `app.js`, `req.user.id`
în locul utilizatorului demo în `comenzi.js`, verificarea lui `JWT_SECRET` la pornire,
doi utilizatori demo în `schema.sql` cu comenzi diferite și un `smoke.mjs` care testează
și proprietatea datelor. În frontend: `api.js` cu token-ul trimis automat,
`auth/AuthContext.jsx`, `auth/ProtectedRoute.jsx`, `LoginPage`, `RegisterPage`,
`AuthForm.module.css`, `AuthProvider` în `main.jsx`, rutele publice și private în
`App.jsx` și numele utilizatorului cu butonul Ieșire în `Layout`.
La testare s-a descoperit că `ProtectedRoute` din ghid nu transmitea contextul `Outlet`
(funcția `showToast` din `Layout`), ceea ce strica paginile private; a fost corectat
transmițând contextul mai departe.

## Probleme întâmpinate și cum le-am rezolvat
[Completează cu ce ți s-a întâmplat cu adevărat, de exemplu: am uitat JWT_SECRET în
backend/.env și serverul nu a pornit (mesajul era corect), baza nu avea utilizatorii
demo pentru că nu am rulat docker compose down -v, ReferenceError din cauza unui import
lipsă. Sau scrie „nu au apărut probleme”.]

## Ce am verificat eu
[Completează: pagina /comenzi/1 fără cont m-a trimis la /login, parolă greșită și email
inexistent dau același mesaj, după login am ajuns la pagina cerută, Ana și Bogdan văd
liste diferite, comanda Anei dă 404 pentru Bogdan, SELECT parola_hash FROM users arată
$2b$10$, reîncărcarea păstrează sesiunea, Ieșire o închide.]

## Ce am înțeles / ce am învățat
[Completează cu cuvintele tale: ce este un hash și ce este salt-ul, ce conține un JWT și
de ce se poate citi dar nu modifica, de ce user_id vine din token și nu din cerere, de ce
mesajul de eroare la login este același, de ce 404 și nu 403, de ce token-ul în
localStorage este un compromis.]

## Modificări făcute de mine peste codul generat
[Completează sau scrie „niciuna”.]
