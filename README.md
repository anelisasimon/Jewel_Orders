# JewelOrders
A complete order management web system for a custom jewelry boutique, tracking bespoke pieces, materials, manufacturing status, and customer deliveries.

## Data model
| Field | Type | Notes |
| :--- | :--- | :--- |
| item | text | required, max 100 chars (ex: piece name and design details) |
| delivered | boolean | toggled from the list, default false (Livrată / În atelier) |
| material | fixed values | Aur Galben 18K, Aur Alb 14K, Argint 925, Platina |
| category | relation | Inele & Verighete, Coliere & Pandantive, Brățări, Cercei |
| user | relation | the jeweler / store manager (from week 11) |

Sample data used across all stages:
1. Inel Solitar cu Diamant Solitaire, active, Aur Galben 18K
2. Bratara Tennis cu Pietre Pretioase, done, Aur Alb 14K
3. Colier cu Pandantiv Inima Gravat, active, Argint 925

## How to run
Docker Desktop must be installed and running.

```bash
# once, in the repository root: database settings (then change the passwords)
cp .env.example .env
docker compose up -d          # MariaDB on port 3306; wait for "healthy" in: docker compose ps

# terminal 1, http://localhost:3001
cd backend
cp .env.example .env          # once; DB_* values must match the root .env
npm install
npm run dev

# terminal 2, http://localhost:5173
cd frontend
npm install
npm run dev
```
Then open http://localhost:5173.
Reset the data to the sample data (also needed after a schema change): `docker compose down -v`, then `docker compose up -d --wait`.

## AI usage
| Tool | Used for |
| :--- | :--- |
| Gemini | Defining project theme data model, generating HTML/CSS template, JavaScript data logic, and documentation |
| Claude | Adapting the project from stage 5 onward (React state, API, routing, backend, MariaDB, authentication, payment, invoice, courier, change requests), the visual redesign, debugging and documentation |

Details per stage: see the ai-log/ folder.

## Stage 2: data logic
Plain JavaScript, no DOM. taskuri.js holds the array and the functions that read and change it. Results are printed in the browser console (F12).
## Stage 3: Vite and React project
The app now lives in frontend/, built with Vite. The data from stage 2 moved into the main component; the list is still printed raw.
## Stage 4: components
The list is rendered from the data, through two components:
JewelList receives the whole array and renders one card per item
JewelCard receives a single item through props and displays it
## Stage 5: local state and events
The list lives in React state. Checking and deleting work from the page,
and the counters in the header follow automatically. A button in the
header switches between light and dark mode. Changes are lost on refresh,
which is what stage 6 and stage 10 fix.
## Stage 6: data from a mock API
The list is served by json-server from `db.json`. The app fetches it on load
and shows a loading state and an error state.

## Stage 7: form and validation
Orders can be added from the page. The form is controlled and validated,
and every change (add, toggle, delete) goes to the API before it shows up
in the list.

## Stage 8: routing and detail page
Three pages behind React Router: the list, a detail page at `/comenzi/:id`,
and an about page, plus a 404 page. Component styles moved to CSS Modules.

Extra: new orders can be picked from a product catalog (with images) or
described as a custom piece, and the customer chooses store pickup or
delivery to an address.

## Stage 9: own backend
json-server is gone. The API is an Express server in `backend/`, with REST
routes, server side validation and CORS. Data is still kept in memory and
resets on restart.

## Stage 10: MariaDB and full CRUD
MariaDB runs in Docker. Data lives in three tables (`users`, `categorii`, `comenzi`),
with foreign keys, parameterized queries and a `LEFT JOIN` that brings the category
name with every order. Editing (and deleting) is done on the detail page, which
reuses the order form.

    cp .env.example .env
    docker compose up -d

## Stage 11: authentication with JWT
Register and login with hashed passwords (bcrypt) and JWT. Every order belongs to a
user, and the user id always comes from the token, never from the request body.
Demo accounts: ana@jewelorders.local and bogdan@jewelorders.local (clients) and
admin@jewelorders.local (administrator), password parola123 for all three. The password is
public and meant for development only.
`backend/.env` needs a long random `JWT_SECRET` (see `backend/.env.example`).

## Beyond the stages: the complete order workflow
Features added on top of the stage requirements, all covered by `npm run smoke` in `backend/`.

