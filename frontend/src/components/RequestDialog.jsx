import { useEffect, useRef, useState } from "react";
import { LIMITA_CASH, ETICHETE_LIVRARE, METALE, TIPURI } from "../constants.js";
import { lei, pretPentru } from "../utils.js";
import styles from "./RequestDialog.module.css";

// Cererea de modificare: clientul alege ce vrea schimbat la câmpurile blocate, iar administratorul decide.
export default function RequestDialog({ comanda, onSend, onClose }) {
  const ref = useRef(null);
  const [v, setV] = useState({
    tip: comanda.tip,
    prioritate: comanda.prioritate,
    cantitate: comanda.cantitate ?? 1,
    livrare: comanda.livrare,
    motiv: "",
  });
  const [eroare, setEroare] = useState("");
  const [trimite, setTrimite] = useState(false);
  const platita = comanda.plata_status === "platita";

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  const set = (camp) => (e) => setV({ ...v, [camp]: e.target.value });
  const cantitate = Math.max(1, Math.min(100, Math.floor(Number(v.cantitate)) || 1));
  const piesaSchimbata = v.tip !== comanda.tip || v.prioritate !== comanda.prioritate;
  const pretUnitar = piesaSchimbata ? pretPentru(v.tip, v.prioritate) : Number(comanda.pret) / (comanda.cantitate || 1);
  const pretNou = Math.round(pretUnitar * cantitate * 100) / 100;

  // Doar ce diferă de comanda curentă intră în cerere
  function modificari() {
    const m = {};
    if (piesaSchimbata) {
      m.tip = v.tip;
      m.prioritate = v.prioritate;
      if (comanda.produsId) m.produsId = null; // piesa nu mai este cea din catalog
    }
    if (cantitate !== (comanda.cantitate ?? 1)) m.cantitate = cantitate;
    if (v.livrare !== comanda.livrare) m.livrare = v.livrare;
    if ((m.tip || m.cantitate) && pretNou !== Number(comanda.pret)) m.pret = pretNou;
    return m;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const m = modificari();
    if (Object.keys(m).length === 0) {
      setEroare("Nu ai schimbat nimic. Alege ce vrei să modifici.");
      return;
    }
    if (comanda.plata_metoda === "cash" && (m.pret ?? comanda.pret) > LIMITA_CASH) {
      setEroare(`Plata în numerar nu poate depăși ${LIMITA_CASH.toLocaleString("ro-RO")} lei.`);
      return;
    }
    setEroare("");
    setTrimite(true);
    try {
      await onSend(m, v.motiv.trim());
      ref.current?.close();
    } catch (err) {
      setEroare(err.message);
    } finally {
      setTrimite(false);
    }
  }

  return (
    <dialog ref={ref} className={styles.dialog} onClose={onClose} data-testid="cerere-dialog" onClick={(e) => e.target === ref.current && ref.current.close()}>
      <form className="panel" onSubmit={handleSubmit} noValidate>
        <h2>Cere o modificare</h2>
        <p className={styles.note}>
          Atelierul primește cererea și o aprobă sau o respinge. Comanda se schimbă doar dacă este aprobată.
          {platita && " Comanda este plătită, deci piesa, cantitatea și prețul nu se mai pot cere."}
        </p>
        <div className={styles.grid}>
          <label>
            Tip piesă
            <select value={v.tip} onChange={set("tip")} disabled={platita} data-testid="cerere-tip">
              {TIPURI.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </label>
          <label>
            Metal prețios
            <select value={v.prioritate} onChange={set("prioritate")} disabled={platita} data-testid="cerere-metal">
              {METALE.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </label>
          <label>
            Cantitate
            <input type="number" min={1} max={100} value={v.cantitate} onChange={set("cantitate")} disabled={platita} data-testid="cerere-cantitate" />
          </label>
          <label>
            Primire
            <select value={v.livrare} onChange={set("livrare")} data-testid="cerere-livrare">
              {Object.entries(ETICHETE_LIVRARE).map(([k, nume]) => (
                <option key={k} value={k}>{nume}</option>
              ))}
            </select>
          </label>
        </div>
        {!platita && (
          <p className={styles.price}>
            Preț estimat după modificare: <strong>{lei(pretNou)}</strong>
            {pretNou !== Number(comanda.pret) && <span> (acum {lei(comanda.pret)})</span>}
          </p>
        )}
        <label className={styles.motiv}>
          Motiv (opțional)
          <textarea rows={2} maxLength={300} value={v.motiv} onChange={set("motiv")} placeholder="De ce ai nevoie de schimbare?" data-testid="cerere-motiv" />
        </label>
        {eroare && <p className="error" data-testid="cerere-error">{eroare}</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.ghost} onClick={() => ref.current.close()} disabled={trimite}>Anulează</button>
          <button type="submit" disabled={trimite} data-testid="cerere-submit">{trimite ? "Se trimite..." : "Trimite cererea"}</button>
        </div>
      </form>
    </dialog>
  );
}
