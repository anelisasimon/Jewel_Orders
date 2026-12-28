import JewelCard from "./JewelCard.jsx";
import styles from "./JewelList.module.css";

// Primește lista și funcțiile și le transmite fiecărui card.
export default function JewelList({ taskuri, arataCont, onToggle, onAdvance, onEdit, onDelete, mesajGol }) {
  if (taskuri.length === 0) {
    return (
      <div className={styles.empty} data-testid="empty">
        <div className={styles.ill} aria-hidden="true">
          <svg viewBox="0 0 64 64" width="46" height="46" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
            <path d="M20 10h24l14 16-26 30L6 26z" />
            <path d="M6 26h52M20 10l12 16 12-16M32 56 20 26M32 56l12-30" />
          </svg>
          <i className={styles.s1} />
          <i className={styles.s2} />
        </div>
        <p>{mesajGol || "Nu există nicio comandă înregistrată."}</p>
      </div>
    );
  }

  return (
    <ul className={styles.list}>
      {taskuri.map((task) => (
        <JewelCard key={task.id} task={task} arataCont={arataCont} onToggle={onToggle} onAdvance={onAdvance} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </ul>
  );
}
