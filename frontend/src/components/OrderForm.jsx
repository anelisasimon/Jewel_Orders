import { useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { gasesteProdus } from "../catalog.js";
import { CATEGORIE_PE_TIP, LIMITA_CASH, METALE, PLATI, TIPURI } from "../constants.js";
import { ETAPE, lei, pretPentru } from "../utils.js";
import CatalogPicker from "./CatalogPicker.jsx";
import styles from "./OrderForm.module.css";

const CANTITATE_MAX = 100;
const GOL = { titlu: "", tip: "", prioritate: "", client: "", termen: "", etapa: 0, produsId: "", descriere: "", livrare: "ridicare", adresa: "", categorie_id: null, gata: false, plata_metoda: "cash", cantitate: 1, notificare_email: false };
const DESCRIERE_MAX = 500;
const ADRESA_MIN = 8;
const ADRESA_MAX = 200;
const TITLU_MAX = 100;
const CLIENT_MIN = 2;
const CLIENT_MAX = 60;
const FARA_EROARE = { camp: "", mesaj: "" };

// Formularul pornit din pagina Catalog: piesa aleasă completează câmpurile ca în CatalogPicker
function dinProdus(id, categorii) {
  const p = id ? gasesteProdus(id) : null;
  if (!p) return GOL;
  const categorie = categorii.find((c) => c.nume === CATEGORIE_PE_TIP[p.tip])?.id ?? null;
  return { ...GOL, produsId: p.id, titlu: p.nume, tip: p.tip, prioritate: p.metal, categorie_id: categorie };
}

// Data de azi, în forma aaaa-ll-zz, ca să poată fi comparată cu valoarea din câmpul de dată
function azi() {
  const d = new Date();
  const luna = String(d.getMonth() + 1).padStart(2, "0");
  const zi = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${luna}-${zi}`;
}

// Formular controlat: state-ul React este sursa de adevăr pentru câmpuri.
// Se folosește pentru comandă nouă, în dialogul de editare din listă și pe pagina de detaliu.
// "categorii" vine de la GET /categorii; "testIds" decide dacă formularul poartă atributele data-testid
// (implicit doar cel de adăugare; nu pot exista două formulare cu aceleași atribute pe aceeași pagină).
export default function OrderForm({ initial, produsInitial, categorii = [], cuEtapa, testIds = !initial, textButon, onSubmit, onCancel, onCerere }) {
  const { esteAdmin } = useAuth();
  const [v, setV] = useState(() => (initial ? { ...GOL, ...initial } : dinProdus(produsInitial, categorii)));
  const [eroare, setEroare] = useState(FARA_EROARE);
  const [trimite, setTrimite] = useState(false);
  // Categoria propusă după tip se aplică doar până o alege utilizatorul; la editare nu se schimbă singură
  const [categorieManuala, setCategorieManuala] = useState(Boolean(initial));

  const set = (camp) => (e) => setV({ ...v, [camp]: e.target.value });
  // Dacă se schimbă metalul, piesa nu mai este cea din catalog
  const setPiesa = (camp) => (e) => setV({ ...v, [camp]: e.target.value, produsId: "" });

  // Categoria care se potrivește tipului (după nume), sau null dacă nu există
  const categoriePentru = (tip) => categorii.find((c) => c.nume === CATEGORIE_PE_TIP[tip])?.id ?? null;
  const propuneCategoria = (tip) => (categorieManuala ? {} : { categorie_id: categoriePentru(tip) });

  const setTip = (e) => setV({ ...v, tip: e.target.value, produsId: "", ...propuneCategoria(e.target.value) });
  // "" (Fără categorie) devine null, restul se convertește în număr, deoarece baza de date așteaptă un număr
  const setCategorie = (e) => {
    setCategorieManuala(true);
    setV({ ...v, categorie_id: e.target.value === "" ? null : Number(e.target.value) });
  };

  // Alegerea unui produs din catalog completează piesa; "personalizată" (null) o golește
  function alegeProdus(p) {
    if (p) setV({ ...v, produsId: p.id, titlu: p.nume, tip: p.tip, prioritate: p.metal, descriere: "", ...propuneCategoria(p.tip) });
    else if (v.produsId) setV({ ...v, produsId: "", titlu: "", tip: "", prioritate: "", ...propuneCategoria("") });
  }

  const tid = (nume) => (testIds ? nume : undefined);

  // Prețul apare automat imediat ce sunt alese piesa și metalul
  const produs = v.produsId ? gasesteProdus(v.produsId) : null;
  const platita = initial?.plata_status === "platita";
  // Lucrul a început sau comanda e plătită: clientul nu mai schimbă singur piesa, cantitatea, primirea și plata
  const blocat = Boolean(initial?.blocata) && !esteAdmin;
  // După plată prețul nu se mai schimbă (factura este emisă), deci se păstrează cel salvat
  const pretUnitar = produs ? produs.pret : pretPentru(v.tip, v.prioritate);
  const cantitate = Math.max(1, Math.min(CANTITATE_MAX, Math.floor(Number(v.cantitate)) || 1));
  // pret = totalul comenzii (preț unitar × cantitate)
  const pret = platita || blocat ? Number(initial.pret) : pretUnitar * cantitate;

  // Întoarce problema găsită sau null dacă datele sunt valide
  function valideaza() {
    const titlu = v.titlu.trim();
    const client = v.client.trim();
    if (titlu === "") return { camp: "titlu", mesaj: "Denumirea piesei este obligatorie." };
    if (titlu.length > TITLU_MAX) return { camp: "titlu", mesaj: `Denumirea are maximum ${TITLU_MAX} de caractere.` };
    if (!v.tip) return { camp: "tip", mesaj: "Alege tipul piesei." };
    if (!v.prioritate) return { camp: "prioritate", mesaj: "Alege metalul prețios." };
    if (client === "") return { camp: "client", mesaj: "Numele clientului este obligatoriu." };
    if (client.length < CLIENT_MIN) return { camp: "client", mesaj: `Numele clientului are minimum ${CLIENT_MIN} caractere.` };
    if (client.length > CLIENT_MAX) return { camp: "client", mesaj: `Numele clientului are maximum ${CLIENT_MAX} de caractere.` };
    if (!initial && v.termen && v.termen < azi()) return { camp: "termen", mesaj: "Termenul de predare nu poate fi în trecut." };
    if (v.plata_metoda === "cash" && pret > LIMITA_CASH) {
      return { camp: "plata_metoda", mesaj: `Plata în numerar nu poate depăși ${LIMITA_CASH.toLocaleString("ro-RO")} lei. Alege plata cu cardul.` };
    }
    if (v.livrare === "livrare") {
      const adresa = v.adresa.trim();
      if (adresa.length < ADRESA_MIN) return { camp: "adresa", mesaj: `Adresa de livrare are minimum ${ADRESA_MIN} caractere.` };
      if (adresa.length > ADRESA_MAX) return { camp: "adresa", mesaj: `Adresa are maximum ${ADRESA_MAX} de caractere.` };
    }
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault(); // oprește reîncărcarea paginii
    const problema = valideaza();
    if (problema) {
      setEroare(problema);
      return;
    }
    setEroare(FARA_EROARE);
    setTrimite(true);
    try {
      // Se trimit doar câmpurile comenzii (nu și categorie_nume sau created_at primite de la server)
      await onSubmit({
        titlu: v.titlu.trim(),
        tip: v.tip,
        prioritate: v.prioritate,
        client: v.client.trim(),
        termen: v.termen,
        pret,
        etapa: Number(v.etapa),
        gata: v.gata,
        notificare_email: v.livrare === "livrare" && v.notificare_email,
        produsId: v.produsId || null,
        descriere: v.produsId ? "" : v.descriere.trim(),
        livrare: v.livrare,
        adresa: v.livrare === "livrare" ? v.adresa.trim() : "",
        categorie_id: v.categorie_id,
        plata_metoda: v.plata_metoda,
        cantitate,
      });
      if (!initial) {
        setV(GOL); // câmpurile se golesc doar dacă salvarea a reușit
        setCategorieManuala(false);
      }
    } catch (err) {
      setEroare({ camp: "", mesaj: `Nu am putut salva comanda: ${err.message}` });
    } finally {
      setTrimite(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate data-testid={tid("form")}>
      {!initial && (
        <div className={styles.full}>
          <CatalogPicker selectat={v.produsId} onSelect={alegeProdus} tid={tid} />
        </div>
      )}
      <label className={styles.full}>
        Denumire piesă
        <input
          type="text"
          value={v.titlu}
          onChange={set("titlu")}
          placeholder="Ex: Inel de logodnă cu smarald"
          maxLength={TITLU_MAX}
          aria-invalid={eroare.camp === "titlu"}
          data-testid={tid("form-title")}
        />
      </label>
      <label>
        Tip piesă
        <select value={v.tip} onChange={setTip} disabled={blocat} required aria-invalid={eroare.camp === "tip"} data-testid={tid("form-tip")}>
          <option value="" disabled>Alege tipul piesei</option>
          {TIPURI.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </label>
      <label>
        Metal prețios
        <select value={v.prioritate} onChange={setPiesa("prioritate")} disabled={blocat} required aria-invalid={eroare.camp === "prioritate"} data-testid={tid("form-prioritate")}>
          <option value="" disabled>Alege metalul</option>
          {METALE.map((m) => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
      </label>

      <label>
        Categorie
        <select value={v.categorie_id ?? ""} onChange={setCategorie} data-testid={tid("form-categorie_id")}>
          <option value="">Fără categorie</option>
          {categorii.map((c) => (
            <option key={c.id} value={c.id}>{c.nume}</option>
          ))}
        </select>
      </label>

      <label>
        Cantitate
        <input
          type="number"
          min={1}
          max={CANTITATE_MAX}
          step={1}
          value={v.cantitate}
          onChange={set("cantitate")}
          disabled={platita || blocat}
          data-testid={tid("form-cantitate")}
        />
      </label>

      {pret > 0 && (
        <div className={styles.priceBox}>
          <div>
            <span className={styles.priceLabel}>Preț</span>
            <small>
              {cantitate > 1 ? `${cantitate} × ${lei(pretUnitar)} · ` : ""}
              {produs ? "Preț din catalog" : "Estimat după tipul piesei și metalul ales"}
            </small>
          </div>
          <strong>{lei(pret)}</strong>
        </div>
      )}

      <label>
        Nume client
        <input
          type="text"
          value={v.client}
          onChange={set("client")}
          placeholder="Ex: Maria Popescu"
          maxLength={CLIENT_MAX}
          aria-invalid={eroare.camp === "client"}
          data-testid={tid("form-client")}
        />
      </label>
      <label>
        Termen predare (opțional)
        <input type="date" value={v.termen} onChange={set("termen")} aria-invalid={eroare.camp === "termen"} data-testid={tid("form-termen")} />
      </label>
      {!v.produsId && (
        <label className={styles.full}>
          Detalii despre piesa dorită (opțional)
          <textarea
            value={v.descriere}
            onChange={set("descriere")}
            disabled={blocat}
            rows={3}
            maxLength={DESCRIERE_MAX}
            placeholder="Ex: inel cu gravură pe interior, piatră ovală, finisaj mat"
            data-testid={tid("form-descriere")}
          />
        </label>
      )}

      <fieldset className={styles.delivery}>
        <legend>Primirea comenzii</legend>
        <div className={styles.options} role="radiogroup" aria-label="Primirea comenzii">
          <label className={styles.option}>
            <input type="radio" name="livrare" value="ridicare" checked={v.livrare === "ridicare"} onChange={set("livrare")} disabled={blocat} data-testid={tid("form-livrare-ridicare")} />
            Ridicare din magazin
          </label>
          <label className={styles.option}>
            <input type="radio" name="livrare" value="livrare" checked={v.livrare === "livrare"} onChange={set("livrare")} disabled={blocat} data-testid={tid("form-livrare-adresa")} />
            Livrare la adresă
          </label>
        </div>
        {v.livrare === "livrare" && (
          <label className={styles.addr}>
            Adresa de livrare
            <input
              type="text"
              value={v.adresa}
              onChange={set("adresa")}
              placeholder="Strada, număr, oraș"
              maxLength={ADRESA_MAX}
              aria-invalid={eroare.camp === "adresa"}
              data-testid={tid("form-adresa")}
            />
          </label>
        )}
        {v.livrare === "livrare" && (
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={Boolean(v.notificare_email)}
              onChange={(e) => setV({ ...v, notificare_email: e.target.checked })}
              data-testid={tid("form-email")}
            />
            Vreau un e-mail când comanda pleacă spre mine (simulat în aplicație)
          </label>
        )}
      </fieldset>

      <fieldset className={styles.delivery}>
        <legend>Modalitate de plată</legend>
        <div className={styles.options} role="radiogroup" aria-label="Modalitate de plată">
          {PLATI.map((p) => (
            <label key={p.value} className={styles.option}>
              <input
                type="radio"
                name={`plata${initial ? "-edit" : ""}`}
                value={p.value}
                checked={v.plata_metoda === p.value}
                disabled={platita || blocat}
                onChange={set("plata_metoda")}
                data-testid={tid(`form-plata-${p.value}`)}
              />
              {p.value === "cash" ? "Numerar (maximum 10.000 lei)" : "Card online"}
            </label>
          ))}
        </div>
        {platita && <p className={styles.hint}>Comanda este plătită, deci modalitatea de plată nu se mai schimbă.</p>}
        {!platita && v.plata_metoda === "card" && <p className={styles.hint}>După înregistrare se deschide ecranul de plată (simulat).</p>}
        {!platita && v.plata_metoda === "cash" && pret > LIMITA_CASH && (
          <p className={styles.hint} role="alert">
            Suma depășește {LIMITA_CASH.toLocaleString("ro-RO")} lei: pentru numerar nu este permis, alege cardul.
          </p>
        )}
      </fieldset>

      {blocat && (
        <div className={`${styles.full} ${styles.locked}`} role="note" data-testid={tid("form-blocat")}>
          <p>
            Piesa, cantitatea, primirea și plata sunt blocate: lucrul a început sau comanda este plătită. Poți modifica în continuare termenul,
            numele și adresa.
          </p>
          {onCerere && (
            <button type="button" className={styles.ghost} onClick={onCerere} data-testid={tid("form-cere")}>
              Cere o modificare
            </button>
          )}
        </div>
      )}

      {cuEtapa && esteAdmin && (
        <label className={styles.full}>
          Etapa de lucru
          <select value={v.etapa} onChange={set("etapa")}>
            {ETAPE.map((nume, i) => (
              <option key={nume} value={i}>{nume}</option>
            ))}
          </select>
        </label>
      )}
      {cuEtapa && esteAdmin && (
        <label className={`${styles.full} ${styles.check}`}>
          <input type="checkbox" checked={v.gata} onChange={(e) => setV({ ...v, gata: e.target.checked })} data-testid={tid("form-gata")} />
          Comandă livrată
        </label>
      )}

      {eroare.mesaj && (
        <p className={`error ${styles.formError}`} data-testid={tid("form-error")}>
          {eroare.mesaj}
        </p>
      )}

      <div className={styles.actions}>
        {onCancel && <button type="button" className={styles.ghost} onClick={onCancel} disabled={trimite}>Anulează</button>}
        <button type="submit" disabled={trimite} data-testid={tid("form-submit")}>
          {trimite ? "Se salvează..." : textButon}
        </button>
      </div>
    </form>
  );
}
