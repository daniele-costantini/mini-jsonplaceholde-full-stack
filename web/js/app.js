// js/app.js — Modulo principale
import * as api from "./api.js";
import * as ui from "./ui.js";

// ============================================================
// Stato dell'Applicazione
// ============================================================
let utenteSelezionato = null;   // Per drill-down Post
let postSelezionato = null;     // Per drill-down Commenti
let utenteInModifica = null;    // Per logica Modifica (PUT)

// ============================================================
// Riferimenti DOM
// ============================================================
const sezioni = {
    utenti: document.getElementById("sezione-utenti"),
    post: document.getElementById("sezione-post"),
    commenti: document.getElementById("sezione-commenti"),
};

const navBottoni = {
    utenti: document.getElementById("nav-utenti"),
    post: document.getElementById("nav-post"),
    commenti: document.getElementById("nav-commenti"),
};

const liste = {
    utenti: document.getElementById("lista-utenti"),
    post: document.getElementById("lista-post"),
    commenti: document.getElementById("lista-commenti"),
};

const breadcrumbs = {
    post: document.getElementById("breadcrumb-post"),
    commenti: document.getElementById("breadcrumb-commenti"),
};

const titoli = {
    post: document.getElementById("titolo-post"),
    commenti: document.getElementById("titolo-commenti"),
};

// ============================================================
// Navigazione
// ============================================================
function mostraSezione(nome) {
    for (const [chiave, sezione] of Object.entries(sezioni)) {
        sezione.classList.toggle("nascosta", chiave !== nome);
        navBottoni[chiave].classList.toggle("attivo", chiave === nome);
    }
}

navBottoni.utenti.addEventListener("click", async () => {
    utenteSelezionato = null;
    mostraSezione("utenti");
    await caricaUtenti();
});

navBottoni.post.addEventListener("click", async () => {
    utenteSelezionato = null;
    breadcrumbs.post.innerHTML = "";
    titoli.post.textContent = "Post";
    document.getElementById("post-userId").value = "";
    mostraSezione("post");
    await caricaPost();
});

navBottoni.commenti.addEventListener("click", async () => {
    postSelezionato = null;
    breadcrumbs.commenti.innerHTML = "";
    titoli.commenti.textContent = "Commenti";
    document.getElementById("commento-postId").value = "";
    mostraSezione("commenti");
    await caricaCommenti();
});

// ============================================================
// Statistiche
// ============================================================
async function aggiornaStatistiche() {
    try {
        const [utenti, post, commenti] = await Promise.all([
            api.ottieniUtenti(),
            api.ottieniPost(),
            api.ottieniCommenti()
        ]);
        document.getElementById("statistiche").textContent =
            `Utenti: ${utenti.length} | Post: ${post.length} | Commenti: ${commenti.length}`;
    } catch (err) {
        console.error("aggiornaStatistiche:", err);
    }
}

// ============================================================
// Ricerca Utenti
// ============================================================
document.getElementById("ricerca-utenti").addEventListener("input", (e) => {
    const testo = e.target.value.toLowerCase();
    const cards = document.querySelectorAll("#lista-utenti .card");
    cards.forEach(card => {
        const contenuto = card.textContent.toLowerCase();
        card.style.display = contenuto.includes(testo) ? "" : "none";
    });
});

// ============================================================
// Logica Form Utente (Modifica e Creazione)
// ============================================================

function compilaFormUtente(utente) {
    utenteInModifica = utente;
    
    // Popola i campi input
    document.getElementById("utente-nome").value = utente.nome;
    document.getElementById("utente-email").value = utente.email;
    document.getElementById("utente-citta").value = utente.citta || "";
    document.getElementById("utente-cf").value = utente.cf || utente.codiceFiscale || "";
    document.getElementById("utente-sesso").value = utente.sesso || "";
    document.getElementById("utente-nascita").value = utente.data_nascita || utente.dataNascita || "";
    document.getElementById("utente-tel").value = utente.telefono || "";

    // CORREZIONE: Punta all'ID specifico del titolo
    document.getElementById("titolo-form-utente").textContent = `✏️ Modifica: ${utente.nome}`;
    document.getElementById("btn-utente-submit").textContent = "Salva Modifiche";
    document.getElementById("btn-annulla-modifica").classList.remove("nascosta");
    
    document.getElementById("form-utente").scrollIntoView({ behavior: 'smooth' });
}

// Funzione per tornare alla modalità creazione
function resetFormUtente() {
    utenteInModifica = null;
    document.getElementById("form-utente").reset();
    
    // CORREZIONE: Ripristina il titolo originale
    document.getElementById("titolo-form-utente").textContent = "👤 Nuovo Utente";
    document.getElementById("btn-utente-submit").textContent = "Crea Utente";
    document.getElementById("btn-annulla-modifica").classList.add("nascosta");
}

