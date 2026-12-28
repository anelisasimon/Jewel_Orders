import styles from "./Bokeh.module.css";

// Lumini estompate care plutesc foarte încet în fundal, ca luminile unei vitrine. Pur decorativ.
export default function Bokeh() {
  return (
    <div className={styles.bokeh} aria-hidden="true">
      <span className={`${styles.c} ${styles.c1}`} />
      <span className={`${styles.c} ${styles.c2}`} />
      <span className={`${styles.c} ${styles.c3}`} />
      <span className={`${styles.c} ${styles.c4}`} />
      <span className={`${styles.c} ${styles.c5}`} />
    </div>
  );
}
