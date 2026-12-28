import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { fetchNotificari, marcheazaCitite } from "../api.js";
import styles from "./NotificariPage.module.css";

// Mesajele contului: e-mailurile sunt SIMULATE (nu se trimite nimic în afara aplicației)
export default function NotificariPage() {
  const { reimprospateazaRezumat } = useOutletContext();
  const [lista, setLista] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    fetchNotificari()
      .then((date) => !ignore && setLista(date))
      .catch((err) => !ignore && setError(`Nu am putut încărca mesajele: ${err.message}`))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, []);

  async function handleCitite() {
    await marcheazaCitite();
    setLista((prev) => prev.map((n) => ({ ...n, citita: true })));
    reimprospateazaRezumat();
  }

  const necitite = lista.filter((n) => !n.citita).length;

  return (
    <section className="panel">
      <h2>Mesaje</h2>
      <p className={styles.note}>E-mailurile de mai jos sunt simulate: apar doar aici și în consola serverului, nu pleacă pe internet.</p>
      {loading && <p className="info">Se încarcă...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && lista.length === 0 && <p className="info" data-testid="notificari-gol">Nu ai mesaje.</p>}
      {necitite > 0 && (
        <button type="button" className={styles.citite} onClick={handleCitite} data-testid="notificari-citite">
          Marchează toate ca citite ({necitite})
        </button>
      )}
      <ul className={styles.lista} data-testid="notificari">
        {lista.map((n) => (
          <li key={n.id} className={n.citita ? styles.item : `${styles.item} ${styles.noua}`} data-testid="notificare">
            <div className={styles.cap}>
              <span className={n.tip === "email" ? `${styles.tip} ${styles.email}` : styles.tip}>{n.tip === "email" ? "E-mail simulat" : "Info"}</span>
              <time>{new Date(n.created_at).toLocaleString("ro-RO")}</time>
            </div>
            <strong>{n.subiect}</strong>
            {n.catre && <small>Către: {n.catre}</small>}
            <p>{n.mesaj}</p>
            {n.comanda_id && (
              <Link to={`/comenzi/${n.comanda_id}`} className={styles.link}>
                Vezi comanda
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
