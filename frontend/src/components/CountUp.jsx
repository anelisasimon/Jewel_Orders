import { useEffect, useState } from "react";

// Numără de la 0 la valoare, o singură dată, când apare pe ecran. Respectă „animații reduse”.
export default function CountUp({ value, format = (v) => String(v), durata = 1100 }) {
  const fara = !value || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [v, setV] = useState(0);
  useEffect(() => {
    if (fara) return undefined;
    let cadru;
    const t0 = performance.now();
    const pas = (t) => {
      const p = Math.min(1, (t - t0) / durata);
      setV(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) cadru = requestAnimationFrame(pas);
    };
    cadru = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(cadru);
  }, [value, durata, fara]);
  return <>{format(fara ? value : v)}</>;
}
