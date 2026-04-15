const BASE_URL = "http://localhost:3000/api";

async function chiamataApi(percorso, opzioni = {}) {
    const risposta = await fetch(`${BASE_URL}${percorso}`, {
        headers: { "Content-Type": "application/json" },
        ...opzioni,
    });
    const dati = await risposta.json();
    if (!risposta.ok) throw new Error(dati.errore || "Errore sconosciuto");
    return dati;
}

// Utenti
export async function ottieniUtenti() { return chiamataApi("/utenti"); }
export async function creaUtente(dati) { return chiamataApi("/utenti", { method: "POST", body: JSON.stringify(dati) }); }
export async function aggiornaUtente(id, dati) { return chiamataApi(`/utenti/${id}`, { method: "PUT", body: JSON.stringify(dati) }); }
export async function eliminaUtente(id) { return chiamataApi(`/utenti/${id}`, { method: "DELETE" }); }

// Post
export async function ottieniPost(userId, pagina = 1, limite = 3) {
    const params = new URLSearchParams({pagina, limite});
    if (userId) params.set("userId", userId);
    return chiamataApi(`/post?${params.toString()}`); 
}
export async function creaPost(dati) { return chiamataApi("/post", { method: "POST", body: JSON.stringify(dati) }); }
export async function eliminaPost(id) { return chiamataApi(`/post/${id}`, { method: "DELETE" }); }

// Commenti
export async function ottieniCommenti(postId) {
    const query = postId ? `?postId=${postId}` : "";
    return chiamataApi(`/commenti${query}`);
}
export async function creaCommento(dati) { return chiamataApi("/commenti", { method: "POST", body: JSON.stringify(dati) }); }
export async function eliminaCommento(id) { return chiamataApi(`/commenti/${id}`, { method: "DELETE" }); }