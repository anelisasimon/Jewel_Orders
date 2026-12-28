import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { deleteComanda, fetchCategorii, fetchComanda, fetchCereriComanda, platesteComanda, seteazaCurier, trimiteCerere, updateComanda } from "../api.js";
import CurierTracker from "../components/CurierTracker.jsx";
import RequestDialog from "../components/RequestDialog.jsx";
import JewelIcon from "../components/JewelIcon.jsx";
import PaymentDialog from "../components/PaymentDialog.jsx";
import OrderForm from "../components/OrderForm.jsx";
import ProductImage from "../components/ProductImage.jsx";
import StageTracker from "../components/StageTracker.jsx";
import { gasesteProdus } from "../catalog.js";
import { ETICHETE_CAMP, ETICHETE_CERERE, ETICHETE_LIVRARE, ETICHETE_PLATA, ETICHETE_TIP, PASI_CURIER, arataValoare } from "../constants.js";
import { ETAPE, ETICHETE_MATERIAL, formateazaData, infoTermen, lei } from "../utils.js";
import styles from "./ComandaDetaliuPage.module.css";

export default function ComandaDetaliuPage() {
  const { id } = useParams(); // text din URL, de exemplu "3"
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const { esteAdmin } = useAuth();
  const [task, setTask] = useState(null);
  const [categorii, setCategorii] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // eroare la încărcare
  const [eroareActiune, setEroareActiune] = useState(""); // eroare la ștergere
  const [editare, setEditare] = useState(false);
  const [plateste, setPlateste] = useState(false); // ecranul de plată cu cardul
  const [searchParams, setSearchParams] = useSearchParams();
  const [cerere, setCerere] = useState(searchParams.get("cerere") === "1"); // dialogul de cerere de modificare
  const [cereri, setCereri] = useState([]);

  // Se reîncarcă dacă se schimbă id-ul din adresă; comanda și categoriile se cer în paralel
  useEffect(() => {
    let ignore = false;
    Promise.all([fetchComanda(id), fetchCategorii(), fetchCereriComanda(id)])
      .then(([dateComanda, dateCategorii, dateCereri]) => {
        if (!ignore) {
          setTask(dateComanda);
          setCategorii(dateCategorii);
          setCereri(dateCereri);
          setError(null); // o eroare de la un id anterior nu mai este valabilă
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  // „Modifică” din CRUD: PATCH, apoi comanda de pe ecran este înlocuită cu răspunsul serverului.
  // Eroarea nu se prinde aici: ajunge în formular, care o afișează.
  async function handleSave(modificari) {
    const actualizat = await updateComanda(task.id, modificari);
    setTask(actualizat);
    setEditare(false);
    showToast("Modificările au fost salvate.");
  }

  // Card: clientul sau administratorul plătește (simulat). Numerar: administratorul confirmă încasarea la predare.
  async function handlePlata() {
    const actualizat = await platesteComanda(task.id);
    setTask(actualizat);
    showToast("Plata a fost înregistrată.");
  }

  async function handleIncasare() {
    setEroareActiune("");
    try {
      await handlePlata();
    } catch (err) {
      setEroareActiune(`Nu am putut înregistra plata: ${err.message}`);
    }
  }

  // Cererea de modificare: se trimite atelierului; comanda nu se schimbă până la aprobare
  async function handleCerere(modificari, motiv) {
    const noua = await trimiteCerere(task.id, modificari, motiv);
    setCereri([noua, ...cereri]);
    setEditare(false);
    showToast("Cererea a fost trimisă atelierului.");
  }

  function inchideCerere() {
    setCerere(false);
    if (searchParams.has("cerere")) setSearchParams({}, { replace: true });
  }

  // Administratorul avansează livrarea cu un pas
  const indexCurier = task ? PASI_CURIER.findIndex((p) => p.value === task.curier_status) : 0;
  const urmatorCurier = PASI_CURIER[indexCurier + 1];
  async function handleCurier() {
    setEroareActiune("");
    try {
      const actualizat = await seteazaCurier(task.id, urmatorCurier.value);
      setTask(actualizat);
      showToast(
        urmatorCurier.value === "in_livrare" && task.notificare_email
          ? "Comanda este în livrare. E-mailul simulat a fost trimis clientului."
          : `Livrare: ${urmatorCurier.label}.`
      );
    } catch (err) {
      setEroareActiune(`Nu am putut actualiza livrarea: ${err.message}`);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Ștergi comanda „${task.titlu}”?`)) return;
    try {
      await deleteComanda(task.id);
      showToast("Comanda a fost ștearsă.");
      navigate("/"); // înapoi la listă după ștergere
    } catch (err) {
      setEroareActiune(`Nu am putut șterge comanda: ${err.message}`);
    }
  }

  if (loading) {
    return (
      <p className="info" data-testid="loading">
        Se încarcă comanda...
      </p>
    );
  }

  if (error || !task) {
    return (
      <section className="panel">
        <p className="error" data-testid="error">
          Comanda nu a putut fi încărcată: {error}
        </p>
        <Link to="/" className={styles.back}>
          Înapoi la listă
        </Link>
      </section>
    );
  }

  const info = task.gata ? null : infoTermen(task.termen);
  const produs = task.produsId ? gasesteProdus(task.produsId) : null;

  // Modul de editare: același formular ca la adăugare, cu valorile comenzii
  if (editare) {
    return (
      <section className={`panel ${styles.detail}`} data-testid="detail">
        <Link to="/" className={styles.back}>
          ← Înapoi la listă
        </Link>
        <h2>Editează comanda</h2>
        <OrderForm
          initial={task}
          categorii={categorii}
          cuEtapa
          testIds
          textButon="Salvează"
          onSubmit={handleSave}
          onCancel={() => setEditare(false)}
          onCerere={() => setCerere(true)}
        />
        {cerere && <RequestDialog comanda={task} onSend={handleCerere} onClose={inchideCerere} />}
      </section>
    );
  }

  return (
    <>
    <section className={`panel ${styles.detail}`} data-testid="detail">
      <Link to="/" className={styles.back}>
        ← Înapoi la listă
      </Link>

      <div className={styles.head}>
        <div className={produs ? `${styles.icon} ${styles.photo}` : styles.icon}>
          {produs ? <ProductImage produsId={task.produsId} alt={produs.nume} /> : <JewelIcon tip={task.tip} />}
        </div>
        <div>
          <h2 className={task.gata ? styles.done : undefined} data-testid="detail-title">
            {task.titlu}
          </h2>
        </div>
      </div>

      <StageTracker etapa={task.etapa} gata={task.gata} />

      <dl className={styles.fields}>
        <dt>Produs</dt>
        <dd>{produs ? `Din catalog: ${produs.nume}` : "Piesă personalizată"}</dd>
        {task.descriere && (
          <>
            <dt>Detalii</dt>
            <dd>{task.descriere}</dd>
          </>
        )}
        <dt>Tip piesă</dt>
        <dd>{ETICHETE_TIP[task.tip] || task.tip}</dd>
        <dt>Categorie</dt>
        <dd>{task.categorie_nume ?? "Fără categorie"}</dd>
        <dt>Metal prețios</dt>
        <dd>
          <span className={`badge badge-${task.prioritate}`}>{ETICHETE_MATERIAL[task.prioritate] || task.prioritate}</span>
        </dd>
        <dt>Client</dt>
        <dd>{task.client || "—"}</dd>
        <dt>Termen predare</dt>
        <dd className={info ? styles[info.clasa] : undefined}>
          {task.termen ? formateazaData(task.termen) : "—"}
          {info && ` · ${info.text}`}
        </dd>
        {task.cantitate > 1 && (
          <>
            <dt>Cantitate</dt>
            <dd>{task.cantitate} bucăți</dd>
          </>
        )}
        <dt>Preț</dt>
        <dd className={styles.price}>{task.pret > 0 ? lei(task.pret) : "—"}</dd>
        <dt>Plată</dt>
        <dd data-testid="detail-plata">
          {ETICHETE_PLATA[task.plata_metoda]} ·{" "}
          {task.plata_status === "platita"
            ? `plătită${task.plata_la ? ` la ${new Date(task.plata_la).toLocaleString("ro-RO")}` : ""}`
            : task.plata_metoda === "card"
              ? "de achitat"
              : "se încasează la predare"}
        </dd>
        <dt>Factură</dt>
        <dd>
          <Link to={`/comenzi/${task.id}/factura`} className={styles.invoiceLink} data-testid="detail-factura">
            {task.factura_numar}
          </Link>
        </dd>
        <dt>Primire</dt>
        <dd>
          {ETICHETE_LIVRARE[task.livrare] || "—"}
          {task.livrare === "livrare" && task.adresa && ` · ${task.adresa}`}
        </dd>
        {task.livrare === "livrare" && (
          <>
            <dt>Livrare curier</dt>
            <dd data-testid="detail-curier">
              <CurierTracker status={task.curier_status} />
              <small data-testid="detail-curier-plata">
                {task.plata_status === "platita"
                  ? "Plată: plătită de client"
                  : task.plata_metoda === "cash"
                    ? "Plată: numerar, se încasează de curier la livrare"
                    : "Plată: cardul nu este încă plătit"}
              </small>
              <small>E-mail la livrare: {task.notificare_email ? "da (simulat)" : "nu"}</small>
            </dd>
          </>
        )}
        <dt>Etapa de lucru</dt>
        <dd>{task.gata ? "Livrată" : ETAPE[task.etapa]}</dd>
        <dt>Înregistrată la</dt>
        <dd>{new Date(task.created_at).toLocaleString("ro-RO")}</dd>
        {esteAdmin && task.cont_nume && (
          <>
            <dt>Cont client</dt>
            <dd>{task.cont_nume}</dd>
          </>
        )}
        <dt>ID comandă</dt>
        <dd>{task.id}</dd>
      </dl>

      {eroareActiune && (
        <p className="error" data-testid="error">
          {eroareActiune}
        </p>
      )}
      <div className={styles.actions}>
        {task.plata_status !== "platita" && task.plata_metoda === "card" && (
          <button type="button" className={styles.editBtn} onClick={() => setPlateste(true)} data-testid="detail-plateste">
            Plătește cu cardul
          </button>
        )}
        {task.plata_status !== "platita" && task.plata_metoda === "cash" && esteAdmin && (
          <button type="button" className={styles.editBtn} onClick={handleIncasare} data-testid="detail-incaseaza">
            Marchează încasat
          </button>
        )}
        {esteAdmin && task.livrare === "livrare" && urmatorCurier && (
          <button type="button" className={styles.editBtn} onClick={handleCurier} disabled={task.etapa < 3} title={task.etapa < 3 ? "Comanda nu a ajuns încă la finisare" : undefined} data-testid="detail-curier-next">
            Curier: {urmatorCurier.label}
          </button>
        )}
        {!esteAdmin && task.blocata && (
          <button type="button" className={styles.editBtn} onClick={() => setCerere(true)} data-testid="detail-cere">
            Cere o modificare
          </button>
        )}
        <button type="button" className={styles.editBtn} onClick={() => setEditare(true)} data-testid="detail-edit">
          Editează
        </button>
        <button type="button" className={styles.deleteBtn} onClick={handleDelete} data-testid="detail-delete">
          Șterge
        </button>
      </div>
      {cereri.length > 0 && (
        <div className={styles.cereri} data-testid="detail-cereri">
          <h3>Cereri de modificare</h3>
          <ul>
            {cereri.map((c) => (
              <li key={c.id}>
                <span className={`${styles.stare} ${styles[c.status]}`}>{ETICHETE_CERERE[c.status]}</span>
                {Object.keys(c.modificari)
                  .filter((k) => k !== "produsId")
                  .map((k) => `${ETICHETE_CAMP[k] ?? k}: ${arataValoare(k, c.anterior[k])} → ${arataValoare(k, c.modificari[k])}`)
                  .join(" · ")}
                {c.motiv && <em> „{c.motiv}”</em>}
                {c.raspuns && <small> Răspuns atelier: {c.raspuns}</small>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
      {cerere && !editare && <RequestDialog comanda={task} onSend={handleCerere} onClose={inchideCerere} />}
      {plateste && <PaymentDialog comanda={task} onPay={handlePlata} onClose={() => setPlateste(false)} />}
    </>
  );
}
