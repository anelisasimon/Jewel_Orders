import { Fragment } from "react";
import { ETAPE } from "../utils.js";
import styles from "./StageTracker.module.css";

// Etapele comenzii ca un fir de perle: perlele făcute devin aurii, cea curentă pulsează ușor
export default function StageTracker({ etapa, gata }) {
  const toate = gata || etapa === ETAPE.length - 1;
  return (
    <div
      className={gata ? `${styles.stages} ${styles.delivered}` : styles.stages}
      role="img"
      aria-label={`Etapa ${etapa + 1} din ${ETAPE.length}: ${ETAPE[etapa]}`}
    >
      {ETAPE.map((nume, i) => {
        const facut = i < etapa || toate;
        const curent = !facut && i === etapa;
        return (
          <Fragment key={nume}>
            {i > 0 && <span className={i <= etapa || toate ? `${styles.fir} ${styles.firFacut}` : styles.fir} />}
            <span title={nume} className={facut ? `${styles.stage} ${styles.done}` : curent ? `${styles.stage} ${styles.current}` : styles.stage} />
          </Fragment>
        );
      })}
    </div>
  );
}
