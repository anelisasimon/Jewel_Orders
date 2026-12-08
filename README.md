# JewelOrders
A complete order management web system for a custom jewelry boutique, tracking bespoke pieces, materials, manufacturing status, and customer deliveries.

## Data model
| Field | Type | Notes |
| :--- | :--- | :--- |
| item | text | required, max 100 chars (ex: piece name and design details) |
| delivered | boolean | toggled from the list, default false (Livrată / În atelier) |
| material | fixed values | Aur Galben 18K, Aur Alb 14K, Argint 925, Platina |
| category | relation | Inele & Verighete, Coliere & Pandantive, Bratari, Cercei |
| user | relation | the jeweler / store manager (from week 11) |

Sample data used across all stages:
1. Inel Solitar cu Diamant Solitaire, active, Aur Galben 18K
2. Bratara Tennis cu Pietre Pretioase, done, Aur Alb 14K
3. Colier cu Pandantiv Inima Gravat, active, Argint 925

## How to run
```bash
# terminal 1, http://localhost:3001
cd frontend
npm run api

# terminal 2, http://localhost:5173
cd frontend
npm run dev
```
Then open the address printed in the terminal (http://localhost:5173).


## AI usage
| Tool | Used for |
| :--- | :--- |
| Gemini | Defining project theme data model, generating HTML/CSS template, JavaScript data logic, and documentation |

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

## How to run
    cd backend && npm install && npm run dev    # terminal 1, port 3001
    cd frontend && npm install && npm run dev   # terminal 2, port 5173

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
- [ ] Stage 10: MariaDB and full CRUD

## Verification checklist

### Stage 1 verification checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S1-R1 | README: description, fields, sample data, how to run | README.md | read |
| S1-R2 | AI usage section | README.md | read |
| S1-R3 | AI log for stage 1 | ai-log/etapa-01.md | read |
| S1-R4 | header, form (text + select), 3 cards with own data | [index.html#L12-L65](https://github.com/anelisasimon/Jewel_Orders/blob/main/index.html#L12-L65) | open the page |
| S1-R5 | finished card looks different | [style.css#L154-L157](https://github.com/anelisasimon/Jewel_Orders/blob/main/style.css#L154-L157) | look at the card |
| S1-R6 | 2 columns on desktop, 1 under 700px | [style.css#L173-L177](https://github.com/anelisasimon/Jewel_Orders/blob/main/style.css#L173-L177) | resize < 700px |
| S1-R7 | visible focus, readable dark theme | [style.css#L168-L191](https://github.com/anelisasimon/Jewel_Orders/blob/main/style.css#L168-L191) | Tab; dark mode |
| S1-R8 | commit "Stage 1" pushed | [Commit Stage 1](https://github.com/anelisasimon/Jewel_Orders/commits/main) | commit history |

### Stage 2 verification checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S2-R1 | JS file linked, logs on page load | [index.html#L64](https://github.com/anelisasimon/Jewel_Orders/blob/main/index.html#L64) | open page, F12 |
| S2-R2 | 3+ items with id, name, state, tag | [taskuri.js#L2-L6](https://github.com/anelisasimon/Jewel_Orders/blob/main/taskuri.js#L2-L6) | read |
| S2-R3 | list, count, search, add, toggle, delete | [taskuri.js#L11-L64](https://github.com/anelisasimon/Jewel_Orders/blob/main/taskuri.js#L11-L64) | console output |
| S2-R4 | add rejects empty name and invalid tag | [taskuri.js#L30-L38](https://github.com/anelisasimon/Jewel_Orders/blob/main/taskuri.js#L30-L38) | last 2 console lines |
| S2-R5 | original array unchanged after add | [taskuri.js#L75](https://github.com/anelisasimon/Jewel_Orders/blob/main/taskuri.js#L75) | console line |
| S2-R6 | README Stage 2 section + AI log | README.md, [ai-log/etapa-02.md](https://github.com/anelisasimon/Jewel_Orders/blob/main/ai-log/etapa-02.md) | read |
| S2-R7 | commit "Stage 2" pushed | [Commit Stage 2](https://github.com/anelisasimon/Jewel_Orders/commits/main) | commit history |

### Stage 3 verification checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S3-R1 | npm run dev starts without errors | [frontend/package.json](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/package.json) | npm install, npm run dev |
| S3-R2 | app name and counter computed from data | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx) | edit data, save |
| S3-R3 | data from README, not from the example | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx) | compare with README |
| S3-R4 | stage 1 styles reused | [frontend/src/App.css](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.css) | look at the page |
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
| S5-R6 | light/dark toggle: state + data-theme on html | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx), [frontend/src/App.css](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.css) | click the button, both system themes |
| S5-R7 | no console warnings; README + AI log | README.md, [ai-log/etapa-05.md](https://github.com/anelisasimon/Jewel_Orders/blob/main/ai-log/etapa-05.md) | F12, Console |
| S5-R8 | commit "Stage 5" pushed | [Commit Stage 5](https://github.com/anelisasimon/Jewel_Orders/commits/main) | commit history |

### Stage 6 verification checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S6-R1 | npm run api starts, route shows JSON | [frontend/package.json](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/package.json), [frontend/db.json](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/db.json) | open localhost:3001/comenzi |
| S6-R2 | data no longer in React code | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx) | read (useState([])) |
| S6-R3 | loading message while waiting | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx) | --delay 4000 |
| S6-R4 | error message when API is down | [frontend/src/App.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/App.jsx) | stop npm run api, refresh |
| S6-R5 | fetch only in api.js, URL from env | [frontend/src/api.js](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/src/api.js), [frontend/.env.example](https://github.com/anelisasimon/Jewel_Orders/blob/main/frontend/.env.example) | search for fetch |
| S6-R6 | README Stage 6 section + AI log | README.md, [ai-log/etapa-06.md](https://github.com/anelisasimon/Jewel_Orders/blob/main/ai-log/etapa-06.md) | read |
| S6-R7 | commit "Stage 6" pushed | [Commit Stage 6](https://github.com/anelisasimon/Jewel_Orders/commits/main) | commit history |

## Verification table, Stage 7

| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S7-R1 | controlled form: value + onChange on every field | [OrderForm.jsx#L67-L143](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/components/OrderForm.jsx#L67-L143) | read |
| S7-R2 | empty title shows an error, nothing is sent | [OrderForm.jsx#L34-L46](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/components/OrderForm.jsx#L34-L46) (valideaza) | submit empty, watch Network |
| S7-R3 | added item shows in the list and survives refresh | [App.jsx#L66-L71](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/App.jsx#L66-L71) (handleAdd), [api.js#L22-L24](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/api.js#L22-L24) | add, refresh |
| S7-R4 | toggle and delete survive refresh | [App.jsx#L82-L93](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/App.jsx#L82-L93), [App.jsx#L108-L129](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/App.jsx#L108-L129) | toggle/delete, refresh |
| S7-R5 | button disabled while sending, form cleared only on success | [OrderForm.jsx#L48-L64](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/components/OrderForm.jsx#L48-L64), [OrderForm.jsx#L147](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/components/OrderForm.jsx#L147) | --delay 3000; stop API and submit |
| S7-R6 | tw.json and the data-testid attributes from table 7.3 | [tw.json](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/tw.json), [JewelCard.jsx#L17-L55](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/components/JewelCard.jsx#L17-L55), [JewelList.jsx#L7](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/components/JewelList.jsx#L7) | querySelectorAll in the console |
| S7-R7 | README Stage 7 section + AI log | [README.md](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/README.md), [ai-log/etapa-07.md](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/ai-log/etapa-07.md) | read |
| S7-R8 | commit "Stage 7" pushed | link to the commit | commit history |

## Verification table, Stage 8

| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S8-R1 | header navigation changes page without reload | [App.jsx#L12-L19](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/App.jsx#L12-L19), [Layout.jsx#L46-L57](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/components/Layout.jsx#L46-L57) | click links, watch Network |
| S8-R2 | click on an item opens its detail page | [JewelCard.jsx#L37](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/components/JewelCard.jsx#L37), [ComandaDetaliuPage.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/pages/ComandaDetaliuPage.jsx) | click a title |
| S8-R3 | refresh on the detail URL works; missing id shows an error | [ComandaDetaliuPage.jsx#L19-L58](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/pages/ComandaDetaliuPage.jsx#L19-L58), [api.js#L37-L39](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/api.js#L37-L39) | refresh /comenzi/1, open /comenzi/999 |
| S8-R4 | unknown URL shows the app 404 page | [App.jsx#L17](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/App.jsx#L17) (path="*"), [NotFoundPage.jsx](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/pages/NotFoundPage.jsx) | open /ceva |
| S8-R5 | each component has its .module.css; index.css only shared styles | [src/components](https://github.com/anelisasimon/Jewel_Orders/tree/COMMIT/frontend/src/components), [src/pages](https://github.com/anelisasimon/Jewel_Orders/tree/COMMIT/frontend/src/pages), [index.css](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/index.css) | read |
| S8-R6 | data-testid attributes from tables 7.3 and 8.2; detail route /<resource>/:id | [Layout.jsx#L46](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/components/Layout.jsx#L46), [JewelCard.jsx#L37](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/components/JewelCard.jsx#L37), [ComandaDetaliuPage.jsx#L64-L74](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/pages/ComandaDetaliuPage.jsx#L64-L74), [NotFoundPage.jsx#L6](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/pages/NotFoundPage.jsx#L6), [tw.json](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/tw.json) | querySelector in the console |
| S8-R7 | README Stage 8 section + AI log | [README.md](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/README.md), [ai-log/etapa-08.md](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/ai-log/etapa-08.md) | read |
| S8-R8 | commit "Stage 8" pushed | link to the commit | commit history |

## Verification table, Stage 9

| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S9-R1 | npm run dev in backend/ starts the API on 3001 | [package.json](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/backend/package.json), [server.js](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/backend/src/server.js) | run it, open /health |
| S9-R2 | all five routes answer with the right codes | [routes/comenzi.js#L32-L72](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/backend/src/routes/comenzi.js#L32-L72) | npm run smoke |
| S9-R3 | invalid data returns 400 with a clear message | [validation.js#L38-L183](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/backend/src/validation.js#L38-L183) | POST with empty title |
| S9-R4 | React app works with json-server removed | [frontend/package.json](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/package.json), [api.js#L11-L15](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/frontend/src/api.js#L11-L15) | stop everything but backend |
| S9-R5 | no CORS errors in the browser console | [app.js#L8-L9](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/backend/src/app.js#L8-L9) (cors) | open console |
| S9-R6 | README Stage 9 section + AI log | [README.md](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/README.md), [ai-log/etapa-09.md](https://github.com/anelisasimon/Jewel_Orders/blob/COMMIT/ai-log/etapa-09.md) | read |
| S9-R7 | commit "Stage 9" pushed | link to the commit | commit history |