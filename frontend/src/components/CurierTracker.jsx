import { PASI_CURIER } from "../constants.js";
import styles from "./CurierTracker.module.css";

// Pașii livrării la domiciliu; pasul curent și cei făcuți sunt evidențiați
export default function CurierTracker({ status }) {
  const curent = PASI_CURIER.findIndex((p) => p.value === status);
  return (
    <ol className={styles.pasi} data-testid="curier-pasi" aria-label="Livrare cu curierul">
      {PASI_CURIER.map((p, i) => (
        <li key={p.value} className={i < curent ? styles.facut : i === curent ? styles.curent : undefined} aria-current={i === curent ? "step" : undefined}>
          <span className={styles.punct} />
          {p.label}
        </li>
      ))}
    </ol>
  );
}
