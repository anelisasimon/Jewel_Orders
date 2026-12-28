import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchFactura } from "../api.js";
import { ETICHETE_PLATA } from "../constants.js";
import { lei } from "../utils.js";
import styles from "./FacturaPage.module.css";

const bani = (n) => `${Number(n).toLocaleString("ro-RO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} lei`;

// Factura unei comenzi, calculată de server. Butonul „Tipărește” permite și salvarea ca PDF din browser.
export default function FacturaPage() {
  const { id } = useParams();
  const [f, setF] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    fetchFactura(id)
      .then((date) => !ignore && setF(date))
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, [id]);

  if (error) {
    return (
      <section className="panel">
        <p className="error" data-testid="error">
          Factura nu a putut fi încărcată: {error}
        </p>
        <Link to="/" className={styles.back}>
          Înapoi la listă
        </Link>
      </section>
    );
  }
  if (!f) return <p className="info">Se încarcă factura...</p>;

  const platita = f.plata.status === "platita";

  return (
    <section className={`panel ${styles.wrap}`} data-testid="factura">
      <div className={styles.noPrint}>
        <Link to={`/comenzi/${f.comanda_id}`} className={styles.back}>
          ← Înapoi la comandă
        </Link>
      </div>

      <article className={styles.invoice}>
        <header className={styles.top}>
          <div>
            <p className={styles.brand}>JewelOrders</p>
            <h2 className={styles.title}>Factură</h2>
          </div>
          <dl className={styles.nr}>
            <dt>Număr</dt>
            <dd data-testid="factura-numar">{f.numar}</dd>
            <dt>Data emiterii</dt>
            <dd>{new Date(f.emisa_la).toLocaleDateString("ro-RO")}</dd>
          </dl>
        </header>

        <div className={styles.parties}>
          <div>
            <h3>Furnizor</h3>
            <p>
              <strong>{f.vanzator.nume}</strong>
              <br />
              CUI {f.vanzator.cui} · {f.vanzator.reg}
              <br />
              {f.vanzator.adresa}
              <br />
              {f.vanzator.contact}
            </p>
          </div>
          <div>
            <h3>Client</h3>
            <p>
              <strong>{f.cumparator.nume}</strong>
              <br />
              {f.cumparator.adresa}
              {f.cumparator.cont && (
                <>
                  <br />
                  Cont: {f.cumparator.cont}
                </>
              )}
            </p>
          </div>
        </div>

        <table className={styles.table}>
          <thead>
            <tr>
              <th>Descriere</th>
              <th>Cant.</th>
              <th>Fără TVA</th>
              <th>TVA {Math.round(f.cota_tva * 100)}%</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {f.linii.map((l) => (
              <tr key={l.descriere}>
                <td>{l.descriere}</td>
                <td>{l.cantitate}</td>
                <td>{bani(l.fara_tva)}</td>
                <td>{bani(l.tva)}</td>
                <td>{bani(l.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className={styles.totals}>
          <dt>Total fără TVA</dt>
          <dd>{bani(f.total_fara_tva)}</dd>
          <dt>TVA {Math.round(f.cota_tva * 100)}%</dt>
          <dd>{bani(f.total_tva)}</dd>
          <dt className={styles.grand}>De plată</dt>
          <dd className={styles.grand} data-testid="factura-total">
            {lei(f.total)}
          </dd>
        </dl>

        <p className={platita ? `${styles.pay} ${styles.paid}` : styles.pay} data-testid="factura-plata">
          Modalitate de plată: {ETICHETE_PLATA[f.plata.metoda]} ·{" "}
          {platita
            ? `ACHITATĂ${f.plata.la ? ` la ${new Date(f.plata.la).toLocaleDateString("ro-RO")}` : ""}`
            : f.plata.metoda === "card"
              ? "NEACHITATĂ (de plătit cu cardul)"
              : "se încasează la predare"}
        </p>
        <p className={styles.note}>Document generat în scop demonstrativ (proiect Tehnologii Web). Prețurile includ TVA.</p>
      </article>

      <div className={styles.noPrint}>
        <button type="button" className={styles.printBtn} onClick={() => window.print()} data-testid="factura-print">
          Tipărește / salvează PDF
        </button>
      </div>
    </section>
  );
}
