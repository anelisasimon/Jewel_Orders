// Toate cererile HTTP stau aici; componentele nu apelează fetch direct.
// Resursa temei proprii: "comenzi"
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

// Funcție comună: trimite JSON și aruncă eroare dacă răspunsul nu este 2xx
async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  if (!res.ok) {
    // API-ul propriu răspunde cu { error: "..." }
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Eroare server: ${res.status}`);
  }
  // 204 No Content nu are corp
  return res.status === 204 ? null : res.json();
}

export function fetchComenzi() {
  return request("/comenzi");
}

export function createComanda(comanda) {
  return request("/comenzi", { method: "POST", body: JSON.stringify(comanda) });
}

export function updateComanda(id, changes) {
  return request(`/comenzi/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function deleteComanda(id) {
  return request(`/comenzi/${id}`, { method: "DELETE" });
}

export function fetchComanda(id) {
  return request(`/comenzi/${id}`);
}

// Lista comună de categorii (Etapa 10), folosită de select-ul din formular
export function fetchCategorii() {
  return request("/categorii");
}
