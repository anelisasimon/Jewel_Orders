// Factura unei comenzi, calculată din datele comenzii (nu se păstrează într-un tabel separat).
// Date demonstrative: firma și CUI-ul sunt de exemplu.
export const COTA_TVA = 0.21; // prețurile din catalog includ TVA

export const VANZATOR = {
  nume: "JewelOrders Atelier SRL",
  cui: "RO00000000",
  reg: "J40/0000/2026",
  adresa: "Strada Exemplu nr. 12, București",
  contact: "contact@jewelorders.ro",
};

export const numarFactura = (id, creataLa) => `JWO-${new Date(creataLa).getFullYear()}-${String(id).padStart(6, "0")}`;

const rotunjeste = (n) => Math.round(n * 100) / 100;

export function construiesteFactura(c) {
  const emisa = new Date(c.created_at);
  const total = rotunjeste(Number(c.pret));
  const faraTva = rotunjeste(total / (1 + COTA_TVA));
  const tva = rotunjeste(total - faraTva);
  return {
    numar: numarFactura(c.id, c.created_at),
    emisa_la: emisa.toISOString(),
    comanda_id: c.id,
    vanzator: VANZATOR,
    cumparator: {
      nume: c.client,
      adresa: c.livrare === "livrare" ? c.adresa : "Ridicare din magazin",
      cont: c.cont_email,
    },
    linii: [{ descriere: c.titlu, cantitate: c.cantitate, fara_tva: faraTva, tva, total }], // sume pe linie, pentru toată cantitatea

    cota_tva: COTA_TVA,
    total_fara_tva: faraTva,
    total_tva: tva,
    total,
    plata: { metoda: c.plata_metoda, status: c.plata_status, la: c.plata_la },
  };
}
