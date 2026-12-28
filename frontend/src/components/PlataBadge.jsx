import styles from "./PlataBadge.module.css";

// Starea plății unei comenzi, într-o etichetă mică
export default function PlataBadge({ comanda }) {
  const platita = comanda.plata_status === "platita";
  const text = platita ? "Plătită" : comanda.plata_metoda === "card" ? "Card: de achitat" : "Numerar la predare";
  return <span className={platita ? `${styles.badge} ${styles.ok}` : comanda.plata_metoda === "card" ? `${styles.badge} ${styles.due}` : styles.badge}>{text}</span>;
}
