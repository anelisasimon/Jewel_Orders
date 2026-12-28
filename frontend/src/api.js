// Toate cererile HTTP stau aici; componentele nu apelează fetch direct.
// Resursa temei proprii: "comenzi"
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

const TOKEN_KEY = "jewelorders_token";

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.removeItem(TOKEN_KEY);
}

// AuthProvider înregistrează aici o funcție de ieșire din cont, pentru 401
let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// Funcție comună: trimite JSON, adaugă token-ul și aruncă eroare dacă răspunsul nu este 2xx
async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    // API-ul propriu răspunde cu { error: "..." }
    const body = await res.json().catch(() => ({}));
    // Token expirat sau invalid pe o rută protejată: ieșire din cont
    if (res.status === 401 && token && !path.startsWith("/auth/")) {
      onUnauthorized();
    }
    throw new Error(body.error || `Eroare server: ${res.status}`);
  }
  // 204 No Content nu are corp
  return res.status === 204 ? null : res.json();
}

// Autentificare
export function login(email, parola) {
  return request("/auth/login", { method: "POST", body: JSON.stringify({ email, parola }) });
}

export function register(nume, email, parola) {
  return request("/auth/register", { method: "POST", body: JSON.stringify({ nume, email, parola }) });
}

export function fetchMe() {
  return request("/auth/me");
}

// Comenzi: fetchComenzi, fetchComanda, createComanda, updateComanda, deleteComanda și fetchCategorii
// rămân exact ca în Etapa 10; request() trimite singur token-ul.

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

// Plata unei comenzi (simulată; nu se trimit date de card) și factura ei
export function platesteComanda(id) {
  return request(`/comenzi/${id}/plata`, { method: "POST" });
}

export function fetchFactura(id) {
  return request(`/comenzi/${id}/factura`);
}

// Faza 3: cereri de modificare, livrare cu curier, notificări
export function fetchCereriComanda(id) {
  return request(`/comenzi/${id}/cereri`);
}

export function trimiteCerere(id, modificari, motiv) {
  return request(`/comenzi/${id}/cereri`, { method: "POST", body: JSON.stringify({ modificari, motiv }) });
}

export function fetchCereri(status) {
  return request(`/cereri${status ? `?status=${status}` : ""}`);
}

export function rezolvaCerere(id, aproba, raspuns) {
  return request(`/cereri/${id}/${aproba ? "aproba" : "respinge"}`, { method: "POST", body: JSON.stringify({ raspuns }) });
}

export function seteazaCurier(id, status) {
  return request(`/comenzi/${id}/curier`, { method: "POST", body: JSON.stringify({ status }) });
}

export function fetchNotificari() {
  return request("/notificari");
}

export function fetchRezumat() {
  return request("/notificari/rezumat");
}

export function marcheazaCitite() {
  return request("/notificari/citite", { method: "POST" });
}