**Accounts and roles**
- Login and logout. Two roles: client and administrator. The administrator account is
  created by the seed data (`admin@jewelorders.local`); registration always creates a client.
- A client sees and edits only their own orders. The administrator sees all orders, with
  the client name, and has an extra "Administrare" page (statistics, change requests,
  deliveries, orders per account, orders by due date).
- The login token is kept in `sessionStorage`: closing the browser logs the user out.

**Orders, payment and invoice**
- Orders are placed from a product catalog (real photos) or as a custom piece.
- Payment method: cash (limited to 10,000 lei) or card. A card opens a simulated payment
  screen; the order is created only after the payment succeeds, so an unpaid card order
  never reaches the workshop. Card data stays in the browser and is never sent to the server.
  Test cards: `4242 4242 4242 4242` is accepted, `4000 0000 0000 0002` is declined.
- An invoice is issued when the order is registered (a printable page per order).

**Courier**
- Home deliveries have a courier status managed by the administrator (there is no separate
  courier role): not handed over, ready for handover, picked up, out for delivery, delivered.
  A step can be set only once the piece is finished, and an unpaid card order is refused.
  A cash order becomes paid when it is marked delivered.
- Optional simulated e-mail: if the client ticks the box on the order, a message appears in
  their "Mesaje" page when the order goes out for delivery.

**Locked fields and change requests**
- After production starts or the order is paid, the price, material and type are locked for
  the client. The client sends a change request with a reason, and the administrator
  approves (the change is applied) or rejects it, with an optional answer. There is one
  pending request per order.

**Design**
- Pastel light theme (pink and pale blue with gold) and a graphite and champagne dark theme,
  following the system setting with a manual toggle. Details: sparkles, soft floating
  lights, a pearl string for the order stages, a delivery route for the courier status,
  quick preview in the catalog, animated confirmation after payment. Animations respect
  `prefers-reduced-motion`.

**Pages:** orders list, order detail, invoice, catalog, messages, administration, about,
login, register, 404.

## Status
- [x] Stage 1: static mockup
- [x] Stage 2: data logic in JavaScript
- [x] Stage 3: Vite and React project
- [x] Stage 4: components rendered from data
- [x] Stage 5: local state and events
- [x] Stage 6: loading data from a mock API
- [x] Stage 7: form and validation
- [x] Stage 8: routing and detail page
- [x] Stage 9: own backend with Express
- [x] Stage 10: MariaDB and full CRUD
- [x] Stage 11: authentication with JWT
- [ ] Stage 12: Docker Compose

## Verification checklist

