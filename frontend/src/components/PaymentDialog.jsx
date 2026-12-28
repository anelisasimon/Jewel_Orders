import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { lei } from "../utils.js";
import styles from "./PaymentDialog.module.css";

// Plată cu cardul SIMULATĂ. Datele introduse rămân în această fereastră: nu se trimit nicăieri și nu se păstrează.
// Doar la final se anunță serverul că plata a reușit (onPay), fără nicio dată de card.
// Cardurile de test: 4242 4242 4242 4242 (acceptat) și 4000 0000 0000 0002 (refuzat).

const doarCifre = (t) => t.replace(/\D/g, "");

// Algoritmul Luhn: verifică dacă numărul de card are o formă validă
function luhn(numar) {
  let suma = 0;
  [...numar].reverse().forEach((c, i) => {
    let d = Number(c);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    suma += d;
  });
  return suma % 10 === 0;
}

function expirat(exp) {
  const [ll, aa] = exp.split("/").map(Number);
  if (!ll || ll < 1 || ll > 12 || exp.length !== 5) return true;
  const acum = new Date();
  // un card este valabil până la sfârșitul lunii de expirare
  return new Date(2000 + aa, ll, 0, 23, 59, 59) < acum;
}

export default function PaymentDialog({ comanda, onPay, onClose }) {
  const ref = useRef(null);
  const [titular, setTitular] = useState("");
  const [numar, setNumar] = useState("");
  const [exp, setExp] = useState("");
  const [cvc, setCvc] = useState("");
  const [stare, setStare] = useState("formular"); // formular | procesare | reusit
  const [eroare, setEroare] = useState("");

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  const setNumarFormatat = (e) => setNumar(doarCifre(e.target.value).slice(0, 16).replace(/(.{4})/g, "$1 ").trim());
  const setExpFormatat = (e) => {
    const c = doarCifre(e.target.value).slice(0, 4);
    setExp(c.length > 2 ? `${c.slice(0, 2)}/${c.slice(2)}` : c);
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const cifre = doarCifre(numar);
    if (titular.trim().length < 3) return setEroare("Scrie numele de pe card.");
    if (cifre.length !== 16 || !luhn(cifre)) return setEroare("Numărul cardului nu este valid.");
    if (expirat(exp)) return setEroare("Data de expirare nu este validă sau cardul a expirat (format LL/AA).");
    if (!/^\d{3}$/.test(cvc)) return setEroare("CVC trebuie să aibă 3 cifre.");

    setEroare("");
    setStare("procesare");
    await new Promise((r) => setTimeout(r, 1200)); // se simulează răspunsul băncii
    if (cifre === "4000000000000002") {
      setStare("formular");
      return setEroare("Plata a fost refuzată de bancă. Încearcă alt card.");
    }
    try {
      await onPay(); // doar anunță serverul că plata a reușit
      setStare("reusit");
    } catch (err) {
      setStare("formular");
      setEroare(`Plata nu a putut fi înregistrată: ${err.message}`);
    }
  }

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      onClose={onClose}
      onCancel={(e) => stare === "procesare" && e.preventDefault()}
      onClick={(e) => e.target === ref.current && stare !== "procesare" && ref.current.close()}
      data-testid="pay-dialog"
    >
      <div className="panel">
        {stare === "reusit" ? (
          <div className={styles.success}>
            <div className={styles.confetti} aria-hidden="true">
              {[...Array(8)].map((_, i) => (
                <i key={i} style={{ "--k": i }} />
              ))}
            </div>
            <div className={styles.check} aria-hidden="true">
              <svg viewBox="0 0 40 40"><path d="M8 21 l8 8 l16 -18" /></svg>
            </div>
            <h2>Plata a fost acceptată</h2>
            <p>
              Ai plătit {lei(comanda.pret)} pentru „{comanda.titlu}”. Factura {comanda.factura_numar} este disponibilă.
            </p>
            <div className={styles.actions}>
              <Link to={`/comenzi/${comanda.id}/factura`} className={styles.primary} onClick={() => ref.current.close()}>
                Vezi factura
              </Link>
              <button type="button" className={styles.secondary} onClick={() => ref.current.close()}>
                Închide
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2>Plată cu cardul</h2>
            {comanda.draft && <p className={styles.sim}>Comanda se trimite atelierului doar după ce plata este acceptată.</p>}
            <p className={styles.sim}>
              Plată <strong>simulată</strong>: nu introduce date reale de card. Datele nu pleacă din browser. Card de test:
              4242 4242 4242 4242, orice dată viitoare, orice CVC. Pentru o plată refuzată: 4000 0000 0000 0002.
            </p>
            <p className={styles.sum}>
              <span>{comanda.titlu}</span>
              <strong>{lei(comanda.pret)}</strong>
            </p>
            <form onSubmit={handleSubmit} noValidate className={styles.form} autoComplete="off">
              <label className={styles.full}>
                Nume pe card
                <input type="text" value={titular} onChange={(e) => setTitular(e.target.value)} autoComplete="off" disabled={stare === "procesare"} data-testid="pay-name" />
              </label>
              <label className={styles.full}>
                Număr card
                <input type="text" inputMode="numeric" placeholder="0000 0000 0000 0000" value={numar} onChange={setNumarFormatat} autoComplete="off" disabled={stare === "procesare"} data-testid="pay-number" />
              </label>
              <label>
                Expirare
                <input type="text" inputMode="numeric" placeholder="LL/AA" value={exp} onChange={setExpFormatat} autoComplete="off" disabled={stare === "procesare"} data-testid="pay-expiry" />
              </label>
              <label>
                CVC
                <input type="password" inputMode="numeric" maxLength={3} placeholder="•••" value={cvc} onChange={(e) => setCvc(doarCifre(e.target.value))} autoComplete="off" disabled={stare === "procesare"} data-testid="pay-cvc" />
              </label>
              {eroare && (
                <p className={`error ${styles.full}`} role="alert" data-testid="pay-error">
                  {eroare}
                </p>
              )}
              <div className={`${styles.actions} ${styles.full}`}>
                <button type="submit" className={styles.primary} disabled={stare === "procesare"} data-testid="pay-submit">
                  {stare === "procesare" ? "Se procesează plata…" : `Plătește ${lei(comanda.pret)}`}
                </button>
                <button type="button" className={styles.secondary} disabled={stare === "procesare"} onClick={() => ref.current.close()}>
                  {comanda.draft ? "Renunț, nu trimit comanda" : "Plătesc mai târziu"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </dialog>
  );
}