// Evento Submit aggiornato con i nomi corretti per il DB
document.getElementById("form-utente").addEventListener("submit", async (e) => {
    e.preventDefault();
    
    const dati = { 
        nome: document.getElementById("utente-nome").value.trim(),
        email: document.getElementById("utente-email").value.trim(),
        citta: document.getElementById("utente-citta").value.trim(),
        cf: document.getElementById("utente-cf").value.trim(),            // Nome campo DB
        sesso: document.getElementById("utente-sesso").value,           
        data_nascita: document.getElementById("utente-nascita").value,  // Nome campo DB
        telefono: document.getElementById("utente-tel").value.trim()    
    };

    try {
        if (utenteInModifica) {
            await api.aggiornaUtente(utenteInModifica.id, dati);
        } else {
            await api.creaUtente(dati);
        }
        
        resetFormUtente();
        await caricaUtenti();
        await aggiornaStatistiche(); 
    } catch (err) {
        ui.mostraErrore(err.message, liste.utenti);
    }
});

// ============================================================
// Caricamento Dati e Drill-down
// ============================================================

async function caricaUtenti() {
    try {
        const utenti = await api.ottieniUtenti();
        ui.mostraUtenti(utenti, liste.utenti, {
            onVediPost: vediPostDiUtente,
            onElimina: eliminaUtente,
            onModifica: compilaFormUtente
        });
    } catch (err) {
        ui.mostraErrore(err.message, liste.utenti);
    }
}

async function caricaPost(userId) {
    try {
        const post = await api.ottieniPost(userId);
        ui.mostraPost(post, liste.post, {
            onVediCommenti: vediCommentiDiPost,
            onElimina: eliminaPost,
        });
    } catch (err) {
        ui.mostraErrore(err.message, liste.post);
    }
}

async function caricaCommenti(postId) {
    try {
        const commenti = await api.ottieniCommenti(postId);
        ui.mostraCommenti(commenti, liste.commenti, {
            onElimina: eliminaCommento,
        });
    } catch (err) {
        ui.mostraErrore(err.message, liste.commenti);
    }
}

// Drill-down funzioni
async function vediPostDiUtente(utente) {
    utenteSelezionato = { id: utente.id, nome: utente.nome };
    titoli.post.textContent = `Post di ${utente.nome}`;
    breadcrumbs.post.innerHTML = `<a id="torna-utenti">Utenti</a> &rarr; Post di ${utente.nome}`;
    document.getElementById("post-userId").value = utente.id;

    document.getElementById("torna-utenti").addEventListener("click", () => {
        utenteSelezionato = null;
        mostraSezione("utenti");
    });

    mostraSezione("post");
    await caricaPost(utente.id);
}

async function vediCommentiDiPost(post) {
    postSelezionato = { id: post.id, titolo: post.titolo };
    titoli.commenti.textContent = `Commenti al post: ${post.titolo}`;
    breadcrumbs.commenti.innerHTML = `<a id="torna-post">Post</a> &rarr; Commenti`;
    document.getElementById("commento-postId").value = post.id;

    document.getElementById("torna-post").addEventListener("click", () => {
        postSelezionato = null;
        mostraSezione("post");
    });

    mostraSezione("commenti");
    await caricaCommenti(post.id);
}

// ============================================================
// Eliminazione
// ============================================================
async function eliminaUtente(id) {
    if (!confirm("Sei sicuro?")) return;
    try {
        await api.eliminaUtente(id);
        await caricaUtenti();
        await aggiornaStatistiche();
    } catch (err) { ui.mostraErrore(err.message, liste.utenti); }
}

async function eliminaPost(id) {
    if (!confirm("Sei sicuro?")) return;
    try {
        await api.eliminaPost(id);
        await caricaPost(utenteSelezionato?.id);
    } catch (err) { ui.mostraErrore(err.message, liste.post); }
}

async function eliminaCommento(id) {
    if (!confirm("Sei sicuro?")) return;
    try {
        await api.eliminaCommento(id);
        await caricaCommenti(postSelezionato?.id);
    } catch (err) { ui.mostraErrore(err.message, liste.commenti); }
}

// ============================================================
// Form Post e Commenti
// ============================================================
document.getElementById("form-post").addEventListener("submit", async (e) => {
    e.preventDefault();
    const dati = {
        userId: parseInt(document.getElementById("post-userId").value),
        titolo: document.getElementById("post-titolo").value.trim(),
        corpo: document.getElementById("post-corpo").value.trim()
    };
    try {
        await api.creaPost(dati);
        e.target.reset();
        if (utenteSelezionato) document.getElementById("post-userId").value = utenteSelezionato.id;
        await caricaPost(utenteSelezionato?.id);
    } catch (err) { ui.mostraErrore(err.message, liste.post); }
});

document.getElementById("form-commento").addEventListener("submit", async (e) => {
    e.preventDefault();
    const dati = {
        postId: parseInt(document.getElementById("commento-postId").value),
        nome: document.getElementById("commento-nome").value.trim(),
        email: document.getElementById("commento-email").value.trim(),
        corpo: document.getElementById("commento-corpo").value.trim()
    };
    try {
        await api.creaCommento(dati);
        e.target.reset();
        if (postSelezionato) document.getElementById("commento-postId").value = postSelezionato.id;
        await caricaCommenti(postSelezionato?.id);
    } catch (err) { ui.mostraErrore(err.message, liste.commenti); }
});

// ============================================================
// Avvio
// ============================================================
aggiornaStatistiche();
caricaUtenti();