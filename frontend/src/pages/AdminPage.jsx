import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchComenzi, fetchCereri, rezolvaCerere } from "../api.js";
import { ETICHETE_CAMP, PASI_CURIER, arataValoare } from "../constants.js";
import { ETAPE, formateazaData, lei } from "../utils.js";
import CountUp from "../components/CountUp.jsx";
import styles from "./AdminPage.module.css";

// Panoul atelierului: o privire de ansamblu asupra tuturor comenzilor. Doar pentru administrator.
export default function AdminPage() {
  const [comenzi, setComenzi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cereri, setCereri] = useState([]);
  const [raspunsuri, setRaspunsuri] = useState({}); // răspunsul scris de administrator, pe id de cerere
  const [eroareCerere, setEroareCerere] = useState("");

  useEffect(() => {
    let ignore = false;
    Promise.all([fetchComenzi(), fetchCereri("in_asteptare")])
      .then(([date, dateCereri]) => {
        if (ignore) return;
        setComenzi(date);
        setCereri(dateCereri);
      })
      .catch((err) => !ignore && setError(`Nu am putut încărca datele: ${err.message}`))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, []);

  async function handleCerere(cerere, aproba) {
    setEroareCerere("");
    try {
      await rezolvaCerere(cerere.id, aproba, (raspunsuri[cerere.id] ?? "").trim());
      setCereri((prev) => prev.filter((c) => c.id !== cerere.id));
      // Aprobarea schimbă comanda: lista se reîncarcă
      if (aproba) setComenzi(await fetchComenzi());
    } catch (err) {
      setEroareCerere(`Nu am putut rezolva cererea: ${err.message}`);
    }
  }

  // Valori derivate din listă
  const deLivrat = comenzi.filter((c) => c.livrare === "livrare" && !c.gata);
  const active = comenzi.filter((c) => !c.gata);
  const incasat = comenzi.filter((c) => c.plata_status === "platita").reduce((s, c) => s + (c.pret || 0), 0);
  const deIncasat = comenzi.filter((c) => c.plata_status !== "platita").reduce((s, c) => s + (c.pret || 0), 0);
  const valoareInLucru = active.reduce((s, c) => s + (c.pret || 0), 0);
  const peConturi = Object.values(
    comenzi.reduce((acc, c) => {
      const cont = acc[c.user_id] || { nume: c.cont_nume, total: 0, active: 0, valoare: 0 };
      cont.total += 1;
      cont.active += c.gata ? 0 : 1;
      cont.valoare += c.pret || 0;
      acc[c.user_id] = cont;
      return acc;
    }, {})
  ).sort((a, b) => b.total - a.total);
  const decat = [...active].sort((a, b) => (a.termen || "9999").localeCompare(b.termen || "9999"));

  return (
    <section className="panel">
      <h2>Administrare</h2>
      {loading && <p className="info">Se încarcă datele...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && (
        <>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.num}><CountUp value={comenzi.length} /></span>
              <span className={styles.label}>Comenzi în total</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.num}><CountUp value={active.length} /></span>
              <span className={styles.label}>În lucru</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.num}><CountUp value={comenzi.length - active.length} /></span>
              <span className={styles.label}>Livrate</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.num}><CountUp value={valoareInLucru} format={lei} /></span>
              <span className={styles.label}>Valoare în lucru</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.num}><CountUp value={incasat} format={lei} /></span>
              <span className={styles.label}>Încasat</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.num}><CountUp value={deIncasat} format={lei} /></span>
              <span className={styles.label}>De încasat</span>
            </div>
          </div>

          <h3 className={styles.sub}>Cereri de modificare ({cereri.length})</h3>
          {eroareCerere && <p className="error" data-testid="cereri-error">{eroareCerere}</p>}
          {cereri.length === 0 ? (
            <p className="info" data-testid="cereri-gol">Nu există cereri în așteptare.</p>
          ) : (
            <ul className={styles.cereri} data-testid="cereri-lista">
              {cereri.map((c) => (
                <li key={c.id} data-testid="cerere">
                  <div>
                    <Link to={`/comenzi/${c.comanda_id}`} className={styles.link}>{c.comanda_titlu}</Link>
                    <span className={styles.muted}> · {c.cont_nume}</span>
                  </div>
                  <p className={styles.diff}>
                    {Object.keys(c.modificari)
                      .filter((k) => k !== "produsId")
                      .map((k) => `${ETICHETE_CAMP[k] ?? k}: ${arataValoare(k, c.anterior[k])} → ${arataValoare(k, c.modificari[k])}`)
                      .join(" · ")}
                  </p>
                  {c.motiv && <p className={styles.muted}>Motiv: {c.motiv}</p>}
                  <div className={styles.rasp}>
                    <input
                      type="text"
                      maxLength={300}
                      placeholder="Răspuns pentru client (opțional)"
                      aria-label="Răspuns pentru client"
                      value={raspunsuri[c.id] ?? ""}
                      onChange={(e) => setRaspunsuri({ ...raspunsuri, [c.id]: e.target.value })}
                    />
                    <button type="button" onClick={() => handleCerere(c, true)} data-testid="cerere-aproba">Aprobă</button>
                    <button type="button" className={styles.respinge} onClick={() => handleCerere(c, false)} data-testid="cerere-respinge">Respinge</button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <h3 className={styles.sub}>Livrări la domiciliu ({deLivrat.length})</h3>
          {deLivrat.length === 0 ? (
            <p className="info">Nu există livrări în curs.</p>
          ) : (
            <table className={styles.table} data-testid="livrari">
              <thead>
                <tr>
                  <th>Comandă</th>
                  <th>Cont</th>
                  <th>Adresă</th>
                  <th>Curier</th>
                  <th>Plată</th>
                </tr>
              </thead>
              <tbody>
                {deLivrat.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/comenzi/${c.id}`} className={styles.link}>{c.titlu}</Link>
                    </td>
                    <td>{c.cont_nume}</td>
                    <td>{c.adresa}</td>
                    <td>{c.etapa < 3 ? `În lucru (${ETAPE[c.etapa]})` : PASI_CURIER.find((p) => p.value === c.curier_status)?.label}</td>
                    <td>{c.plata_status === "platita" ? "Plătită" : c.plata_metoda === "card" ? "Card: de achitat" : "Numerar la livrare"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h3 className={styles.sub}>Comenzi pe conturi</h3>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Cont</th>
                <th>Comenzi</th>
                <th>În lucru</th>
                <th>Valoare totală</th>
              </tr>
            </thead>
            <tbody>
              {peConturi.map((c) => (
                <tr key={c.nume}>
                  <td>{c.nume}</td>
                  <td>{c.total}</td>
                  <td>{c.active}</td>
                  <td>{lei(c.valoare)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 className={styles.sub}>De lucrat, după termen</h3>
          {decat.length === 0 ? (
            <p className="info">Nu există comenzi în lucru.</p>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Comandă</th>
                  <th>Cont</th>
                  <th>Etapa</th>
                  <th>Termen</th>
                </tr>
              </thead>
              <tbody>
                {decat.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/comenzi/${c.id}`} className={styles.link}>
                        {c.titlu}
                      </Link>
                    </td>
                    <td>{c.cont_nume}</td>
                    <td>{ETAPE[c.etapa]}</td>
                    <td>{c.termen ? formateazaData(c.termen) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}
