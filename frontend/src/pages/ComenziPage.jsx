import { useEffect, useRef, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import PaymentDialog from "../components/PaymentDialog.jsx";
import EditDialog from "../components/EditDialog.jsx";
import JewelList from "../components/JewelList.jsx";
import OrderForm from "../components/OrderForm.jsx";
import { createComanda, deleteComanda, fetchCategorii, fetchComenzi, platesteComanda, updateComanda } from "../api.js";
import { ETAPE, lei } from "../utils.js";
import styles from "./ComenziPage.module.css";

const FILTRE = [
  { id: "toate", eticheta: "Toate" },
  { id: "active", eticheta: "În lucru" },
  { id: "livrate", eticheta: "Livrate" },
];

export default function ComenziPage() {
  const { showToast } = useOutletContext(); // notificările sunt în Layout
  const { esteAdmin } = useAuth();
  // Din pagina Catalog: /?produs=inel-solitar completează formularul cu piesa aleasă
  const [params, setParams] = useSearchParams();
  const produsAles = params.get("produs") || "";
  const [taskuri, setTaskuri] = useState([]);
  const [categorii, setCategorii] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtru, setFiltru] = useState("toate");
  const [cauta, setCauta] = useState("");
  const [sortare, setSortare] = useState("adaugare");
  const [editata, setEditata] = useState(null);
  const comandaNoua = useRef(null); // comanda cu card care așteaptă plata: se trimite la server abia după ce e plătită
  const [dePlatit, setDePlatit] = useState(null); // comanda cu card pentru care se deschide ecranul de plată

  // Rulează o singură dată, după prima randare
  useEffect(() => {
    let ignore = false; // nu se setează state dacă pagina s-a închis între timp
    async function load() {
      try {
        // cele două cereri pornesc în paralel
        const [dateComenzi, dateCategorii] = await Promise.all([fetchComenzi(), fetchCategorii()]);
        if (!ignore) {
          setTaskuri(dateComenzi);
          setCategorii(dateCategorii);
        }
      } catch (err) {
        if (!ignore) setError(`Nu am putut încărca datele: ${err.message}. Pornește baza de date (docker compose up -d) și serverul (npm run dev în backend)?`);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  // Întâi serverul, apoi state-ul: pe ecran ajunge doar ce s-a salvat.
  // handleAdd și handleSave nu prind eroarea: o lasă să ajungă în formular.
  async function handleAdd(date) {
    // Card: comanda NU se trimite serverului acum. Se deschide plata, iar comanda se înregistrează doar după ce plata reușește.
    if (date.plata_metoda === "card") {
      return new Promise((resolve, reject) => {
        comandaNoua.current = { date, resolve, reject, creata: false };
        setDePlatit({ titlu: date.titlu, pret: date.pret, factura_numar: "se emite după plată", draft: true });
      });
    }
    const creat = await createComanda({ ...date, gata: false }); // serverul întoarce comanda cu id
    setTaskuri((prev) => [creat, ...prev]);
    setError(null);
    showToast(`Comanda a fost înregistrată. Factura ${creat.factura_numar} a fost emisă.`);
    if (produsAles) setParams({}, { replace: true });
  }

  // Serverul marchează comanda plătită; lista se actualizează cu răspunsul lui
  async function handlePlata() {
    const noua = comandaNoua.current;
    if (noua) {
      // Plata simulată a reușit: acum se înregistrează comanda, deja plătită
      const creat = await createComanda({ ...noua.date, gata: false, plata_confirmata: true });
      noua.creata = true;
      setTaskuri((prev) => [creat, ...prev]);
      setError(null);
      if (produsAles) setParams({}, { replace: true });
      setDePlatit(creat);
      showToast(`Plata a fost acceptată. Comanda a fost înregistrată, factura ${creat.factura_numar} a fost emisă.`);
      noua.resolve();
      return;
    }
    const actualizat = await platesteComanda(dePlatit.id);
    setTaskuri((prev) => prev.map((t) => (t.id === actualizat.id ? actualizat : t)));
    setDePlatit(actualizat); // dialogul arată factura cu datele finale
    showToast("Plata a fost acceptată.");
  }

  // Dialogul de plată s-a închis; dacă comanda nouă nu a fost plătită, ea nu a fost trimisă
  function inchidePlata() {
    const noua = comandaNoua.current;
    comandaNoua.current = null;
    setDePlatit(null);
    if (noua && !noua.creata) noua.reject(new Error("plata nu a fost făcută, deci comanda nu a fost trimisă. Poți încerca din nou."));
  }

  async function handleSave(id, changes) {
    const actualizat = await updateComanda(id, changes);
    setTaskuri((prev) => prev.map((t) => (t.id === id ? actualizat : t)));
    setError(null);
    setEditata(null);
    showToast("Modificările au fost salvate.");
  }

  async function handleToggle(id) {
    const c = taskuri.find((t) => t.id === id);
    if (!c) return;
    try {
      const actualizat = await updateComanda(id, { gata: !c.gata });
      setTaskuri((prev) => prev.map((t) => (t.id === id ? actualizat : t)));
      setError(null);
      showToast(c.gata ? "Comanda a fost readusă în lucru." : "Comanda a fost marcată ca livrată.");
    } catch (err) {
      setError(`Nu am putut salva modificarea: ${err.message}`);
    }
  }

  async function handleAdvance(id) {
    const c = taskuri.find((t) => t.id === id);
    if (!c || c.gata || c.etapa >= ETAPE.length - 1) return;
    try {
      const actualizat = await updateComanda(id, { etapa: c.etapa + 1 });
      setTaskuri((prev) => prev.map((t) => (t.id === id ? actualizat : t)));
      setError(null);
      showToast(`Etapa: ${ETAPE[c.etapa + 1]}.`);
    } catch (err) {
      setError(`Nu am putut salva modificarea: ${err.message}`);
    }
  }

  async function handleDelete(id) {
    const comanda = taskuri.find((t) => t.id === id);
    if (!comanda) return;
    try {
      await deleteComanda(id);
      setTaskuri((prev) => prev.filter((t) => t.id !== id));
      setError(null);
      showToast("Comanda a fost ștearsă.", async () => {
        // Anularea recreează comanda pe server (primește un id nou) și o pune la început
        const fara = { ...comanda };
        delete fara.id;
        try {
          const recreata = await createComanda(fara);
          setTaskuri((prev) => [recreata, ...prev]);
        } catch (err) {
          setError(`Nu am putut restaura comanda: ${err.message}`);
        }
      });
    } catch (err) {
      setError(`Nu am putut șterge comanda: ${err.message}`);
    }
  }

  // Valori derivate: se recalculează la fiecare randare
  const active = taskuri.filter((t) => !t.gata).length;
  const valoare = taskuri.filter((t) => !t.gata).reduce((s, t) => s + (t.pret || 0), 0);
  const numere = { toate: taskuri.length, active, livrate: taskuri.length - active };

  const q = cauta.trim().toLowerCase();
  const vizibile = taskuri
    .filter((t) => (filtru === "active" ? !t.gata : filtru === "livrate" ? t.gata : true))
    .filter((t) => !q || t.titlu.toLowerCase().includes(q) || (t.client || "").toLowerCase().includes(q) || (esteAdmin && (t.cont_nume || "").toLowerCase().includes(q)))
    .sort((a, b) =>
      sortare === "termen" ? (a.termen || "9999").localeCompare(b.termen || "9999")
      : sortare === "pret" ? (b.pret || 0) - (a.pret || 0)
      : Number(a.gata) - Number(b.gata) // ordinea implicită, ca la server: întâi cele active
    );

  return (
    <>
      <section className="panel">
        <h2>Comandă nouă</h2>
        <OrderForm key={produsAles ? `${produsAles}-${categorii.length}` : "nou"} produsInitial={produsAles} categorii={categorii} textButon="Înregistrează comanda" onSubmit={handleAdd} />
      </section>

      <div className={styles.ornament} aria-hidden="true"><span /></div>

      <section className="panel">
        <h2>{esteAdmin ? "Toate comenzile" : "Comenzile mele"}</h2>
        <p className={styles.summary}>
          {taskuri.length} comenzi, dintre care {active} active
          {valoare > 0 && ` · ${lei(valoare)} în lucru`}
        </p>
        {loading && (
          <p className="info" data-testid="loading">
            Se încarcă comenzile...
          </p>
        )}
        {error && (
          <p className="error" data-testid="error">
            {error}
          </p>
        )}
        {!loading && !(error && taskuri.length === 0) && (
          <>
            <div className={styles.filters} role="group" aria-label="Filtrare comenzi">
              {FILTRE.map((f) => (
                <button key={f.id} type="button" className={filtru === f.id ? `${styles.filterBtn} ${styles.active}` : styles.filterBtn} onClick={() => setFiltru(f.id)}>
                  {f.eticheta} <span className={styles.count}>{numere[f.id]}</span>
                </button>
              ))}
            </div>
            <div className={styles.toolbar}>
              <input type="search" className={`${styles.field} ${styles.search}`} value={cauta} onChange={(e) => setCauta(e.target.value)} placeholder={esteAdmin ? "Caută după piesă, client sau cont…" : "Caută după piesă sau client…"} aria-label="Caută comenzi" />
              <select className={styles.field} value={sortare} onChange={(e) => setSortare(e.target.value)} aria-label="Sortare">
                <option value="adaugare">Cele mai noi primele</option>
                <option value="termen">Termen apropiat</option>
                <option value="pret">Preț descrescător</option>
              </select>
            </div>
            <JewelList
              taskuri={vizibile}
              arataCont={esteAdmin}
              onToggle={handleToggle}
              onAdvance={handleAdvance}
              onEdit={setEditata}
              onDelete={handleDelete}
              mesajGol={taskuri.length === 0 ? undefined : "Nicio comandă nu se potrivește căutării."}
            />
          </>
        )}
      </section>

      {dePlatit && <PaymentDialog comanda={dePlatit} onPay={handlePlata} onClose={inchidePlata} />}
      {editata && <EditDialog key={editata.id} comanda={editata} categorii={categorii} onSave={handleSave} onClose={() => setEditata(null)} />}
    </>
  );
}
