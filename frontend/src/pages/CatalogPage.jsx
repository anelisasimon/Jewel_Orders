import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import ProductImage from "../components/ProductImage.jsx";
import { CATALOG } from "../catalog.js";
import { ETICHETE_TIP, TIPURI } from "../constants.js";
import { ETICHETE_MATERIAL, lei } from "../utils.js";
import styles from "./CatalogPage.module.css";

// Pagină publică: oricine poate vedea catalogul; comanda se face după autentificare.
export default function CatalogPage() {
  const [tip, setTip] = useState("toate");
  const [vazut, setVazut] = useState(null); // piesa deschisă în previzualizarea rapidă
  const dlg = useRef(null);
  useEffect(() => {
    if (vazut && dlg.current && !dlg.current.open) dlg.current.showModal();
  }, [vazut]);
  const produse = CATALOG.filter((p) => tip === "toate" || p.tip === tip);

  return (
    <section className="panel">
      <h2>Catalog</h2>
      <p className={styles.intro}>
        Piese pregătite de atelier. Alege una și o comanzi cu un click, sau cere o piesă personalizată din pagina de comenzi.
      </p>

      <div className={styles.filters} role="group" aria-label="Filtrare după tip">
        {[{ value: "toate", label: "Toate" }, ...TIPURI].map((t) => (
          <button key={t.value} type="button" className={tip === t.value ? `${styles.filterBtn} ${styles.active}` : styles.filterBtn} onClick={() => setTip(t.value)}>
            {t.label}
          </button>
        ))}
      </div>

      <ul className={styles.grid}>
        {produse.map((p, i) => (
          <li key={p.id} className={`${styles.card} reveal`} style={{ "--i": i }}>
            <div className={styles.image}>
              <ProductImage produsId={p.id} alt={p.nume} />
              <button type="button" className={styles.eye} onClick={() => setVazut(p)} aria-label={`Previzualizare rapidă: ${p.nume}`} title="Previzualizare rapidă">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>
            <h3>{p.nume}</h3>
            <p className={styles.desc}>{p.descriere}</p>
            <div className={styles.meta}>
              <span className={`badge badge-${p.metal}`}>{ETICHETE_MATERIAL[p.metal]}</span>
              <span className={styles.tip}>{ETICHETE_TIP[p.tip]}</span>
            </div>
            <p className={styles.price}>{lei(p.pret)}</p>
            <Link to={`/?produs=${p.id}`} className={styles.order}>
              Comandă această piesă
            </Link>
          </li>
        ))}
      </ul>

      {vazut && (
        <dialog ref={dlg} className={styles.preview} onClose={() => setVazut(null)} onClick={(e) => e.target === dlg.current && dlg.current.close()}>
          <div className={styles.previewImg}>
            <ProductImage produsId={vazut.id} alt={vazut.nume} />
          </div>
          <div className={styles.previewInfo}>
            <h3>{vazut.nume}</h3>
            <div className={styles.meta}>
              <span className={`badge badge-${vazut.metal}`}>{ETICHETE_MATERIAL[vazut.metal]}</span>
              <span className={styles.tip}>{ETICHETE_TIP[vazut.tip]}</span>
            </div>
            <p className={styles.desc}>{vazut.descriere}</p>
            <p className={styles.price}>{lei(vazut.pret)}</p>
            <Link to={`/?produs=${vazut.id}`} className={styles.order}>
              Comandă această piesă
            </Link>
            <button type="button" className={styles.close} onClick={() => dlg.current.close()}>
              Închide
            </button>
          </div>
        </dialog>
      )}
    </section>
  );
}
