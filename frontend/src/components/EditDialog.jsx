import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import OrderForm from "./OrderForm.jsx";
import styles from "./EditDialog.module.css";

// Dialogul de editare: <dialog> nativ, deschis cu showModal()
export default function EditDialog({ comanda, categorii, onSave, onClose }) {
  const ref = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog ref={ref} className={styles.dialog} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="panel">
        <h2>Editează comanda</h2>
        {/* testIds={false}: pe pagina listei, atributele data-testid sunt ale formularului de adăugare */}
        <OrderForm
          initial={comanda}
          categorii={categorii}
          cuEtapa
          testIds={false}
          textButon="Salvează modificările"
          onSubmit={(date) => onSave(comanda.id, date)}
          onCancel={() => ref.current.close()}
          onCerere={() => navigate(`/comenzi/${comanda.id}?cerere=1`)}
        />
      </div>
    </dialog>
  );
}