### Stage 1 verification checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S1-R1 | README: description, fields, sample data, how to run | README.md | read |
| S1-R2 | AI usage section | README.md | read |
| S1-R3 | AI log for stage 1 | ai-log/etapa-01.md | read |
| S1-R4 | header, form (text + select), 3 cards with own data | [mockup/index.html#L12-L65](https://github.com/anelisasimon/Jewel_Orders/blob/main/mockup/index.html#L12-L65) | open the page |
| S1-R5 | finished card looks different | [mockup/style.css#L154-L157](https://github.com/anelisasimon/Jewel_Orders/blob/main/mockup/style.css#L154-L157) | look at the card |
| S1-R6 | 2 columns on desktop, 1 under 700px | [mockup/style.css#L173-L177](https://github.com/anelisasimon/Jewel_Orders/blob/main/mockup/style.css#L173-L177) | resize < 700px |
| S1-R7 | visible focus, readable dark theme | [mockup/style.css#L168-L191](https://github.com/anelisasimon/Jewel_Orders/blob/main/mockup/style.css#L168-L191) | Tab; dark mode |
| S1-R8 | commit "Stage 1" pushed | [Commit Stage 1](https://github.com/anelisasimon/Jewel_Orders/commits/main) | commit history |

### Stage 2 verification checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S2-R1 | JS file linked, logs on page load | [mockup/index.html#L64](https://github.com/anelisasimon/Jewel_Orders/blob/main/mockup/index.html#L64) | open page, F12 |
| S2-R2 | 3+ items with id, name, state, tag | [mockup/taskuri.js#L2-L6](https://github.com/anelisasimon/Jewel_Orders/blob/main/mockup/taskuri.js#L2-L6) | read |
| S2-R3 | list, count, search, add, toggle, delete | [mockup/taskuri.js#L11-L64](https://github.com/anelisasimon/Jewel_Orders/blob/main/mockup/taskuri.js#L11-L64) | console output |
| S2-R4 | add rejects empty name and invalid tag | [mockup/taskuri.js#L30-L38](https://github.com/anelisasimon/Jewel_Orders/blob/main/mockup/taskuri.js#L30-L38) | last 2 console lines |
| S2-R5 | original array unchanged after add | [mockup/taskuri.js#L75](https://github.com/anelisasimon/Jewel_Orders/blob/main/mockup/taskuri.js#L75) | console line |
| S2-R6 | README Stage 2 section + AI log | README.md, [ai-log/etapa-02.md](https://github.com/anelisasimon/Jewel_Orders/blob/main/ai-log/etapa-02.md) | read |
| S2-R7 | commit "Stage 2" pushed | [Commit Stage 2](https://github.com/anelisasimon/Jewel_Orders/commits/main) | commit history |

### Stage 3 verification checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S3-R1 | npm run dev starts without errors | [frontend/package.json](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/package.json) | npm install, npm run dev |
| S3-R2 | app name and counter computed from data | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx) | edit data, save |
| S3-R3 | data from README, not from the example | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx) | compare with README |
| S3-R4 | stage 1 styles reused | frontend/src/App.css (replaced by CSS Modules in stage 8, see the Stage 3 and Stage 5 commits) | look at the page |
| S3-R5 | node_modules ignored, build passes | [frontend/.gitignore](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/.gitignore) | npm run build |
| S3-R6 | README Stage 3 section + AI log | README.md, [ai-log/etapa-03.md](https://github.com/anelisasimon/Jewel_Orders/blob/main/ai-log/etapa-03.md) | read |
| S3-R7 | commit "Stage 3" pushed | [Commit Stage 3](https://github.com/anelisasimon/Jewel_Orders/commits/main) | commit history |

### Stage 4 verification checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S4-R1 | 2+ components in src/components/ | [frontend/src/components/](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/components/) | open folder |
| S4-R2 | card receives data through props | [frontend/src/components/JewelCard.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/components/JewelCard.jsx) | read |
| S4-R3 | map + key={id}, no console warnings | [frontend/src/components/JewelList.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/components/JewelList.jsx) | F12, Console |
| S4-R4 | message for empty list | [frontend/src/components/JewelList.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/components/JewelList.jsx) | set array to [] |
| S4-R5 | state changes the card look | [frontend/src/components/JewelCard.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/components/JewelCard.jsx) | toggle a done flag |
| S4-R6 | README Stage 4 section + AI log | README.md, [ai-log/etapa-04.md](https://github.com/anelisasimon/Jewel_Orders/blob/main/ai-log/etapa-04.md) | read |
| S4-R7 | commit "Stage 4" pushed | [Commit Stage 4](https://github.com/anelisasimon/Jewel_Orders/commits/main) | commit history |

### Stage 5 verification checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S5-R1 | list kept in useState, in App | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx) | read |
| S5-R2 | toggling changes state and card look | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx), [frontend/src/components/JewelCard.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/components/JewelCard.jsx) | click a checkbox / status button |
| S5-R3 | delete removes the item | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx), [frontend/src/components/JewelCard.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/components/JewelCard.jsx) | click Delete |
| S5-R4 | header counter derived, not in state | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx) | toggle, watch header |
| S5-R5 | immutable updates (no push, splice, assignment) | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx) | read |
| S5-R6 | light/dark toggle: state + data-theme on html | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx), frontend/src/App.css (replaced by CSS Modules in stage 8, see the Stage 3 and Stage 5 commits) | click the button, both system themes |
| S5-R7 | no console warnings; README + AI log | README.md, [ai-log/etapa-05.md](https://github.com/anelisasimon/Jewel_Orders/blob/main/ai-log/etapa-05.md) | F12, Console |
| S5-R8 | commit "Stage 5" pushed | [Commit Stage 5](https://github.com/anelisasimon/Jewel_Orders/commits/main) | commit history |

### Stage 6 verification checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S6-R1 | npm run api starts, route shows JSON | [frontend/package.json](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/package.json), frontend/db.json (removed in stage 9 together with json-server, see the Stage 6 commit) | open localhost:3001/comenzi |
| S6-R2 | data no longer in React code | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx) | read (useState([])) |
| S6-R3 | loading message while waiting | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx) | --delay 4000 |
| S6-R4 | error message when API is down | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx) | stop npm run api, refresh |
| S6-R5 | fetch only in api.js, URL from env | [frontend/src/api.js](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/api.js), [frontend/.env.example](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/.env.example) | search for fetch |
| S6-R6 | README Stage 6 section + AI log | README.md, [ai-log/etapa-06.md](https://github.com/anelisasimon/Jewel_Orders/blob/main/ai-log/etapa-06.md) | read |
| S6-R7 | commit "Stage 6" pushed | [Commit Stage 6](https://github.com/anelisasimon/Jewel_Orders/commits/main) | commit history |

## Verification table, Stage 7

| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S7-R1 | controlled form: value + onChange on every field | [OrderForm.jsx#L67-L143](https://github.com/anelisasimon/Jewel_Orders/blob/474e90d95f3bb2181f10393953ee434bba60f65a/frontend/src/components/OrderForm.jsx#L67-L143) | read |
| S7-R2 | empty title shows an error, nothing is sent | [OrderForm.jsx#L34-L46](https://github.com/anelisasimon/Jewel_Orders/blob/474e90d95f3bb2181f10393953ee434bba60f65a/frontend/src/components/OrderForm.jsx#L34-L46) (valideaza) | submit empty, watch Network |
| S7-R3 | added item shows in the list and survives refresh | [App.jsx#L66-L71](https://github.com/anelisasimon/Jewel_Orders/blob/474e90d95f3bb2181f10393953ee434bba60f65a/frontend/src/App.jsx#L66-L71) (handleAdd), [api.js#L22-L24](https://github.com/anelisasimon/Jewel_Orders/blob/474e90d95f3bb2181f10393953ee434bba60f65a/frontend/src/api.js#L22-L24) | add, refresh |
| S7-R4 | toggle and delete survive refresh | [App.jsx#L82-L93](https://github.com/anelisasimon/Jewel_Orders/blob/474e90d95f3bb2181f10393953ee434bba60f65a/frontend/src/App.jsx#L82-L93), [App.jsx#L108-L129](https://github.com/anelisasimon/Jewel_Orders/blob/474e90d95f3bb2181f10393953ee434bba60f65a/frontend/src/App.jsx#L108-L129) | toggle/delete, refresh |
| S7-R5 | button disabled while sending, form cleared only on success | [OrderForm.jsx#L48-L64](https://github.com/anelisasimon/Jewel_Orders/blob/474e90d95f3bb2181f10393953ee434bba60f65a/frontend/src/components/OrderForm.jsx#L48-L64), [OrderForm.jsx#L147](https://github.com/anelisasimon/Jewel_Orders/blob/474e90d95f3bb2181f10393953ee434bba60f65a/frontend/src/components/OrderForm.jsx#L147) | --delay 3000; stop API and submit |
| S7-R6 | tw.json and the data-testid attributes from table 7.3 | [tw.json](https://github.com/anelisasimon/Jewel_Orders/blob/474e90d95f3bb2181f10393953ee434bba60f65a/tw.json), [JewelCard.jsx#L17-L55](https://github.com/anelisasimon/Jewel_Orders/blob/474e90d95f3bb2181f10393953ee434bba60f65a/frontend/src/components/JewelCard.jsx#L17-L55), [JewelList.jsx#L7](https://github.com/anelisasimon/Jewel_Orders/blob/474e90d95f3bb2181f10393953ee434bba60f65a/frontend/src/components/JewelList.jsx#L7) | querySelectorAll in the console |
| S7-R7 | README Stage 7 section + AI log | [README.md](https://github.com/anelisasimon/Jewel_Orders/blob/474e90d95f3bb2181f10393953ee434bba60f65a/README.md), [ai-log/etapa-07.md](https://github.com/anelisasimon/Jewel_Orders/blob/474e90d95f3bb2181f10393953ee434bba60f65a/ai-log/etapa-07.md) | read |
| S7-R8 | commit "Stage 7" pushed | [Commit Stage 7](https://github.com/anelisasimon/Jewel_Orders/commit/474e90d95f3bb2181f10393953ee434bba60f65a) | commit history |

## Verification table, Stage 8

| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S8-R1 | header navigation changes page without reload | [App.jsx#L12-L19](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/App.jsx#L12-L19), [Layout.jsx#L46-L57](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/components/Layout.jsx#L46-L57) | click links, watch Network |
| S8-R2 | click on an item opens its detail page | [JewelCard.jsx#L37](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/components/JewelCard.jsx#L37), [ComandaDetaliuPage.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/pages/ComandaDetaliuPage.jsx) | click a title |
| S8-R3 | refresh on the detail URL works; missing id shows an error | [ComandaDetaliuPage.jsx#L19-L58](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/pages/ComandaDetaliuPage.jsx#L19-L58), [api.js#L37-L39](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/api.js#L37-L39) | refresh /comenzi/1, open /comenzi/999 |
| S8-R4 | unknown URL shows the app 404 page | [App.jsx#L17](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/App.jsx#L17) (path="*"), [NotFoundPage.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/pages/NotFoundPage.jsx) | open /ceva |
| S8-R5 | each component has its .module.css; index.css only shared styles | [src/components](https://github.com/anelisasimon/Jewel_Orders/tree/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/components), [src/pages](https://github.com/anelisasimon/Jewel_Orders/tree/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/pages), [index.css](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/index.css) | read |
| S8-R6 | data-testid attributes from tables 7.3 and 8.2; detail route /<resource>/:id | [Layout.jsx#L46](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/components/Layout.jsx#L46), [JewelCard.jsx#L37](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/components/JewelCard.jsx#L37), [ComandaDetaliuPage.jsx#L64-L74](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/pages/ComandaDetaliuPage.jsx#L64-L74), [NotFoundPage.jsx#L6](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/frontend/src/pages/NotFoundPage.jsx#L6), [tw.json](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/tw.json) | querySelector in the console |
| S8-R7 | README Stage 8 section + AI log | [README.md](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/README.md), [ai-log/etapa-08.md](https://github.com/anelisasimon/Jewel_Orders/blob/bf800c190317ed181bf6ef6e45cb2d7de049cb14/ai-log/etapa-08.md) | read |
| S8-R8 | commit "Stage 8" pushed | [Commit Stage 8](https://github.com/anelisasimon/Jewel_Orders/commit/bf800c190317ed181bf6ef6e45cb2d7de049cb14) | commit history |

## Verification table, Stage 9

| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S9-R1 | npm run dev in backend/ starts the API on 3001 | [package.json](https://github.com/anelisasimon/Jewel_Orders/blob/6c0a7a1dada8da057fe42f47806ef3f1b3e03434/backend/package.json), [server.js](https://github.com/anelisasimon/Jewel_Orders/blob/6c0a7a1dada8da057fe42f47806ef3f1b3e03434/backend/src/server.js) | run it, open /health |
| S9-R2 | all five routes answer with the right codes | [routes/comenzi.js#L32-L72](https://github.com/anelisasimon/Jewel_Orders/blob/6c0a7a1dada8da057fe42f47806ef3f1b3e03434/backend/src/routes/comenzi.js#L32-L72) | npm run smoke |
| S9-R3 | invalid data returns 400 with a clear message | [validation.js#L38-L183](https://github.com/anelisasimon/Jewel_Orders/blob/6c0a7a1dada8da057fe42f47806ef3f1b3e03434/backend/src/validation.js#L38-L183) | POST with empty title |
| S9-R4 | React app works with json-server removed | [frontend/package.json](https://github.com/anelisasimon/Jewel_Orders/blob/6c0a7a1dada8da057fe42f47806ef3f1b3e03434/frontend/package.json), [api.js#L11-L15](https://github.com/anelisasimon/Jewel_Orders/blob/6c0a7a1dada8da057fe42f47806ef3f1b3e03434/frontend/src/api.js#L11-L15) | stop everything but backend |
| S9-R5 | no CORS errors in the browser console | [app.js#L8-L9](https://github.com/anelisasimon/Jewel_Orders/blob/6c0a7a1dada8da057fe42f47806ef3f1b3e03434/backend/src/app.js#L8-L9) (cors) | open console |
| S9-R6 | README Stage 9 section + AI log | [README.md](https://github.com/anelisasimon/Jewel_Orders/blob/6c0a7a1dada8da057fe42f47806ef3f1b3e03434/README.md), [ai-log/etapa-09.md](https://github.com/anelisasimon/Jewel_Orders/blob/6c0a7a1dada8da057fe42f47806ef3f1b3e03434/ai-log/etapa-09.md) | read |
| S9-R7 | commit "Stage 9" pushed | [Commit Stage 9](https://github.com/anelisasimon/Jewel_Orders/commit/6c0a7a1dada8da057fe42f47806ef3f1b3e03434) | commit history |

## Verification table, Stage 10

| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S10-R1 | three tables with primary and foreign keys | [database/schema.sql#L18-L58](https://github.com/anelisasimon/Jewel_Orders/blob/bcfb7149312f6276f232d965a6d2d1f0e89fbafc/database/schema.sql#L18-L58) | read |
| S10-R2 | data survives server and container restart | [docker-compose.yml#L17-L21](https://github.com/anelisasimon/Jewel_Orders/blob/bcfb7149312f6276f232d965a6d2d1f0e89fbafc/docker-compose.yml#L17-L21) (volume) | restart, refresh |
| S10-R3 | list shows the category name via JOIN | [routes/comenzi.js#L10-L18](https://github.com/anelisasimon/Jewel_Orders/blob/bcfb7149312f6276f232d965a6d2d1f0e89fbafc/backend/src/routes/comenzi.js#L10-L18) (SELECT_COMANDA), [routes/comenzi.js#L66-L74](https://github.com/anelisasimon/Jewel_Orders/blob/bcfb7149312f6276f232d965a6d2d1f0e89fbafc/backend/src/routes/comenzi.js#L66-L74) | open the list |
| S10-R4 | add, edit, toggle, delete from the UI | [ComandaDetaliuPage.jsx#L48-L64](https://github.com/anelisasimon/Jewel_Orders/blob/bcfb7149312f6276f232d965a6d2d1f0e89fbafc/frontend/src/pages/ComandaDetaliuPage.jsx#L48-L64), [ComandaDetaliuPage.jsx#L174-L181](https://github.com/anelisasimon/Jewel_Orders/blob/bcfb7149312f6276f232d965a6d2d1f0e89fbafc/frontend/src/pages/ComandaDetaliuPage.jsx#L174-L181) | try each |
| S10-R5 | no SQL built from client values | [routes/comenzi.js#L46-L141](https://github.com/anelisasimon/Jewel_Orders/blob/bcfb7149312f6276f232d965a6d2d1f0e89fbafc/backend/src/routes/comenzi.js#L46-L141) (all values use ?) | search for ${ in queries |
| S10-R6 | .env not on GitHub, app user not root | [.gitignore#L5-L6](https://github.com/anelisasimon/Jewel_Orders/blob/bcfb7149312f6276f232d965a6d2d1f0e89fbafc/.gitignore#L5-L6), [backend/.env.example](https://github.com/anelisasimon/Jewel_Orders/blob/bcfb7149312f6276f232d965a6d2d1f0e89fbafc/backend/.env.example) | repo file list |
| S10-R7 | compose up starts the DB, down -v resets it | [docker-compose.yml](https://github.com/anelisasimon/Jewel_Orders/blob/bcfb7149312f6276f232d965a6d2d1f0e89fbafc/docker-compose.yml) | run both |
| S10-R8 | README Stage 10 section + AI log | [README.md](https://github.com/anelisasimon/Jewel_Orders/blob/bcfb7149312f6276f232d965a6d2d1f0e89fbafc/README.md), [ai-log/etapa-10.md](https://github.com/anelisasimon/Jewel_Orders/blob/bcfb7149312f6276f232d965a6d2d1f0e89fbafc/ai-log/etapa-10.md) | read |
| S10-R9 | commit "Stage 10" pushed | [Commit Stage 10](https://github.com/anelisasimon/Jewel_Orders/commit/bcfb7149312f6276f232d965a6d2d1f0e89fbafc) | commit history |

## Verification table, Stage 11

| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S11-R1 | register creates an account; password stored only as a bcrypt hash | [routes/auth.js#L27-L53](https://github.com/anelisasimon/Jewel_Orders/blob/2d542e547880ab2629fbe91ddb27901db2e193d5/backend/src/routes/auth.js#L27-L53) | SELECT parola_hash FROM users |
| S11-R2 | wrong login returns 401 with a message that does not say what was wrong | [routes/auth.js#L56-L73](https://github.com/anelisasimon/Jewel_Orders/blob/2d542e547880ab2629fbe91ddb27901db2e193d5/backend/src/routes/auth.js#L56-L73) | wrong password, unknown email |
| S11-R3 | protected route returns 401 without token | [app.js#L21-L24](https://github.com/anelisasimon/Jewel_Orders/blob/2d542e547880ab2629fbe91ddb27901db2e193d5/backend/src/app.js#L21-L24), [middleware/auth.js#L4-L20](https://github.com/anelisasimon/Jewel_Orders/blob/2d542e547880ab2629fbe91ddb27901db2e193d5/backend/src/middleware/auth.js#L4-L20) | curl without header |
| S11-R4 | two users see different lists | [routes/comenzi.js#L66-L73](https://github.com/anelisasimon/Jewel_Orders/blob/2d542e547880ab2629fbe91ddb27901db2e193d5/backend/src/routes/comenzi.js#L66-L73) (req.user.id) | log in as Ana, then Bogdan |
| S11-R5 | another user's item gives 404 on read, update and delete | [routes/comenzi.js#L51-L64](https://github.com/anelisasimon/Jewel_Orders/blob/2d542e547880ab2629fbe91ddb27901db2e193d5/backend/src/routes/comenzi.js#L51-L64) (loadComanda) | curl with Ana's token on Bogdan's id |
| S11-R6 | user_id comes only from req.user.id | [routes/comenzi.js](https://github.com/anelisasimon/Jewel_Orders/blob/2d542e547880ab2629fbe91ddb27901db2e193d5/backend/src/routes/comenzi.js) | search for DEMO_USER_ID, req.body.user_id |
| S11-R7 | refresh keeps the session, logout closes it | [AuthContext.jsx#L11-L25](https://github.com/anelisasimon/Jewel_Orders/blob/2d542e547880ab2629fbe91ddb27901db2e193d5/frontend/src/auth/AuthContext.jsx#L11-L25) | refresh, then Ieșire |
| S11-R8 | README Stage 11 section + AI log | [README.md](https://github.com/anelisasimon/Jewel_Orders/blob/2d542e547880ab2629fbe91ddb27901db2e193d5/README.md), [ai-log/etapa-11.md](https://github.com/anelisasimon/Jewel_Orders/blob/2d542e547880ab2629fbe91ddb27901db2e193d5/ai-log/etapa-11.md) | read |
| S11-R9 | commit "Stage 11" pushed | https://github.com/anelisasimon/Jewel_Orders/commit/2d542e547880ab2629fbe91ddb27901db2e193d5 | commit history |

### Stage 10 verification checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S10-R1 | three tables with primary and foreign keys (`users`, `categorii`, `comenzi`) | [schema.sql#L20-L76](https://github.com/anelisasimon/Jewel_Orders/blob/main/database/schema.sql#L20-L76) | read |
| S10-R2 | data survives server and container restart | [docker-compose.yml#L17-L21](https://github.com/anelisasimon/Jewel_Orders/blob/main/docker-compose.yml#L17-L21), [volumes#L29-L30](https://github.com/anelisasimon/Jewel_Orders/blob/main/docker-compose.yml#L29-L30) | add an order, restart, refresh |
| S10-R3 | list shows the category name via JOIN | [comenzi.js (SELECT_COMANDA)#L15-L24](https://github.com/anelisasimon/Jewel_Orders/blob/main/backend/src/routes/comenzi.js#L15-L24) | open the list |
| S10-R4 | add, edit, toggle, delete from the UI | [ComandaDetaliuPage.jsx (edit)#L58-L63](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/pages/ComandaDetaliuPage.jsx#L58-L63), [(delete)#L112-L121](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/pages/ComandaDetaliuPage.jsx#L112-L121) | try each |
| S10-R5 | no SQL built from client values; every value is a `?` parameter | [comenzi.js](https://github.com/anelisasimon/Jewel_Orders/blob/main/backend/src/routes/comenzi.js) (the only `${}` in SQL are fixed constants and column names validated server side) | search for `${` in queries |
| S10-R6 | `.env` not on GitHub, app user is not root | [.gitignore#L6-L6](https://github.com/anelisasimon/Jewel_Orders/blob/main/.gitignore#L6-L6), [.env.example#L6-L8](https://github.com/anelisasimon/Jewel_Orders/blob/main/backend/.env.example#L6-L8) | repo file list |
| S10-R7 | `compose up` starts the DB, `down -v` resets it | [docker-compose.yml#L1-L4](https://github.com/anelisasimon/Jewel_Orders/blob/main/docker-compose.yml#L1-L4) | run both |
| S10-R8 | README Stage 10 section + AI log | README.md, [ai-log/etapa-10.md](https://github.com/anelisasimon/Jewel_Orders/blob/main/ai-log/etapa-10.md) | read |
| S10-R9 | commit "Stage 10" pushed | [Commit Stage 10](https://github.com/anelisasimon/Jewel_Orders/commits/main) | commit history |

### Stage 11 verification checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S11-R1 | register creates an account; password stored only as a bcrypt hash | [auth.js#L27-L53](https://github.com/anelisasimon/Jewel_Orders/blob/main/backend/src/routes/auth.js#L27-L53) | `SELECT parola_hash FROM users` |
| S11-R2 | wrong login returns 401 with a message that does not say what was wrong | [auth.js#L56-L73](https://github.com/anelisasimon/Jewel_Orders/blob/main/backend/src/routes/auth.js#L56-L73) | wrong password, unknown e-mail |
| S11-R3 | protected route returns 401 without token | [app.js#L23-L29](https://github.com/anelisasimon/Jewel_Orders/blob/main/backend/src/app.js#L23-L29), [auth.js#L4-L20](https://github.com/anelisasimon/Jewel_Orders/blob/main/backend/src/middleware/auth.js#L4-L20) | curl without header |
| S11-R4 | two users see different lists | [comenzi.js (req.user.id)#L97-L104](https://github.com/anelisasimon/Jewel_Orders/blob/main/backend/src/routes/comenzi.js#L97-L104) | log in as Ana, then Bogdan |
| S11-R5 | another user's item gives 404 on read, update and delete | [comenzi.js (getComanda)#L69-L75](https://github.com/anelisasimon/Jewel_Orders/blob/main/backend/src/routes/comenzi.js#L69-L75), [(loadComanda)#L82-L94](https://github.com/anelisasimon/Jewel_Orders/blob/main/backend/src/routes/comenzi.js#L82-L94) | curl with Ana's token on Bogdan's id |
| S11-R6 | `user_id` comes only from `req.user.id` | [comenzi.js](https://github.com/anelisasimon/Jewel_Orders/blob/main/backend/src/routes/comenzi.js), [middleware/auth.js#L14-L15](https://github.com/anelisasimon/Jewel_Orders/blob/main/backend/src/middleware/auth.js#L14-L15) | search for `req.body.user_id` |
| S11-R7 | refresh keeps the session, logout closes it | [AuthContext.jsx#L11-L25](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/auth/AuthContext.jsx#L11-L25), [api.js#L7-L14](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/api.js#L7-L14) | refresh, then Ieșire |
| S11-R8 | README Stage 11 section + AI log | README.md, [ai-log/etapa-11.md](https://github.com/anelisasimon/Jewel_Orders/blob/main/ai-log/etapa-11.md) | read |
| S11-R9 | commit "Stage 11" pushed | [Commit Stage 11](https://github.com/anelisasimon/Jewel_Orders/commits/main) | commit history |

Notes for the reviewer: the administrator role (`admin@jewelorders.local`) is the only account that sees every order; two clients created through `POST /auth/register` always get the `client` role and see only their own orders (S11-R4, S11-R5). The token is kept in `sessionStorage`, so a refresh keeps the session and closing the browser ends it. This is a known trade-off: any script that runs in the page can read it, which is why real applications prefer `httpOnly` cookies.
